import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export function AuditFailed({ message }: { message: string | null }) {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24">
      <Empty className="border bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertTriangle />
          </EmptyMedia>
          <EmptyTitle className="text-2xl">The audit didn’t finish</EmptyTitle>
          <EmptyDescription>
            {message ?? "Something went wrong while asking the AI engines."} You weren’t charged
            anything.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild size="lg">
            <Link href="/audit">Try again</Link>
          </Button>
        </EmptyContent>
      </Empty>
    </main>
  );
}
