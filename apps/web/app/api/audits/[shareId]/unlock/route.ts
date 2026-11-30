import { z } from "zod";
import { unlockAudit } from "@/lib/audits/service";

const BodySchema = z.object({
  email: z.email().max(200),
  consent: z.literal(true),
});

/** Email gate: store the email (with consent) and return the full fix list. */
export async function POST(request: Request, ctx: RouteContext<"/api/audits/[shareId]/unlock">) {
  const { shareId } = await ctx.params;
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "Enter a valid email and tick the box." }, { status: 422 });
  }
  const record = await unlockAudit(shareId, parsed.data.email.toLowerCase());
  if (!record?.result) return Response.json({ error: "Audit not found" }, { status: 404 });
  return Response.json({ fixes: record.result.fixes, sources: record.result.sources });
}
