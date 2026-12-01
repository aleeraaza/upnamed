import type { Metadata } from "next";
import { Suspense } from "react";
import { AuditForm } from "@/components/audit/audit-form";
import { AuditSteps, SiteHeader } from "@/components/site/site-header";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Free AI visibility audit | Upnamed",
  description:
    "See what ChatGPT and Perplexity say when someone asks for a business like yours. Free, about 60 seconds.",
};

const POINTS = [
  { n: "5", text: "questions your customers ask, for your city" },
  { n: "2", text: "AI engines, each asked twice: 20 answers" },
  { n: "60s", text: "about a minute. No card, no account." },
];

async function PrefilledForm({
  searchParams,
}: {
  searchParams: PageProps<"/audit">["searchParams"];
}) {
  const sp = await searchParams;
  const name = typeof sp.name === "string" ? sp.name.slice(0, 120) : "";
  return (
    <AuditForm defaultName={name} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
  );
}

export default function AuditStartPage({ searchParams }: PageProps<"/audit">) {
  return (
    <div className="min-h-screen bg-muted">
      <SiteHeader right={<AuditSteps step={1} />} />
      <main className="mx-auto grid max-w-5xl items-start gap-14 px-6 pt-16 pb-24 lg:grid-cols-2">
        <div className="flex flex-col gap-5 pt-2">
          <p className="m-0 text-sm font-semibold text-primary">FREE AUDIT</p>
          <h1 className="m-0 text-4xl leading-[1.02] font-bold tracking-[-0.04em] text-balance md:text-5xl">
            What does AI say when someone asks for a business like yours?
          </h1>
          <p className="m-0 text-[17px] leading-relaxed text-muted-foreground">
            We ask the questions your customers ask and show who gets named, which sites the AI
            read, and your first fixes.
          </p>
          <ul className="m-0 mt-2 flex list-none flex-col gap-3.5 p-0 text-[15px]">
            {POINTS.map((p) => (
              <li key={p.n} className="flex items-center gap-3">
                <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-accent px-1 text-xs font-semibold text-accent-foreground">
                  {p.n}
                </span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        <Suspense fallback={<Skeleton className="h-[640px] rounded-2xl" />}>
          <PrefilledForm searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
