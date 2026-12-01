import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Landing-page business-name form. A plain GET form (works without JavaScript):
 * it opens /audit with the name pre-filled.
 */
export function AuditStartForm({ id, className }: { id: string; className?: string }) {
  return (
    <form
      action="/audit"
      method="get"
      aria-label="Run a free audit"
      className={cn(
        "flex w-full max-w-lg flex-wrap gap-2 rounded-xl border bg-background p-1.5 shadow-xs",
        className,
      )}
    >
      <label htmlFor={id} className="sr-only">
        Business name
      </label>
      <Input
        id={id}
        name="name"
        required
        maxLength={120}
        placeholder="Your business name"
        className="h-10 min-w-0 flex-[1_1_220px] border-0 shadow-none focus-visible:ring-0"
      />
      <Button type="submit" size="lg" className="h-10 px-4">
        Run free audit
      </Button>
    </form>
  );
}
