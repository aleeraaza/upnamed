import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-[#B8BEC9]">
      <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-6 px-8 py-14 text-sm">
        <span className="font-display text-[22px] font-extrabold text-white">upnamed</span>
        <p className="m-0 max-w-[560px] leading-relaxed">
          Upnamed is independent and not affiliated with OpenAI, Google, Anthropic or Perplexity.
          Product names are trademarks of their owners.
        </p>
        <div className="flex gap-5">
          <Link href="/privacy" className="text-[#D5D9E0] hover:text-white">
            Privacy
          </Link>
          <Link href="/terms" className="text-[#D5D9E0] hover:text-white">
            Terms
          </Link>
          <a href="mailto:hello@upnamed.com" className="text-[#D5D9E0] hover:text-white">
            Contact
          </a>
        </div>
      </div>
    </footer>
  );
}
