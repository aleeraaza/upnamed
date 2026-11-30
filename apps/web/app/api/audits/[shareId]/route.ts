import { auditStore } from "@/lib/audits/service";

/** Progress for the running screen. Never includes email or IP data. */
export async function GET(_request: Request, ctx: RouteContext<"/api/audits/[shareId]">) {
  const { shareId } = await ctx.params;
  const record = await auditStore().getByShareId(shareId);
  if (!record) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(
    {
      status: record.status,
      questions: record.questions,
      progress: record.progress,
      error: record.error,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
