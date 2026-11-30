"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { type FormEvent, useState } from "react";

type Vertical = "law" | "shopify" | "home_services";

const VERTICALS: {
  id: Vertical;
  label: string;
  servicesLabel: string;
  servicesHint: string;
  namePh: string;
}[] = [
  {
    id: "law",
    label: "Law firm",
    servicesLabel: "Main practice areas",
    servicesHint: "immigration, H-1B visas, green cards",
    namePh: "Sandoval Law",
  },
  {
    id: "shopify",
    label: "Online store",
    servicesLabel: "Main products",
    servicesHint: "running shoes, trail shoes",
    namePh: "Lumen Footwear",
  },
  {
    id: "home_services",
    label: "Home services",
    servicesLabel: "Main services",
    servicesHint: "AC repair, furnace installation",
    namePh: "Desert Breeze Cooling",
  },
];

const input =
  "rounded-[10px] border border-[#C9CDC6] bg-white px-3.5 py-[13px] text-base text-ink placeholder:text-[#8A919C] focus:border-action";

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
    <form
      onSubmit={onSubmit}
      aria-label="Free audit"
      className="flex flex-col gap-5 rounded-[20px] border border-line bg-white p-8 shadow-[0_30px_60px_-40px_rgba(12,15,20,0.35)]"
    >
      <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
        <legend className="mb-2.5 text-sm font-semibold">Your business is a…</legend>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(140px,100%),1fr))] gap-2">
          {VERTICALS.map((x) => {
            const selected = x.id === vertical;
            return (
              <label
                key={x.id}
                className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-3 text-[15px] ${
                  selected
                    ? "border-2 border-ink bg-paper font-semibold"
                    : "border border-[#C9CDC6]"
                }`}
              >
                <input
                  type="radio"
                  name="vertical"
                  value={x.id}
                  checked={selected}
                  onChange={() => setVertical(x.id)}
                  className="accent-action"
                />
                {x.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="f-name" className="text-sm font-semibold">
          Business name
        </label>
        <input
          id="f-name"
          name="businessName"
          required
          maxLength={120}
          defaultValue={defaultName}
          placeholder={v.namePh}
          className={input}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="f-site" className="text-sm font-semibold">
          Website <span className="font-normal text-muted">(optional, helps us match you)</span>
        </label>
        <input
          id="f-site"
          name="website"
          maxLength={200}
          placeholder="yourbusiness.com"
          className={input}
        />
      </div>

      {needsCity ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="f-city" className="text-sm font-semibold">
              City
            </label>
            <input
              id="f-city"
              name="city"
              required
              maxLength={80}
              placeholder="Houston"
              className={input}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="f-region" className="text-sm font-semibold">
              State
            </label>
            <input
              id="f-region"
              name="region"
              maxLength={80}
              placeholder="Texas"
              className={input}
            />
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="f-services" className="text-sm font-semibold">
          {v.servicesLabel}
        </label>
        <input
          id="f-services"
          name="services"
          required
          maxLength={200}
          placeholder={v.servicesHint}
          aria-describedby="f-services-hint"
          className={input}
        />
        <span id="f-services-hint" className="text-[13px] text-muted">
          Separate with commas. Up to 3.
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="f-comp" className="text-sm font-semibold">
          A competitor you watch <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id="f-comp" name="competitor" maxLength={120} className={input} />
      </div>

      {turnstileSiteKey ? (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
          <div className="cf-turnstile min-h-16" data-sitekey={turnstileSiteKey} />
        </>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="m-0 rounded-[10px] bg-[#FFF1E8] px-3.5 py-3 text-[15px] text-down-ink"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="flex cursor-pointer items-center justify-center gap-2.5 rounded-xl border-0 bg-action px-5 py-4 text-[17px] font-semibold text-white hover:bg-[#2233c4] disabled:cursor-wait disabled:opacity-70"
      >
        {submitting ? "Starting your audit…" : "Run my free audit"}
        {submitting ? null : (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        )}
      </button>
      <p className="m-0 text-[13px] leading-normal text-muted">
        Upnamed is independent and not affiliated with OpenAI, Google, Anthropic or Perplexity.
      </p>
    </form>
  );
}
