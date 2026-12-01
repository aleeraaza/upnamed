import type { Fix } from "@upnamed/core";
import { Badge } from "@/components/ui/badge";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";

const IMPACT: Record<Fix["impact"], string> = {
  3: "High impact",
  2: "Medium impact",
  1: "Low impact",
};
const OWNER: Record<Fix["owner"], string> = {
  you: "you",
  developer: "developer",
  upnamed: "Upnamed",
};

/** One fix in a list, shared by the audit result and the unlocked list. */
export function FixRow({ fix }: { fix: Fix }) {
  return (
    <Item variant="outline" className="items-start bg-background">
      <ItemContent className="gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <ItemTitle className="text-[15px]">{fix.title}</ItemTitle>
          <Badge
            variant="secondary"
            className={fix.impact === 3 ? "bg-accent text-accent-foreground" : undefined}
          >
            {IMPACT[fix.impact]}
          </Badge>
        </div>
        <ItemDescription className="line-clamp-none text-sm">{fix.steps[0]}</ItemDescription>
        <span className="text-xs text-muted-foreground">
          ~{fix.effortMinutes} min · {OWNER[fix.owner]}
        </span>
      </ItemContent>
    </Item>
  );
}
