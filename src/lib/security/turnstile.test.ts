import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { verifyTurnstileToken } from "./turnstile";
const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("CLOUDFLARE_TURNSTILE_SECRET_KEY", "example-real-secret");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
it("does not call Cloudflare without a usable token", async () => {
  expect((await verifyTurnstileToken("")).success).toBe(false);
  expect((await verifyTurnstileToken("x".repeat(2049))).success).toBe(false);
  expect(fetchMock).not.toHaveBeenCalled();
});
it.each(["", "1x0000000000000000000000000000000AA", "2x0000000000000000000000000000000AA"])("rejects missing or test production secrets: %s", async secret => {
  vi.stubEnv("CLOUDFLARE_TURNSTILE_SECRET_KEY", secret);
  expect(await verifyTurnstileToken("token")).toMatchObject({ success: false, errorCodes: ["configuration-error"] });
  expect(fetchMock).not.toHaveBeenCalled();
});
it("posts each token to Siteverify using the server secret", async () => {
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ success: true })));
  expect(await verifyTurnstileToken(" token ", "192.0.2.1")).toEqual({ success: true });
  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
  expect(options.method).toBe("POST");
  expect(options.cache).toBe("no-store");
  expect(Object.fromEntries(new URLSearchParams(options.body))).toEqual({
    secret: "example-real-secret", response: "token", remoteip: "192.0.2.1",
    idempotency_key: expect.stringMatching(/^[0-9a-f-]{36}$/),
  });
});
it("rejects expired or reused tokens", async () => {
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ success: false, "error-codes": ["timeout-or-duplicate"] })));
  expect(await verifyTurnstileToken("expired-token")).toMatchObject({ success: false, errorCodes: ["timeout-or-duplicate"] });
  expect(fetchMock).toHaveBeenCalledOnce();
});
it("fails closed if Cloudflare is unavailable", async () => {
  fetchMock.mockResolvedValue(new Response("Unavailable", { status: 503 }));
  expect(await verifyTurnstileToken("token")).toMatchObject({ success: false, unavailable: true });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
it("identifies a rejected server secret as a deployment configuration error", async () => {
  fetchMock.mockResolvedValue(Response.json({ success: false, "error-codes": ["invalid-input-secret"] }, { status: 400 }));
  expect(await verifyTurnstileToken("token")).toMatchObject({ success: false, errorCodes: ["configuration-error", "invalid-input-secret"] });
});

it.each([
  () => Promise.resolve(new Response("Unavailable", { status: 503 })),
  () => Promise.resolve(Response.json({ success: false, "error-codes": ["internal-error"] })),
  () => Promise.reject(new DOMException("Timed out", "TimeoutError")),
])("recovers from a temporary failure with the same validation request ID", async firstAttempt => {
  fetchMock.mockImplementationOnce(firstAttempt).mockResolvedValueOnce(Response.json({ success: true }));

  expect(await verifyTurnstileToken("token")).toEqual({ success: true });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock.mock.calls[0][1].body).toBe(fetchMock.mock.calls[1][1].body);
  expect(fetchMock.mock.calls[0][1].signal).not.toBe(fetchMock.mock.calls[1][1].signal);
});
