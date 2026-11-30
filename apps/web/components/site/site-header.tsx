import Link from "next/link";
import { Wordmark } from "@/components/wordmark";

const NAV = [
  { href: "/#how", label: "How it works" },
  { href: "/#who", label: "Law firms" },
  { href: "/#who", label: "Shopify brands" },
  { href: "/#who", label: "Agencies" },
  { href: "/#pricing", label: "Pricing" },
];

/** Marketing header. `step` swaps the nav for a step label (audit flow). */
export function SiteHeader({ step, dark = false }: { step?: string; dark?: boolean }) {
  return (
    <header className={dark ? "border-b border-[#262D38]" : "border-b border-line"}>
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-8 py-[18px]"
      >
        <Link href="/" className={`no-underline ${dark ? "text-white hover:text-white" : ""}`}>
          <Wordmark inverted={dark} />
        </Link>
        {step ? (
          <span className={`font-mono text-[13px] ${dark ? "text-[#9AA2AF]" : "text-muted"}`}>
            {step}
          </span>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-7 text-[15px] font-medium">
              {NAV.map((n) => (
                <Link key={n.label} href={n.href} className="no-underline">
                  {n.label}
                </Link>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <Link href="/app" className="px-2 py-3 text-[15px] font-medium no-underline">
                Demo app
              </Link>
              <Link
                href="/audit"
                className="rounded-full bg-ink px-[18px] py-3 text-[15px] font-semibold text-white no-underline hover:bg-[#262D38] hover:text-white"
              >
                Free audit
              </Link>
            </div>
          </>
        )}
      </nav>
    </header>
  );
}
