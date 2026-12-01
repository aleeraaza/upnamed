import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";

const NAV = [
  { href: "/#how", label: "How it works" },
  { href: "/#who", label: "Who it’s for" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

/** Marketing header. Pass `right` to replace the nav and buttons (audit flow steps, actions). */
export function SiteHeader({ right }: { right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3"
      >
        <Link href="/" aria-label="Upnamed home">
          <Wordmark />
        </Link>
        {right ?? (
          <>
            <div className="hidden items-center gap-1 md:flex">
              {NAV.map((n) => (
                <Button key={n.href} variant="ghost" asChild>
                  <Link href={n.href} className="text-muted-foreground">
                    {n.label}
                  </Link>
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" asChild>
                <Link href="/app">Sample report</Link>
              </Button>
              <Button asChild>
                <Link href="/audit">Run free audit</Link>
              </Button>
            </div>
          </>
        )}
      </nav>
    </header>
  );
}

/** Two-step indicator used in the audit flow header. */
export function AuditSteps({ step }: { step: 1 | 2 }) {
  const items = ["Details", "Results"];
  return (
    <ol className="flex items-center gap-2 text-sm text-muted-foreground" aria-label="Progress">
      {items.map((label, i) => {
        const n = i + 1;
        const current = n === step;
        const done = n < step;
        return (
          <li key={label} className="flex items-center gap-2">
            {i > 0 ? <span aria-hidden="true" className="h-px w-6 bg-border" /> : null}
            <span
              aria-current={current ? "step" : undefined}
              className={`flex size-5 items-center justify-center rounded-full text-[11px] ${
                current || done
                  ? "bg-primary text-primary-foreground"
                  : "border border-border text-muted-foreground"
              }`}
            >
              {n}
            </span>
            <span className={current ? "font-medium text-foreground" : ""}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
