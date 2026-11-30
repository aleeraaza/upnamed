import { Wordmark } from "@/components/wordmark";

/** Temporary home page until the landing page from the design canvas is built (Phase 3). */
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 px-8 py-24">
      <Wordmark />
      <h1 className="font-display text-5xl leading-none font-extrabold tracking-tight text-balance sm:text-7xl">
        See what AI recommends.{" "}
        <span className="bg-[linear-gradient(transparent_58%,var(--color-marker)_58%,var(--color-marker)_92%,transparent_92%)]">
          Then get named.
        </span>
      </h1>
      <p className="max-w-xl text-lg leading-relaxed text-text-2">
        Upnamed is being built. The scan engine is ready; the free audit and dashboard come next.
      </p>
      <p className="font-mono text-sm text-muted">
        AI search visibility · not affiliated with any AI provider
      </p>
    </main>
  );
}
