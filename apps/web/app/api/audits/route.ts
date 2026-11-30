import { AuditInputSchema } from "@upnamed/jobs";
import { after } from "next/server";
import { z } from "zod";
import { createAudit, executeAudit } from "@/lib/audits/service";
import { clientIp, verifyTurnstile } from "@/lib/turnstile";

const BodySchema = AuditInputSchema.extend({ turnstileToken: z.string().max(4096).optional() });

/** Start a free audit. The scan runs after the response, so the visitor sees progress at once. */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "Please check the form.", fields: z.flattenError(parsed.error).fieldErrors },
      { status: 422 },
    );
  }
  const { turnstileToken, ...input } = parsed.data;
  const ip = clientIp(request.headers);
  if (!(await verifyTurnstile(turnstileToken, ip))) {
    return Response.json({ error: "The bot check failed. Please try again." }, { status: 403 });
  }

  const outcome = await createAudit(input, ip);
  if (outcome.kind === "rate_limited") {
    return Response.json(
      { error: "You've run today's free audits. Try again tomorrow, or start a trial." },
      { status: 429 },
    );
  }
  if (outcome.kind === "created") {
    const record = outcome.record;
    after(() => executeAudit(record));
  }
  return Response.json(
    { shareId: outcome.shareId },
    { status: outcome.kind === "created" ? 201 : 200 },
  );
}
