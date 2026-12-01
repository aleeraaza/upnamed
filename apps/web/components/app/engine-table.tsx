"use client";

import type { EngineId } from "@upnamed/core";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const LABEL: Record<EngineId | "all", string> = {
  all: "All",
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  claude: "Claude",
  google_ai_overview: "AI Overviews",
  google_ai_mode: "AI Mode",
};

export interface EngineTableRow {
  id: string;
  text: string;
  byEngine: Partial<Record<EngineId, { named: number; runs: number }>>;
  namedInstead: string;
}

/** "Questions where you're weakest", filterable by engine. */
export function EngineTable({ rows, engines }: { rows: EngineTableRow[]; engines: EngineId[] }) {
  const [engine, setEngine] = useState<EngineId | "all">("all");

  const score = (r: EngineTableRow) => {
    const cells = engine === "all" ? Object.values(r.byEngine) : [r.byEngine[engine]];
    const named = cells.reduce((a, c) => a + (c?.named ?? 0), 0);
    const runs = cells.reduce((a, c) => a + (c?.runs ?? 0), 0);
    return { named, runs, rate: runs === 0 ? 0 : named / runs };
  };
  const sorted = [...rows].sort((a, b) => score(a).rate - score(b).rate).slice(0, 6);

  return (
    <Card className="pb-0">
      <CardHeader className="flex-wrap">
        <CardTitle className="font-semibold">Questions where you’re weakest</CardTitle>
        <CardAction>
          <Tabs value={engine} onValueChange={(v) => setEngine(v as EngineId | "all")}>
            <TabsList aria-label="Engine" className="flex-wrap">
              {(["all", ...engines] as const).map((t) => (
                <TabsTrigger key={t} value={t}>
                  {LABEL[t]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardAction>
      </CardHeader>
      <Table>
        <TableHeader>
          <TableRow className="bg-muted">
            <TableHead className="pl-4">Question</TableHead>
            <TableHead>Named</TableHead>
            <TableHead className="pr-4">Named most instead</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((r) => {
            const s = score(r);
            const weak = s.rate < 0.25;
            return (
              <TableRow key={r.id}>
                <TableCell className="py-3 pl-4 whitespace-normal">{r.text}</TableCell>
                <TableCell>
                  <Badge
                    className={
                      weak
                        ? "bg-warning text-warning-foreground"
                        : "bg-success text-success-foreground"
                    }
                  >
                    {s.named}/{s.runs}
                  </Badge>
                </TableCell>
                <TableCell className="pr-4 whitespace-normal text-muted-foreground">
                  {r.namedInstead}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
