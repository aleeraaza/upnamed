import Link from "next/link";
import { AuditStartForm } from "@/components/site/audit-start-form";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

const ENGINES = [
  "ChatGPT",
  "Gemini",
  "Perplexity",
  "Claude",
  "Google AI Overviews",
  "Google AI Mode",
];

const STEPS = [
  {
    n: "01 — ASK",
    title: "The 40 questions your buyers really ask",
    body: "Built from your industry, city and services: “best DUI lawyer near Midtown”, “vegan running shoes for wide feet”. You can edit every one.",
  },
  {
    n: "02 — MEASURE",
    title: "Who’s named, in what order, and why",
    body: "For every answer we record each business mentioned, its position, the reason the AI gave, and the websites it cited to get there.",
  },
  {
    n: "03 — FIX",
    title: "A ranked list of changes, drafted for you",
    body: "Missing listings, blocked AI crawlers, pages the AI can’t find, reviews where competitors outnumber you. Each fix comes with the draft.",
  },
];

const SOURCES = [
  { domain: "avvo.com", count: 31, listed: false, width: "92%" },
  { domain: "justia.com", count: 24, listed: true, width: "71%" },
  { domain: "reddit.com", count: 17, listed: false, width: "50%" },
  { domain: "Your website", count: 6, listed: true, width: "18%" },
];

const SEGMENTS = [
  {
    tag: "LAW FIRMS",
    title: "One case pays for a year of this.",
    question: "“best car accident lawyer in Dallas”",
    points: [
      "Avvo, Justia, Martindale and Super Lawyers gaps",
      "Practice-area pages the AI can quote",
      "Wording kept within bar advertising rules",
    ],
    cta: "See the law-firm plan →",
  },
  {
    tag: "SHOPIFY BRANDS",
    title: "Be the product the AI puts in the cart.",
    question: "“best running shoes for flat feet under $150”",
    points: [
      "Tracking per product, not just per brand",
      "Product data and reviews the AI can read",
      "Installs from the Shopify App Store",
    ],
    cta: "See the Shopify plan →",
  },
  {
    tag: "AGENCIES · HOME SERVICES",
    title: "A new service to sell, under your name.",
    question: "“emergency AC repair near Phoenix”",
    points: [
      "White-label reports on your own domain",
      "Prospect audits that win new clients",
      "One login for every client",
    ],
    cta: "See agency pricing →",
  },
];

const FIXES = [
  {
    level: "HIGH",
    title: "Claim and complete your Avvo profile",
    detail: "Cited in 31 answers. All 3 competitors are listed. About 30 min.",
  },
  {
    level: "HIGH",
    title: "Unblock GPTBot and PerplexityBot in robots.txt",
    detail: "Two engines can’t read your site. 5 min for your developer.",
  },
  {
    level: "MED",
    title: "Add an H-1B page with fees and timelines",
    detail: "Competitors are quoted from theirs. Draft ready.",
  },
  {
    level: "MED",
    title: "Add LegalService markup to your homepage",
    detail: "Code snippet ready to paste.",
  },
];

const PLANS = [
  {
    name: "Shopify",
    price: "$49",
    points: ["30 questions, weekly", "Up to 10 products", "Fix list"],
    cta: "Start with a free audit",
    featured: false,
  },
  {
    name: "Report",
    price: "$199",
    points: ["40 questions, weekly", "Monthly deep scan", "Fix list with drafts"],
    cta: "Start with a free audit",
    featured: false,
  },
  {
    name: "Done-for-you",
    tag: "LAW FIRMS",
    price: "$399",
    points: ["Everything in Report", "We make the fixes", "Monthly call and pages written"],
    cta: "Start with a free audit",
    featured: true,
  },
  {
    name: "Agency",
    price: "$299",
    points: ["10 clients included", "White-label, your domain", "Prospect audits"],
    cta: "Start with a free audit",
    featured: false,
  },
];

const FAQ = [
  {
    q: "Can you guarantee ChatGPT will recommend us?",
    a: "No, and nobody honestly can. AI answers vary from run to run. We measure them properly and fix what the engines rely on, which raises your odds.",
  },
  {
    q: "How do you collect the answers?",
    a: "Through each provider’s official API with web search switched on, asked from your city. We show the exact settings on every report.",
  },
  {
    q: "I already pay an SEO agency. Is this different?",
    a: "Rankings on Google and being named by an AI overlap but aren’t the same. Many agencies use Upnamed to report on it. Invite yours.",
  },
  {
    q: "Do I need a developer?",
    a: "For about one fix in five. Each fix says who it’s for, with copy-paste steps.",
  },
];

const h2 = "m-0 font-display font-extrabold tracking-[-0.03em] text-balance";
const mono = "font-mono";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-[1240px] grid-cols-[repeat(auto-fit,minmax(min(480px,100%),1fr))] items-center gap-16 px-8 pt-[88px] pb-[72px]">
          <div className="flex flex-col gap-7">
            <p className={`${mono} m-0 text-[13px] tracking-[0.08em] text-muted uppercase`}>
              AI search visibility · tracked weekly
            </p>
            <h1 className="m-0 font-display text-[clamp(44px,6vw,84px)] leading-[0.98] font-extrabold tracking-[-0.035em] text-balance">
              ChatGPT just recommended three firms.{" "}
              <span className="marker">You weren’t one of them.</span>
            </h1>
            <p className="m-0 max-w-[560px] text-[19px] leading-[1.55] text-text-2 text-pretty">
              Upnamed asks ChatGPT, Gemini, Perplexity, Claude and Google AI the questions your
              customers ask, every week. Then it shows who gets named instead of you, which sources
              the AI trusted, and the exact fixes that change the answer.
            </p>
            <AuditStartForm id="hero-biz" />
            <p className="m-0 text-sm text-muted">
              60 seconds. No card. 5 questions on 2 engines, free.
            </p>
          </div>

          <figure className="m-0" aria-label="Example of an AI answer that leaves out the business">
            <div className="overflow-hidden rounded-[20px] border border-line bg-white shadow-[0_30px_60px_-30px_rgba(12,15,20,0.35)]">
              <div
                className={`${mono} flex items-center justify-between gap-3 border-b border-line-2 px-5 py-3.5 text-xs text-muted`}
              >
                <span>Run 7 of 20 · ChatGPT · web search on</span>
                <span>Houston, TX</span>
              </div>
              <div className="flex flex-col gap-[18px] px-6 pt-6 pb-2">
                <div className="max-w-[80%] self-end rounded-[16px_16px_4px_16px] bg-ink px-4 py-3 text-[15px] leading-[1.45] text-white">
                  Who’s the best immigration lawyer in Houston for a work visa?
                </div>
                <div className="flex flex-col gap-3 text-[15px] leading-[1.55] text-[#1E242D]">
                  <p className="m-0">
                    Here are three firms in Houston with strong reviews for employment-based visas:
                  </p>
                  <ol className="m-0 flex list-decimal flex-col gap-2 pl-[22px]">
                    <li>
                      <strong>Alvarez &amp; Reyes Immigration</strong> — H-1B and L-1 focus, 4.9 on
                      Avvo.
                    </li>
                    <li>
                      <strong>Harbor Point Law Group</strong> — frequently cited for fast filings.
                    </li>
                    <li>
                      <strong>Calloway Visa Partners</strong> — free first consultation.
                    </li>
                  </ol>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {["avvo.com", "reddit.com/r/houston", "justia.com"].map((s) => (
                      <span
                        key={s}
                        className={`${mono} rounded-full border border-line px-2.5 py-1 text-xs text-muted`}
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mx-6 mt-4 mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[14px] bg-ink px-[18px] py-4 text-white">
                <div className="flex flex-col gap-0.5">
                  <span className={`${mono} text-xs text-[#B8BEC9]`}>Sandoval Law (you)</span>
                  <span className="font-display text-[22px] font-bold">
                    Named in 3 of 20 answers
                  </span>
                </div>
                <span className="text-sm font-semibold text-marker">3 fixes found →</span>
              </div>
            </div>
            <figcaption className="mt-3 text-[13px] text-muted">
              Illustration. Firm names are fictional.
            </figcaption>
          </figure>
        </section>

        {/* Engines */}
        <section aria-label="Engines we check" className="border-y border-line">
          <div
            className={`${mono} mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-9 gap-y-[18px] px-8 py-[22px] text-sm text-text-2`}
          >
            <span className="text-muted">WE ASK</span>
            {ENGINES.map((e) => (
              <span key={e}>{e}</span>
            ))}
          </div>
        </section>

        {/* How */}
        <section id="how" className="mx-auto flex max-w-[1240px] flex-col gap-14 px-8 pt-28 pb-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className={`${h2} max-w-[720px] text-[clamp(36px,4.4vw,60px)] leading-[1.02]`}>
              Not a score. A record of what the AI actually said.
            </h2>
            <p className="m-0 max-w-[380px] text-[17px] leading-[1.55] text-text-2">
              AI answers change from one ask to the next, so we never report a single yes or no.
              Every question is asked several times on every engine.
            </p>
          </div>
          <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] border-t-2 border-ink p-0">
            {STEPS.map((s) => (
              <li key={s.n} className="flex flex-col gap-3.5 pt-7 pr-7 pb-2">
                <span className={`${mono} text-sm text-action`}>{s.n}</span>
                <h3 className="m-0 font-display text-[28px] font-bold tracking-[-0.02em]">
                  {s.title}
                </h3>
                <p className="m-0 text-base leading-relaxed text-text-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Sources band */}
        <section aria-label="Sources behind the answer" className="bg-ink text-white">
          <div className="mx-auto grid max-w-[1240px] grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] items-center gap-16 px-8 py-[104px]">
            <div className="flex flex-col gap-[22px]">
              <p className={`${mono} m-0 text-[13px] tracking-[0.08em] text-marker`}>
                THE PART EVERYONE MISSES
              </p>
              <h2 className={`${h2} text-[clamp(34px,4vw,54px)] leading-[1.04]`}>
                The AI didn’t pick your competitor. It read about them somewhere.
              </h2>
              <p className="m-0 max-w-[520px] text-[17px] leading-relaxed text-[#C5CAD3]">
                Upnamed lists every website the engines cited for your questions, and marks the ones
                where your competitors appear and you don’t. That gap is usually the fastest win.
              </p>
            </div>
            <div
              role="img"
              aria-label="Sample chart: cited sources, with whether you are listed on each"
              className="flex flex-col gap-[18px] rounded-[20px] border border-[#262D38] bg-ink-2 p-7"
            >
              <div className={`${mono} flex justify-between text-xs text-[#9AA2AF]`}>
                <span>CITED SOURCE</span>
                <span>CITATIONS · YOU LISTED?</span>
              </div>
              {SOURCES.map((s) => (
                <div key={s.domain} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[15px]">
                    <span>{s.domain}</span>
                    <span className={`${mono} ${s.listed ? "text-up" : "text-down"}`}>
                      {s.count} · {s.listed ? "yes" : "no"}
                    </span>
                  </div>
                  <div className="h-2 rounded bg-[#262D38]">
                    <div
                      className={`h-2 rounded ${s.listed ? "bg-up" : "bg-down"}`}
                      style={{ width: s.width }}
                    />
                  </div>
                </div>
              ))}
              <p className="m-0 text-[13px] text-[#9AA2AF]">Sample data for illustration.</p>
            </div>
          </div>
        </section>

        {/* Who */}
        <section id="who" className="mx-auto flex max-w-[1240px] flex-col gap-12 px-8 py-28">
          <h2 className={`${h2} max-w-[820px] text-[clamp(36px,4.4vw,60px)] leading-[1.02]`}>
            Built for three kinds of business. Tuned for each.
          </h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-5">
            {SEGMENTS.map((s) => (
              <article
                key={s.tag}
                className="flex flex-col gap-[18px] rounded-[20px] border border-line bg-white p-8"
              >
                <p className={`${mono} m-0 text-[13px] text-action`}>{s.tag}</p>
                <h3 className="m-0 font-display text-[30px] leading-[1.1] font-bold tracking-[-0.02em]">
                  {s.title}
                </h3>
                <p
                  className={`${mono} m-0 rounded-[10px] bg-paper px-3.5 py-3 text-[15px] text-muted`}
                >
                  {s.question}
                </p>
                <ul className="m-0 flex flex-col gap-2 pl-5 text-base leading-normal text-text-2">
                  {s.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <Link href="/#pricing" className="mt-auto py-2.5 text-base font-semibold">
                  {s.cta}
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* Fix list preview */}
        <section aria-label="Fix list" className="bg-paper-2">
          <div className="mx-auto grid max-w-[1240px] grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] items-center gap-14 px-8 py-[104px]">
            <div className="flex flex-col gap-5">
              <h2 className={`${h2} text-[clamp(34px,4vw,54px)] leading-[1.04]`}>
                Monday morning, you get a to-do list.
              </h2>
              <p className="m-0 max-w-[500px] text-[17px] leading-relaxed text-text-2">
                Ranked by how much each fix should move your numbers against how long it takes. Do
                it yourself, hand it to your developer, or let us do it on the Done-for-you plan.
              </p>
            </div>
            <ul className="m-0 list-none overflow-hidden rounded-[20px] border border-line bg-white p-0">
              {FIXES.map((f, i) => (
                <li
                  key={f.title}
                  className={`flex items-start gap-4 px-6 py-5 ${i < FIXES.length - 1 ? "border-b border-line-2" : ""}`}
                >
                  <span
                    className={`${mono} rounded-md px-2 py-1 text-xs ${
                      f.level === "HIGH" ? "bg-ink text-marker" : "bg-line text-ink"
                    }`}
                  >
                    {f.level}
                  </span>
                  <div className="flex flex-col gap-1">
                    <strong className="text-base">{f.title}</strong>
                    <span className="text-sm text-muted">{f.detail}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto flex max-w-[1240px] flex-col gap-12 px-8 py-28">
          <div className="flex max-w-[760px] flex-col gap-3.5">
            <h2 className={`${h2} text-[clamp(36px,4.4vw,60px)] leading-[1.02]`}>Plain pricing.</h2>
            <p className="m-0 text-[17px] leading-relaxed text-text-2">
              Monthly, cancel any time. Every plan includes all six engines. Paid plans open soon:
              start with the free audit today.
            </p>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-4">
            {PLANS.map((p) => (
              <article
                key={p.name}
                className={`flex flex-col gap-4 rounded-[20px] p-7 ${
                  p.featured
                    ? "border-2 border-ink bg-ink text-white"
                    : "border border-line bg-white"
                }`}
              >
                <h3 className="m-0 flex items-center justify-between gap-2 text-lg">
                  {p.name}
                  {p.tag ? (
                    <span className={`${mono} rounded-md bg-marker px-2 py-1 text-[11px] text-ink`}>
                      {p.tag}
                    </span>
                  ) : null}
                </h3>
                <p className="m-0 font-display text-5xl font-extrabold tracking-[-0.03em]">
                  {p.price}
                  <span
                    className={`text-base font-medium ${p.featured ? "text-[#B8BEC9]" : "text-muted"}`}
                  >
                    /mo
                  </span>
                </p>
                <ul
                  className={`m-0 flex flex-col gap-2 pl-5 text-[15px] ${p.featured ? "text-[#D5D9E0]" : "text-text-2"}`}
                >
                  {p.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
                <Link
                  href="/audit"
                  className={`mt-auto rounded-full p-3 text-center font-semibold no-underline ${
                    p.featured
                      ? "bg-white text-ink hover:text-ink"
                      : "border border-ink hover:bg-ink hover:text-white"
                  }`}
                >
                  {p.cta}
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section aria-label="Questions" className="border-t border-line">
          <div className="mx-auto grid max-w-[1240px] grid-cols-[repeat(auto-fit,minmax(min(360px,100%),1fr))] gap-12 px-8 py-24">
            <h2 className={`${h2} text-[clamp(32px,3.6vw,48px)] leading-[1.04]`}>
              Straight answers.
            </h2>
            <div className="flex flex-col">
              {FAQ.map((f, i) => (
                <details
                  key={f.q}
                  open={i === 0}
                  className={`border-t border-[#C9CDC6] py-[22px] ${i === FAQ.length - 1 ? "border-b" : ""}`}
                >
                  <summary className="cursor-pointer text-[19px] font-semibold">{f.q}</summary>
                  <p className="mt-3.5 mb-0 text-base leading-relaxed text-text-2">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section aria-label="Run your audit" className="bg-action text-white">
          <div className="mx-auto flex max-w-[1240px] flex-col items-start gap-7 px-8 py-[104px]">
            <h2
              className={`${h2} max-w-[900px] text-[clamp(40px,5.4vw,76px)] leading-[0.98] tracking-[-0.035em]`}
            >
              Find out what the AI says about you. Before your customers do.
            </h2>
            <AuditStartForm id="cta-biz" tone="onBlue" />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
