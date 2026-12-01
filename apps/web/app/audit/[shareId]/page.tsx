import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuditFailed } from "@/components/audit/audit-failed";
import { AuditProgressView } from "@/components/audit/audit-progress";
import { AuditResultView } from "@/components/audit/audit-result";
import { ResultActions } from "@/components/audit/result-actions";
import { AuditSteps, SiteHeader } from "@/components/site/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { auditStore, FREE_FIXES_SHOWN } from "@/lib/audits/service";

export const metadata: Metadata = {
  title: "Your AI visibility audit | Upnamed",
  robots: { index: false, follow: false },
};

async function AuditView({ params }: { params: PageProps<"/audit/[shareId]">["params"] }) {
  const { shareId } = await params;
  const record = await auditStore().getByShareId(shareId);
  if (!record) notFound();
  const { input } = record;
  const place = [input.city, input.region].filter(Boolean).join(", ");

  if (record.status === "queued" || record.status === "running") {
    return (
      <>
        <SiteHeader right={<AuditSteps step={2} />} />
        <AuditProgressView
          shareId={shareId}
          businessName={input.businessName}
          place={place}
          questions={record.questions}
          initialProgress={record.progress}
        />
      </>
    );
  }
  if (record.status === "failed" || !record.result) {
    return (
      <>
        <SiteHeader right={<AuditSteps step={2} />} />
        <AuditFailed message={record.error} />
      </>
    );
  }

  const result = record.result;
  return (
    <>
      <SiteHeader right={<ResultActions path={`/audit/${shareId}`} />} />
      <AuditResultView
        shareId={shareId}
        input={input}
        createdAt={record.createdAt}
        result={{ ...result, fixes: result.fixes.slice(0, FREE_FIXES_SHOWN) }}
        hiddenFixCount={Math.max(0, result.fixes.length - FREE_FIXES_SHOWN)}
      />
    </>
  );
}

export default function AuditPage({ params }: PageProps<"/audit/[shareId]">) {
  return (
    <div className="min-h-screen bg-muted">
      <Suspense
        fallback={
          <div aria-busy="true" className="mx-auto flex max-w-3xl flex-col gap-4 px-6 py-24">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-64 w-full" />
          </div>
        }
      >
        <AuditView params={params} />
      </Suspense>
    </div>
  );
}
