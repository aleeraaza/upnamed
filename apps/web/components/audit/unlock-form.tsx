"use client";

import type { Fix } from "@upnamed/core";
import { type FormEvent, useState } from "react";
import { FixRow } from "./fix-row";

interface Props {
  shareId: string;
  totalFixes: number;
  /** Fixes already shown above; numbering continues from here. */
  startIndex: number;
}

/** Email gate for the full fix list. On success it shows the remaining fixes. */
export function UnlockForm({ shareId, totalFixes, startIndex }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [fixes, setFixes] = useState<Fix[]>([]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    setState("sending");
    try {
      const res = await fetch(`/api/audits/${shareId}/unlock`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") ?? ""),
          consent: form.get("consent") === "on",
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { fixes?: Fix[]; error?: string };
      if (!res.ok || !body.fixes) {
        setError(body.error ?? "Something went wrong. Please try again.");
        setState("idle");
        return;
      }
      setFixes(body.fixes.slice(startIndex));
      setState("done");
    } catch {
      setError("We couldn't reach the server. Try again.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="flex flex-col gap-3.5 rounded-[20px] bg-ink p-8 text-white">
        <h2 className="m-0 font-display text-[30px] leading-[1.1] font-extrabold tracking-[-0.02em]">
          Your full list is unlocked.
        </h2>
        <p className="m-0 text-[15px] text-[#C5CAD3]">
          We’ll re-check these answers in 30 days so you can see what changed.
        </p>
        {fixes.length > 0 ? (
          <ul className="m-0 list-none overflow-hidden rounded-2xl bg-white p-0 text-ink">
            {fixes.map((f, i) => (
              <FixRow
                key={f.key}
                fix={f}
                index={startIndex + i + 1}
                last={i === fixes.length - 1}
              />
            ))}
          </ul>
        ) : (
          <p className="m-0 text-[15px] text-[#C5CAD3]">
            Those were all the fixes from this sample.
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      id="full"
      onSubmit={onSubmit}
      aria-label="Get the full report"
      className="flex flex-col gap-4 rounded-[20px] bg-ink p-8 text-white"
    >
      <h2 className="m-0 font-display text-[30px] leading-[1.1] font-extrabold tracking-[-0.02em]">
        Get all {totalFixes} {totalFixes === 1 ? "fix" : "fixes"} and a re-check in 30 days.
      </h2>
      <p className="m-0 text-[15px] leading-[1.55] text-[#C5CAD3]">
        Free. We’ll email the report and re-run these questions next month so you can see what
        changed.
      </p>
      <label htmlFor="email" className="text-sm font-medium text-[#D5D9E0]">
        Work email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@yourbusiness.com"
        className="rounded-[10px] border border-[#3A414D] bg-ink-2 px-4 py-3.5 text-base text-white placeholder:text-[#8A919C]"
      />
      <label className="flex items-start gap-2.5 text-sm leading-normal text-[#C5CAD3]">
        <input type="checkbox" name="consent" required className="mt-1 size-4 accent-marker" />
        Email me this report and the 30-day re-check. I can unsubscribe any time.
      </label>
      {error ? (
        <p role="alert" className="m-0 text-sm text-down">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={state === "sending"}
        className="cursor-pointer rounded-[10px] border-0 bg-marker px-5 py-3.5 text-base font-semibold text-ink hover:bg-[#e8d63a] disabled:opacity-70"
      >
        {state === "sending" ? "Unlocking…" : "Send my full report"}
      </button>
      <p className="m-0 text-[13px] text-[#9AA2AF]">
        Weekly tracking on all six engines starts at $199/mo.
      </p>
    </form>
  );
}
