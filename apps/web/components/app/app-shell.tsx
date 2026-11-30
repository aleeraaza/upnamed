import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/wordmark";

const NAV = [
  { href: "/app", label: "Overview", key: "overview" },
  { href: "/app/fixes", label: "Fixes", key: "fixes" },
] as const;

const LATER = ["Questions", "Answers", "Competitors", "Sources", "Reports", "Settings"];

/** App layout from the design: dark sidebar with client switcher, content on paper. */
export function AppShell({
  active,
  workspaceName,
  fixCount,
  children,
}: {
  active: "overview" | "fixes";
  workspaceName: string;
  fixCount: number;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-wrap bg-paper text-ink">
      <aside className="box-border flex max-w-full flex-[1_1_240px] flex-col gap-6 bg-ink px-4 py-[22px] text-[#D5D9E0]">
        <Link href="/" className="px-2 text-white no-underline hover:text-white">
          <Wordmark inverted />
        </Link>
        <div className="flex flex-col gap-0.5 rounded-xl border border-[#262D38] bg-ink-2 p-3 text-white">
          <span className="text-xs text-[#9AA2AF]">Client</span>
          <span className="text-[15px] font-semibold">{workspaceName}</span>
        </div>
        <nav aria-label="App" className="flex flex-col gap-0.5 text-[15px]">
          {NAV.map((n) => {
            const current = n.key === active;
            return (
              <Link
                key={n.key}
                href={n.href}
                aria-current={current ? "page" : undefined}
                className={`flex justify-between rounded-[10px] px-3 py-[11px] no-underline ${
                  current
                    ? "bg-marker font-semibold text-ink hover:text-ink"
                    : "text-[#D5D9E0] hover:text-white"
                }`}
              >
                {n.label}
                {n.key === "fixes" ? (
                  <span
                    className={`rounded-md px-[7px] py-0.5 font-mono text-xs ${
                      current ? "bg-ink text-marker" : "bg-[#262D38]"
                    }`}
                  >
                    {fixCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
          {LATER.map((l) => (
            <span
              key={l}
              className="flex justify-between rounded-[10px] px-3 py-[11px] text-[#8B93A1]"
            >
              {l}
              <span className="font-mono text-[10px]">SOON</span>
            </span>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1 border-t border-[#262D38] px-2 pt-4 text-[13px] text-[#9AA2AF]">
          <span>Demo workspace</span>
          <span>Sample data from offline engines</span>
        </div>
      </aside>
      <main className="box-border flex min-w-0 flex-[999_1_560px] flex-col gap-6 px-9 pt-7 pb-12">
        <p className="m-0 rounded-[10px] border border-line bg-white px-4 py-3 text-sm text-text-2">
          <strong>Demo.</strong> This is a sample law firm scanned with offline test engines. Your
          real numbers appear here once accounts open.{" "}
          <Link href="/audit" className="font-semibold">
            Run a free audit on your business →
          </Link>
        </p>
        {children}
      </main>
    </div>
  );
}
