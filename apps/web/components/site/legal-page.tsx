import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-2xl flex-col gap-5 px-6 py-20 leading-relaxed text-muted-foreground">
        <h1 className="m-0 text-4xl font-bold tracking-tight text-foreground">{title}</h1>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
