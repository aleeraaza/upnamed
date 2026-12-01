"use client";

import type { Fix } from "@upnamed/core";
import { CircleCheck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { FixRow } from "./fix-row";

interface Props {
  shareId: string;
  totalFixes: number;
  /** Fixes already shown on the page; the unlocked list starts after these. */
  startIndex: number;
}

/** Email gate for the full fix list, shown on an inverted (dark) card. */
export function UnlockForm({ shareId, totalFixes, startIndex }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [fixes, setFixes] = useState<Fix[]>([]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!consent) {
      setError("Tick the box so we can email you.");
      return;
    }
    const form = new FormData(e.currentTarget);
    setState("sending");
    try {
      const res = await fetch(`/api/audits/${shareId}/unlock`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: String(form.get("email") ?? ""), consent: true }),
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

  return (
    <Card id="unlock" className="scroll-mt-24 bg-inverse text-inverse-foreground ring-0">
      {state === "done" ? (
        <>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl font-bold">
              <CircleCheck className="size-5" aria-hidden="true" /> Your full list is unlocked
            </CardTitle>
            <CardDescription className="text-inverse-muted">
              We’ll re-check these answers in 30 days so you can see what changed.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-foreground">
            {fixes.length > 0 ? (
              fixes.map((f) => <FixRow key={f.key} fix={f} />)
            ) : (
              <p className="m-0 text-sm text-inverse-muted">
                Those were all the fixes from this sample.
              </p>
            )}
          </CardContent>
        </>
      ) : (
        <>
          <CardHeader>
            <CardTitle className="text-xl font-bold tracking-tight">
              Get all {totalFixes} {totalFixes === 1 ? "fix" : "fixes"} and a re-check in 30 days
            </CardTitle>
            <CardDescription className="text-inverse-muted">
              Free. We’ll email the report and re-run these questions next month.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} aria-label="Get the full report">
              <FieldGroup className="gap-4">
                <Field>
                  <FieldLabel htmlFor="email">Work email</FieldLabel>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@yourbusiness.com"
                    className="border-inverse-muted/40 bg-transparent text-inverse-foreground placeholder:text-inverse-muted"
                  />
                </Field>
                <Field orientation="horizontal">
                  <Checkbox
                    id="consent"
                    checked={consent}
                    onCheckedChange={(v) => setConsent(v === true)}
                    className="border-inverse-muted"
                  />
                  <FieldLabel htmlFor="consent" className="font-normal text-inverse-muted">
                    Email me this report and the re-check. I can unsubscribe any time.
                  </FieldLabel>
                </Field>
                {error ? (
                  <p role="alert" className="m-0 text-sm text-warning">
                    {error}
                  </p>
                ) : null}
                <Button
                  type="submit"
                  variant="secondary"
                  size="lg"
                  disabled={state === "sending"}
                  className="h-10"
                >
                  {state === "sending" ? (
                    <>
                      <Spinner /> Unlocking…
                    </>
                  ) : (
                    "Send my full report"
                  )}
                </Button>
                <p className="m-0 text-xs text-inverse-muted">
                  Weekly tracking on all six engines starts at $199/mo.
                </p>
              </FieldGroup>
            </form>
          </CardContent>
        </>
      )}
    </Card>
  );
}
