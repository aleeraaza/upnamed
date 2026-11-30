import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-[760px] flex-col gap-5 px-8 py-20 text-[17px] leading-relaxed text-text-2">
        <h1 className="m-0 font-display text-5xl font-extrabold tracking-[-0.03em] text-ink">
          {title}
        </h1>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
