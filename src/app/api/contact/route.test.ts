import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({ verify: vi.fn(), create: vi.fn(), after: vi.fn(), send: vi.fn() }));
vi.mock("next/server", async importOriginal => ({ ...await importOriginal<typeof import("next/server")>(), after: mocks.after }));
vi.mock("@/lib/contact-mail/send", () => ({ sendContactEmails: mocks.send }));
vi.mock("@/lib/security/turnstile", () => ({ verifyTurnstileToken: mocks.verify }));
vi.mock("@/lib/db/prisma", () => ({ prisma: { customer: { create: mocks.create } } }));
import { POST } from "./route";
const valid = { fullName: "Test Person", email: "person@example.test", country: "UAE", industry: "Test", solution: "IoTRICs", goals: "Verification test" };
const request = (extra: object) => new NextRequest("https://example.test/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...valid, ...extra }) });
beforeEach(() => { vi.resetAllMocks(); vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());
it("rejects legacy client-supplied captcha answers without a verified token", async () => {
  mocks.verify.mockResolvedValue({ success: false, error: "Missing token" });
  expect((await POST(request({ captchaAnswer: "PASS", captchaExpected: "PASS" }))).status).toBe(400);
  expect(mocks.verify).toHaveBeenCalledWith("", undefined);
  expect(mocks.create).not.toHaveBeenCalled();
});
it("does not save a lead when Siteverify fails", async () => {
  mocks.verify.mockResolvedValue({ success: false });
  expect((await POST(request({ turnstileToken: "invalid" }))).status).toBe(400);
  expect(mocks.create).not.toHaveBeenCalled();
});
it("reports unavailable configuration without accepting the enquiry", async () => {
  mocks.verify.mockResolvedValue({ success: false, errorCodes: ["configuration-error"] });
  expect((await POST(request({ turnstileToken: "token" }))).status).toBe(503);
  expect(mocks.create).not.toHaveBeenCalled();
});
it("marks an upstream outage as unavailable and keeps the enquiry unsaved", async () => {
  mocks.verify.mockResolvedValue({ success: false, unavailable: true });
  const response = await POST(request({ turnstileToken: "token" }));
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ code: "TURNSTILE_VERIFICATION" });
  expect(mocks.create).not.toHaveBeenCalled();
});
it("accepts a submission only after server verification succeeds", async () => {
  mocks.verify.mockResolvedValue({ success: true });
  mocks.create.mockResolvedValue({ id: "test-lead" });
  expect((await POST(request({
    turnstileToken: "verified-token", companyName: " Test Company ", phoneCountryCode: "+971", phone: " 5550000 ",
  }))).status).toBe(200);
  expect(mocks.after).toHaveBeenCalledOnce();
  await mocks.after.mock.calls[0][0]();
  expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining({ email: valid.email }), "test-lead");
  expect(mocks.verify).toHaveBeenCalledWith("verified-token", undefined);
  expect(mocks.create).toHaveBeenCalledExactlyOnceWith({
    data: {
      name: valid.fullName, companyName: "Test Company", email: valid.email, phone: "+971 5550000",
      country: valid.country, industry: valid.industry, productName: valid.solution, goals: valid.goals,
      source: "contact_form", verified: true,
    },
    select: { id: true },
  });
});

it("reports a save failure after successful verification instead of confirming receipt", async () => {
  mocks.verify.mockResolvedValue({ success: true });
  mocks.create.mockRejectedValue(new Error("database connection details"));

  const response = await POST(request({ turnstileToken: "verified-token" }));
  expect(mocks.after).not.toHaveBeenCalled();
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({
    error: "We could not save your enquiry. Please try again, or email info@najhumgroup.com.",
  });
});
