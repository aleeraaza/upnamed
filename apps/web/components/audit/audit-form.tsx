"use client";

import { AlertCircle, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { type FormEvent, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type Vertical = "law" | "shopify" | "home_services";

const VERTICALS: {
  id: Vertical;
  label: string;
  hint: string;
  servicesLabel: string;
  servicesPh: string;
  namePh: string;
}[] = [
  {
    id: "law",
    label: "Law firm",
    hint: "Practice areas",
    servicesLabel: "Practice areas",
    servicesPh: "immigration, H-1B visas, green cards",
    namePh: "Sandoval Law",
  },
  {
    id: "shopify",
    label: "Online store",
    hint: "Products",
    servicesLabel: "Main products",
    servicesPh: "running shoes, trail shoes",
    namePh: "Lumen Footwear",
  },
  {
    id: "home_services",
    label: "Home services",
    hint: "Services",
    servicesLabel: "Main services",
    servicesPh: "AC repair, furnace installation",
    namePh: "Desert Breeze Cooling",
  },
];

interface Props {
  defaultName: string;
  turnstileSiteKey?: string;
}

export function AuditForm({ defaultName, turnstileSiteKey }: Props) {
  const router = useRouter();
  const [vertical, setVertical] = useState<Vertical>("law");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const v = VERTICALS.find((x) => x.id === vertical) ?? VERTICALS[0];

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) ?? "").trim();
    const services = get("services")
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
    if (services.length === 0) {
      setError("Add at least one service or product.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/audits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          vertical,
          businessName: get("businessName"),
          website: get("website"),
          city: get("city"),
          region: get("region"),
          services,
          competitor: get("competitor"),
          turnstileToken: get("cf-turnstile-response") || undefined,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { shareId?: string; error?: string };
      if (!res.ok || !body.shareId) {
        setError(body.error ?? "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      router.push(`/audit/${body.shareId}`);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  const needsCity = vertical !== "shopify";

  return (
    <Card className="shadow-[0_1px_2px_rgba(24,24,27,0.05),0_20px_50px_-30px_rgba(24,24,27,0.2)]">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Your business</CardTitle>
        <CardDescription>Takes 30 seconds to fill in.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} aria-label="Free audit">
          <FieldGroup>
            <FieldSet>
              <FieldLegend variant="label">Type</FieldLegend>
              <RadioGroup
                value={vertical}
                onValueChange={(val) => setVertical(val as Vertical)}
                className="grid grid-cols-3 gap-2"
              >
                {VERTICALS.map((x) => (
                  <FieldLabel
                    key={x.id}
                    htmlFor={`v-${x.id}`}
                    className={cn(
                      "cursor-pointer flex-col items-start gap-0.5 rounded-lg border p-3 font-medium",
                      x.id === vertical && "border-primary bg-accent ring-1 ring-primary",
                    )}
                  >
                    <RadioGroupItem id={`v-${x.id}`} value={x.id} className="sr-only" />
                    {x.label}
                    <span className="text-xs font-normal text-muted-foreground">{x.hint}</span>
                  </FieldLabel>
                ))}
              </RadioGroup>
            </FieldSet>

            <Field>
              <FieldLabel htmlFor="f-name">Business name</FieldLabel>
              <Input
                id="f-name"
                name="businessName"
                required
                maxLength={120}
                defaultValue={defaultName}
                placeholder={v.namePh}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="f-site">
                Website <span className="font-normal text-muted-foreground">optional</span>
              </FieldLabel>
              <Input id="f-site" name="website" maxLength={200} placeholder="yourbusiness.com" />
            </Field>

            {needsCity ? (
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="f-city">City</FieldLabel>
                  <Input id="f-city" name="city" required maxLength={80} placeholder="Houston" />
                </Field>
                <Field>
                  <FieldLabel htmlFor="f-region">State</FieldLabel>
                  <Input id="f-region" name="region" maxLength={80} placeholder="Texas" />
                </Field>
              </div>
            ) : null}

            <Field>
              <FieldLabel htmlFor="f-services">{v.servicesLabel}</FieldLabel>
              <Input
                id="f-services"
                name="services"
                required
                maxLength={200}
                placeholder={v.servicesPh}
              />
              <FieldDescription>Up to 3, separated by commas.</FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="f-comp">
                A competitor you watch{" "}
                <span className="font-normal text-muted-foreground">optional</span>
              </FieldLabel>
              <Input id="f-comp" name="competitor" maxLength={120} />
            </Field>

            {turnstileSiteKey ? (
              <>
                <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
                <div className="cf-turnstile min-h-16" data-sitekey={turnstileSiteKey} />
              </>
            ) : null}

            {error ? (
              <Alert variant="destructive" role="alert">
                <AlertCircle />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <Button type="submit" size="lg" disabled={submitting} className="h-11 text-[15px]">
              {submitting ? (
                <>
                  <Spinner /> Starting your audit…
                </>
              ) : (
                <>
                  Run my free audit <ArrowRight />
                </>
              )}
            </Button>
            <p className="m-0 text-center text-xs text-muted-foreground">
              Independent. Not affiliated with OpenAI, Google, Anthropic or Perplexity.
            </p>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
