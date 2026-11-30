"use client";

import type { AuditProgress } from "@upnamed/jobs";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ENGINE_LABEL: Record<string, string> = {
  chatgpt: "CHATGPT",
  gemini: "GEMINI",
  perplexity: "PERPLEXITY",
  claude: "CLAUDE",
  google_ai_overview: "AI OVERVIEW",
  google_ai_mode: "AI MODE",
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
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/audits/${shareId}`, { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json()) as { status: string; progress: AuditProgress | null };
        if (stop) return;
        if (body.progress) setProgress(body.progress);
        if (body.status === "done" || body.status === "failed") {
          stop = true;
          router.refresh();
        }
      } catch {
        setFailed(true);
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
  const engines = Object.keys(
    Object.values(progress?.perQuestion ?? {}).reduce((acc, q) => Object.assign(acc, q), {}),
  );
  const shownEngines = engines.length > 0 ? engines : ["chatgpt", "perplexity"];
  const perEngineTotal = Math.max(
    1,
    Math.round(total / Math.max(1, questions.length * shownEngines.length)),
  );

  return (
    <main className="mx-auto flex max-w-[980px] flex-col gap-9 px-8 pt-[72px] pb-24">
      <div className="flex flex-col gap-3.5">
        <p className="m-0 font-mono text-[13px] tracking-[0.06em] text-marker uppercase">
          {businessName}
          {place ? ` · ${place}` : ""}
        </p>
        <h1 className="m-0 font-display text-[clamp(38px,5vw,60px)] leading-none font-extrabold tracking-[-0.035em]">
          Asking the AI about you…
        </h1>
        <p role="status" aria-live="polite" className="m-0 text-lg text-[#C5CAD3]">
          {done} of {total} answers in. This takes about a minute; you can keep this tab open.
        </p>
      </div>

      <div
        role="progressbar"
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label="Answers received"
        className="h-3 overflow-hidden rounded-md bg-[#262D38]"
      >
        <div
          className="h-3 bg-marker transition-[width] duration-500"
          style={{ width: `${(100 * done) / total}%` }}
        />
      </div>

      <ul className="m-0 list-none overflow-hidden rounded-[20px] border border-[#262D38] bg-ink-2 p-0">
        {questions.map((q, i) => {
          const per = progress?.perQuestion[String(i)] ?? {};
          return (
            <li
              key={q}
              className={`flex flex-wrap items-center justify-between gap-3 px-[22px] py-[18px] ${
                i < questions.length - 1 ? "border-b border-[#262D38]" : ""
              }`}
            >
              <span className="text-base">“{q}”</span>
              <span className="flex gap-2 font-mono text-xs">
                {shownEngines.map((e) => {
                  const got = per[e as keyof typeof per] ?? 0;
                  const complete = got >= perEngineTotal;
                  return (
                    <span
                      key={e}
                      className={`rounded-md border px-2 py-1 ${
                        complete
                          ? "border-up text-up"
                          : "motion-safe:animate-pulse border-[#3A414D] text-[#9AA2AF]"
                      }`}
                    >
                      {ENGINE_LABEL[e] ?? e.toUpperCase()} {got}/{perEngineTotal}
                    </span>
                  );
                })}
              </span>
            </li>
          );
        })}
      </ul>

      {failed ? (
        <p role="alert" className="m-0 text-sm text-down">
          Lost connection for a moment. Retrying…
        </p>
      ) : null}
      <p className="m-0 text-sm text-[#9AA2AF]">
        Answers come from official APIs with web search on{place ? `, asked from ${place}` : ""}.
        They can differ a little from the consumer apps.
      </p>
    </main>
  );
}
