import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import { Wordmark } from "@/components/wordmark";

export function SiteFooter() {
  return (
    <footer>
      <Separator />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
        <Wordmark className="text-base text-foreground" />
        <p className="m-0">
          Independent. Not affiliated with OpenAI, Google, Anthropic or Perplexity.
        </p>
        <div className="flex gap-5">
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            Terms
          </Link>
          <a href="mailto:hello@upnamed.com" className="hover:text-foreground">
            Contact
          </a>
        </div>
      </div>
    </footer>
  );
}
