import type { Metadata } from "next";
import { AppShell } from "@/components/app/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { getDemoWorkspace } from "@/lib/demo";

export const metadata: Metadata = {
  title: "Fixes · Demo | Upnamed",
  robots: { index: false, follow: false },
};

const IMPACT = { 3: "High", 2: "Medium", 1: "Low" } as const;
const OWNER = { you: "you", developer: "developer", upnamed: "Upnamed" } as const;
const KIND = {
  listing: "Listings",
  website: "Website",
  content: "Content",
  reviews: "Reviews",
} as const;

export default async function FixesPage() {
  const ws = await getDemoWorkspace();
  const [first] = ws.fixes;

  return (
    <AppShell
      active="fixes"
      title="Fixes"
      workspaceName={ws.name}
      place={ws.place}
      fixCount={ws.fixes.length}
    >
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-2xl font-bold tracking-tight">Fixes</h1>
        <p className="m-0 text-sm text-muted-foreground">
          {ws.fixes.length} open, ranked by impact against effort.
        </p>
      </div>

      {first ? (
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-2">
            {ws.fixes.map((f, i) => (
              <Item
                key={f.key}
                variant="outline"
                className={i === 0 ? "border-primary bg-accent" : "bg-background"}
                aria-current={i === 0 ? "true" : undefined}
              >
                <ItemContent className="gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <ItemTitle>{f.title}</ItemTitle>
                    <Badge
                      variant="secondary"
                      className={
                        f.impact === 3 ? "bg-background text-accent-foreground" : undefined
                      }
                    >
                      {IMPACT[f.impact]}
                    </Badge>
                  </div>
                  <ItemDescription className="text-xs">
                    {KIND[f.kind]} · ~{f.effortMinutes} min · {OWNER[f.owner]}
                  </ItemDescription>
                </ItemContent>
              </Item>
            ))}
          </div>

          <Card className="min-w-0 flex-[2_1_460px]">
            <CardHeader className="gap-3">
              <div className="flex flex-wrap gap-1.5">
                <Badge className="bg-accent text-accent-foreground">
                  {IMPACT[first.impact]} impact
                </Badge>
                <Badge variant="secondary">{KIND[first.kind]}</Badge>
                <Badge variant="secondary">~{first.effortMinutes} min</Badge>
              </div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <CardTitle className="text-xl font-bold tracking-tight">{first.title}</CardTitle>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Opens with accounts</span>
                  <Button disabled>Mark as done</Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Separator />
              <div className="flex flex-col gap-2.5">
                <h2 className="m-0 text-sm font-semibold">Steps</h2>
                <ol className="m-0 flex flex-col gap-2 pl-5 text-sm leading-relaxed">
                  {first.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
              {first.key.startsWith("robots:") ? (
                <pre className="m-0 rounded-lg border bg-muted p-3.5 font-mono text-[13px]">
                  {`User-agent: ${first.key.slice("robots:".length)}\nAllow: /`}
                </pre>
              ) : null}
              <p className="m-0 text-xs text-muted-foreground">
                Showing the top-ranked fix. Opening any fix, and drafts (pages, profile bios,
                markup), arrive with accounts.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No open fixes</EmptyTitle>
            <EmptyDescription>Nice. We’ll add new ones after the next scan.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </AppShell>
  );
}
