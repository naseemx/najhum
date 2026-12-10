import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

/**
 * Cloudflare Turnstile Server-side Verification
 * 
 * Validates Turnstile challenge tokens against Cloudflare's siteverify API.
 * Free tier supports unlimited challenges with privacy-preserving bot defense.
 */

interface TurnstileVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
  challenge_ts?: string;
  hostname?: string;
  action?: string;
  cdata?: string;
}

export interface TurnstileResult {
  success: boolean;
  error?: string;
  errorCodes?: string[];
  unavailable?: boolean;
}

// Cloudflare official universal "Always Passes" test secret key for development & testing
const CLOUDFLARE_TEST_SECRET_KEY = "1x0000000000000000000000000000000AA";

/**
 * Verifies a Cloudflare Turnstile token
 *
 * @param token The token received from the Turnstile client widget
 * @param remoteIp Optional IP address of the client making the request
 * @returns Verification result object
 */
export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string
): Promise<TurnstileResult> {
  if (typeof token !== "string" || !token.trim() || token.length > 2048) {
    return {
      success: false,
      error: "Verification token is missing. Please complete the security check.",
    };
  }

  const secretKey =
    process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY?.trim() ||
    (process.env.NODE_ENV !== "production" ? CLOUDFLARE_TEST_SECRET_KEY : "");

  if (!secretKey || (process.env.NODE_ENV === "production" && /^[123]x0+/.test(secretKey))) {
    console.error("[TURNSTILE_CONFIGURATION_ERROR] A production secret key is required.");
    return { success: false, error: "Security verification is unavailable. Please contact us by email.", errorCodes: ["configuration-error"] };
  }

  const formData = new URLSearchParams({
    secret: secretKey,
    response: token.trim(),
    idempotency_key: randomUUID(),
  });
  if (remoteIp) formData.set("remoteip", remoteIp);

  // Reuse the request ID so a lost response does not turn a single-use token
  // into a duplicate when Cloudflare receives the retry.
  for (let attempt = 1; attempt <= 2; attempt++) {
    if (attempt === 2) await delay(250);
    try {
      const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
        signal: AbortSignal.timeout(4000),
      });

      const data: TurnstileVerifyResponse | null = await response.json().catch(() => null);
      if (response.ok && data?.success === true) return { success: true };

      const codes = Array.isArray(data?.["error-codes"]) ? data["error-codes"] : [];
      console.warn("[TURNSTILE_VERIFY_FAILED]", { status: response.status, errorCodes: codes, attempt });

      if (codes.includes("invalid-input-secret") || codes.includes("missing-input-secret")) {
        return {
          success: false,
          error: "Security verification is unavailable. Please contact us by email.",
          errorCodes: ["configuration-error", ...codes],
        };
      }
      if (response.status === 408 || response.status >= 500 || codes.includes("internal-error")) continue;
      if (data?.success !== false || (!response.ok && response.status !== 400) || !codes.length) break;

      return {
        success: false,
        error: codes.includes("timeout-or-duplicate")
          ? "Security verification expired. Complete the new check and submit again."
          : "Security verification failed. Complete the new check and submit again.",
        errorCodes: codes,
      };
    } catch (error: unknown) {
      console.warn("[TURNSTILE_REQUEST_FAILED]", { name: error instanceof Error ? error.name : "UnknownError", attempt });
    }
  }

  return {
    success: false,
    unavailable: true,
    error: "Security verification is temporarily unavailable. Try again in a moment, or email info@najhumgroup.com.",
  };
}
