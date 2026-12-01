"use client";

import type { AuditProgress } from "@upnamed/jobs";
import { CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";

const ENGINE_LABEL: Record<string, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  claude: "Claude",
  google_ai_overview: "AI Overviews",
  google_ai_mode: "AI Mode",
};

const POLL_MS = 1500;

interface Props {
  shareId: string;
  businessName: string;
  place: string;
  questions: string[];
  initialProgress: AuditProgress | null;
}

/** Live progress while the audit runs. Polls the status API and refreshes into the result. */
export function AuditProgressView({
  shareId,
  businessName,
  place,
  questions,
  initialProgress,
}: Props) {
  const router = useRouter();
  const [progress, setProgress] = useState<AuditProgress | null>(initialProgress);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/audits/${shareId}`, { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json()) as { status: string; progress: AuditProgress | null };
        if (stop) return;
        setOffline(false);
        if (body.progress) setProgress(body.progress);
        if (body.status === "done" || body.status === "failed") {
          stop = true;
          router.refresh();
        }
      } catch {
        setOffline(true);
      }
    };
    const id = setInterval(tick, POLL_MS);
    void tick();
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [shareId, router]);

  const done = progress?.done ?? 0;
  const total = progress?.total ?? Math.max(questions.length * 4, 1);
  const seenEngines = Object.keys(
    Object.values(progress?.perQuestion ?? {}).reduce((acc, q) => Object.assign(acc, q), {}),
  );
  const engines = seenEngines.length > 0 ? seenEngines : ["chatgpt", "perplexity"];
  const perEngine = Math.max(1, Math.round(total / Math.max(1, questions.length * engines.length)));

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-7 px-6 py-16 md:py-20">
      <div className="flex flex-col items-center gap-3 text-center">
        <Badge
          variant="outline"
          className="h-7 gap-2 rounded-full bg-background px-3 text-[13px] font-normal"
        >
          <span
            className="size-2 rounded-full bg-primary motion-safe:animate-pulse"
            aria-hidden="true"
          />
          {businessName}
          {place ? ` · ${place}` : ""}
        </Badge>
        <h1 className="m-0 text-4xl font-bold tracking-[-0.04em] md:text-[44px]">
          Asking the AI about you…
        </h1>
        <p role="status" aria-live="polite" className="m-0 text-muted-foreground">
          {done} of {total} answers in · about a minute in total
        </p>
      </div>

      <Progress value={(100 * done) / total} aria-label="Answers received" className="h-2" />

      <Card className="gap-0 py-0">
        <ul className="m-0 list-none p-0">
          {questions.map((q, i) => {
            const per = progress?.perQuestion[String(i)] ?? {};
            const got = engines.map((e) => per[e as keyof typeof per] ?? 0);
            const complete = got.every((g) => g >= perEngine);
            const started = got.some((g) => g > 0);
            return (
              <li
                key={q}
                className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 ${
                  i < questions.length - 1 ? "border-b" : ""
                } ${started ? "" : "text-muted-foreground"}`}
              >
                <span className="flex items-center gap-2.5 text-[15px]">
                  {complete ? (
                    <CircleCheck className="size-4 text-primary" aria-label="Done" />
                  ) : started ? (
                    <Spinner className="size-4 text-primary" aria-label="In progress" />
                  ) : (
                    <span className="size-4 rounded-full border-2" aria-hidden="true" />
                  )}
                  {q}
                </span>
                <span className="flex gap-1.5">
                  {engines.map((e, j) => {
                    const n = got[j] ?? 0;
                    return (
                      <Badge
                        key={e}
                        variant="secondary"
                        className={n >= perEngine ? "bg-success text-success-foreground" : ""}
                      >
                        {ENGINE_LABEL[e] ?? e} {n}/{perEngine}
                      </Badge>
                    );
                  })}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      {offline ? (
        <Alert>
          <AlertDescription>Lost connection for a moment. Retrying…</AlertDescription>
        </Alert>
      ) : null}
      <p className="m-0 text-center text-[13px] text-muted-foreground">
        Answers come from official APIs with web search on{place ? `, asked from ${place}` : ""}.
        They can differ a little from the consumer apps.
      </p>
    </main>
  );
}
