import { z } from "zod";
import { env } from "./env";

const VerifySchema = z.object({ success: z.boolean() });

/**
 * Verify a Cloudflare Turnstile token. When TURNSTILE_SECRET_KEY isn't set (local dev),
 * the check is skipped so the form works without a Cloudflare account.
 */
export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  const secret = env().TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });
    const parsed = VerifySchema.safeParse(await res.json());
    return parsed.success && parsed.data.success;
  } catch {
    return false;
  }
}

export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "0.0.0.0"
  );
}
