import type { Metadata } from "next";
import { Suspense } from "react";
import { AuditForm } from "@/components/audit/audit-form";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Free AI visibility audit | Upnamed",
  description:
    "See what ChatGPT and Perplexity say when someone asks for a business like yours. Free, about 60 seconds.",
};

const STEPS = [
  "We write 5 questions your customers ask, for your city.",
  "Two AI engines answer each one twice: 20 answers.",
  "You see who was named, which sites the AI read, and your first fixes.",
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
    <>
      <SiteHeader step="FREE AUDIT · STEP 1 OF 2" />
      <main className="mx-auto grid max-w-[1240px] grid-cols-[repeat(auto-fit,minmax(min(460px,100%),1fr))] items-start gap-14 px-8 pt-16 pb-24">
        <div className="flex flex-col gap-[22px]">
          <h1 className="m-0 font-display text-[clamp(40px,5vw,64px)] leading-none font-extrabold tracking-[-0.035em] text-balance">
            What does AI say when someone asks for a business like yours?
          </h1>
          <p className="m-0 max-w-[520px] text-lg leading-[1.55] text-text-2">
            Tell us who you are and where you work. We ask the questions your customers ask and show
            who gets named.
          </p>
          <ol className="m-0 mt-2 flex max-w-[520px] list-none flex-col border-t-2 border-ink p-0">
            {STEPS.map((s, i) => (
              <li key={s} className="flex gap-4 border-b border-line py-4">
                <span className="min-w-7 font-mono text-[13px] text-action">0{i + 1}</span>
                <span className="text-base">{s}</span>
              </li>
            ))}
          </ol>
          <p className="m-0 text-sm text-muted">About 60 seconds. No card, no account.</p>
        </div>
        <Suspense
          fallback={
            <div
              className="h-[640px] rounded-[20px] border border-line bg-white"
              aria-hidden="true"
            />
          }
        >
          <PrefilledForm searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
