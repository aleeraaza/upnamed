import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuditFailed } from "@/components/audit/audit-failed";
import { AuditProgressView } from "@/components/audit/audit-progress";
import { AuditResultView } from "@/components/audit/audit-result";
import { SiteHeader } from "@/components/site/site-header";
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
      <div className="min-h-screen bg-ink text-white">
        <SiteHeader step="FREE AUDIT · STEP 2 OF 2" dark />
        <AuditProgressView
          shareId={shareId}
          businessName={input.businessName}
          place={place}
          questions={record.questions}
          initialProgress={record.progress}
        />
      </div>
    );
  }
  if (record.status === "failed" || !record.result) {
    return (
      <>
        <SiteHeader step="FREE AUDIT" />
        <AuditFailed message={record.error} />
      </>
    );
  }

  const result = record.result;
  return (
    <>
      <SiteHeader step="FREE AUDIT · RESULT" />
      <AuditResultView
        shareId={shareId}
        input={input}
        createdAt={record.createdAt}
        result={{ ...result, fixes: result.fixes.slice(0, FREE_FIXES_SHOWN) }}
        hiddenFixCount={Math.max(0, result.fixes.length - FREE_FIXES_SHOWN)}
        unlocked={false}
      />
    </>
  );
}

export default function AuditPage({ params }: PageProps<"/audit/[shareId]">) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-paper" aria-busy="true">
          <SiteHeader step="FREE AUDIT" />
        </div>
      }
    >
      <AuditView params={params} />
    </Suspense>
  );
}
