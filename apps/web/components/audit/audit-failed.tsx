import Link from "next/link";

export function AuditFailed({ message }: { message: string | null }) {
  return (
    <main className="mx-auto flex max-w-[760px] flex-col items-start gap-5 px-8 py-24">
      <h1 className="m-0 font-display text-5xl font-extrabold tracking-[-0.03em]">
        The audit didn’t finish.
      </h1>
      <p className="m-0 text-lg leading-relaxed text-text-2">
        {message ?? "Something went wrong while asking the AI engines."} You weren’t charged
        anything.
      </p>
      <Link
        href="/audit"
        className="rounded-xl bg-action px-5 py-3.5 font-semibold text-white no-underline hover:bg-[#2233c4] hover:text-white"
      >
        Try again
      </Link>
    </main>
  );
}
