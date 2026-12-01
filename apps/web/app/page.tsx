import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { AuditStartForm } from "@/components/site/audit-start-form";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ENGINES = [
  "ChatGPT",
  "Gemini",
  "Perplexity",
  "Claude",
  "Google AI Overviews",
  "Google AI Mode",
];

const SOURCES = [
  { domain: "avvo.com", answers: 31, listed: false },
  { domain: "justia.com", answers: 24, listed: true },
  { domain: "reddit.com", answers: 17, listed: false },
  { domain: "Your website", answers: 6, listed: true },
];

const SEGMENTS = [
  {
    id: "law",
    label: "Law firms",
    title: "One case pays for a year of this.",
    points: [
      "Avvo, Justia, Martindale and Super Lawyers gaps",
      "Practice-area pages the AI can quote",
      "Drafts kept within bar advertising rules",
    ],
    question: "best car accident lawyer in Dallas?",
    answer: [
      { name: "Benton Crane Injury", why: "large settlements", you: false },
      { name: "Your firm", why: "bilingual, 24/7 intake", you: true },
    ],
  },
  {
    id: "shopify",
    label: "Shopify brands",
    title: "Be the product the AI puts in the cart.",
    points: [
      "Tracking per product, not just per brand",
      "Product data and reviews the AI can read",
      "Installs from the Shopify App Store",
    ],
    question: "best running shoes for flat feet under $150?",
    answer: [
      { name: "Stridewell Arch Pro", why: "firm medial support", you: false },
      { name: "Your shoe", why: "wide toe box, $130", you: true },
    ],
  },
  {
    id: "agency",
    label: "Agencies",
    title: "A new service to sell, under your name.",
    points: [
      "White-label reports on your own domain",
      "Prospect audits that win new clients",
      "One login for every client",
    ],
    question: "emergency AC repair near Phoenix?",
    answer: [
      { name: "Desert Breeze Cooling", why: "24/7, upfront pricing", you: false },
      { name: "Your client", why: "same-day visits", you: true },
    ],
  },
];

const PLANS = [
  {
    name: "Shopify",
    price: "$49",
    points: ["30 questions weekly", "Up to 10 products", "Fix list"],
  },
  {
    name: "Report",
    price: "$199",
    points: ["40 questions weekly", "Monthly deep scan", "Fixes with drafts"],
  },
  {
    name: "Done-for-you",
    tag: "Law firms",
    price: "$399",
    points: ["Everything in Report", "We make the fixes", "Monthly call"],
    featured: true,
  },
  {
    name: "Agency",
    price: "$299",
    points: ["10 clients", "White-label reports", "Prospect audits"],
  },
];

const FAQ = [
  {
    q: "Can you guarantee ChatGPT will recommend us?",
    a: "No, and nobody honestly can. AI answers vary from run to run. We measure them properly and fix what the engines rely on, which raises your odds.",
  },
  {
    q: "How do you collect the answers?",
    a: "Through each provider’s official API with web search switched on, asked from your city. Every report shows the exact settings.",
  },
  {
    q: "I already pay an SEO agency. Is this different?",
    a: "Ranking on Google and being named by an AI overlap but aren’t the same. Many agencies use Upnamed to report on it. Invite yours.",
  },
  {
    q: "Do I need a developer?",
    a: "For about one fix in five. Each fix says who it’s for, with copy-paste steps.",
  },
];

function Eyebrow({ children }: { children: string }) {
  return <p className="m-0 text-sm font-semibold text-primary">{children}</p>;
}

function DashboardPreview() {
  const bars = [28, 32, 36, 44, 56, 66, 78, 86];
  const kpis = [
    { label: "Visibility score", value: "41", note: "▲ 9 this month", up: true },
    { label: "Mention rate", value: "34%", note: "▲ 19 pts", up: true },
    { label: "Avg. position", value: "2.4", note: "was 3.1", up: false },
    { label: "Share of voice", value: "18%", note: "leader 41%", up: false },
  ];
  return (
    <figure
      aria-label="Product preview: the Upnamed dashboard with sample data"
      className="m-0 w-full max-w-5xl overflow-hidden rounded-2xl border bg-muted text-left shadow-[0_40px_100px_-40px_rgba(24,24,27,0.3)]"
    >
      <div className="flex items-center gap-1.5 border-b bg-background px-3.5 py-3">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2.5 rounded-full bg-border" />
        ))}
        <span className="ml-3 font-mono text-xs text-muted-foreground">
          app.upnamed.com / sandoval-law
        </span>
      </div>
      <div className="grid md:grid-cols-[200px_1fr]">
        <div className="hidden flex-col gap-0.5 border-r bg-background p-3.5 text-[13px] text-muted-foreground md:flex">
          <span className="px-2.5 py-1.5 text-[11px]">SANDOVAL LAW</span>
          <span className="rounded-md bg-secondary px-2.5 py-1.5 font-medium text-foreground">
            Overview
          </span>
          <span className="px-2.5 py-1.5">Questions</span>
          <span className="px-2.5 py-1.5">Competitors</span>
          <span className="px-2.5 py-1.5">Sources</span>
          <span className="flex justify-between px-2.5 py-1.5">
            Fixes
            <Badge variant="secondary" className="bg-accent text-accent-foreground">
              7
            </Badge>
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-4">
          {kpis.map((k) => (
            <Card key={k.label} size="sm" className="gap-1 px-3.5">
              <span className="text-xs text-muted-foreground">{k.label}</span>
              <span className="text-3xl font-semibold tracking-tight">{k.value}</span>
              <span className={`text-xs ${k.up ? "text-primary" : "text-muted-foreground"}`}>
                {k.note}
              </span>
            </Card>
          ))}
          <Card size="sm" className="col-span-2 gap-3 px-3.5 lg:col-span-3">
            <span className="text-[13px] font-medium">Mention rate, weekly</span>
            <div className="flex h-28 items-end gap-2.5" aria-hidden="true">
              {bars.map((h, i) => (
                <div
                  key={h}
                  className="flex-1 rounded-sm bg-primary"
                  style={{ height: `${h}%`, opacity: 0.25 + (0.75 * i) / (bars.length - 1) }}
                />
              ))}
            </div>
          </Card>
          <Card size="sm" className="col-span-2 gap-2 px-3.5 text-[13px] lg:col-span-1">
            <span className="font-medium">This week</span>
            <span className="flex items-center gap-1.5">
              <Badge className="bg-success text-success-foreground">Gained</Badge> Perplexity · H-1B
            </span>
            <span className="flex items-center gap-1.5">
              <Badge className="bg-warning text-warning-foreground">Lost</Badge> Gemini · asylum
            </span>
          </Card>
        </div>
      </div>
    </figure>
  );
}

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="bg-dot-grid absolute inset-0 [mask-image:linear-gradient(180deg,black,transparent_60%)]"
          />
          <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-6 px-6 pt-20 text-center md:pt-24">
            <Badge
              variant="outline"
              asChild
              className="h-7 gap-2 rounded-full bg-background px-3 text-[13px] font-normal"
            >
              <Link href="/#who">
                <span className="font-semibold text-primary">New</span>
                Built for law firms, Shopify brands and agencies
                <ArrowRight />
              </Link>
            </Badge>
            <h1 className="m-0 max-w-5xl text-[clamp(44px,6.4vw,80px)] leading-none font-bold tracking-[-0.045em] text-balance">
              See who AI recommends.{" "}
              <span className="text-muted-foreground">Then make it you.</span>
            </h1>
            <p className="m-0 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Upnamed asks ChatGPT, Gemini, Perplexity, Claude and Google AI the questions your
              customers ask, every week. You get who was named, the sources the AI trusted, and a
              ranked list of fixes.
            </p>
            <AuditStartForm id="hero-biz" />
            <p className="m-0 text-[13px] text-muted-foreground">
              Free · about 60 seconds · no card
            </p>
            <div className="mt-8 flex w-full justify-center">
              <DashboardPreview />
            </div>
          </div>
        </section>

        {/* Engines */}
        <section
          aria-label="Engines we check"
          className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 pt-14 pb-6"
        >
          <p className="m-0 text-[13px] text-muted-foreground">
            We ask the engines your customers use
          </p>
          <div className="flex flex-wrap justify-center gap-x-10 gap-y-3 text-lg font-semibold text-muted-foreground">
            {ENGINES.map((e) => (
              <span key={e}>{e}</span>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section
          id="how"
          className="mx-auto flex max-w-6xl scroll-mt-20 flex-col gap-10 px-6 py-24"
        >
          <div className="flex max-w-2xl flex-col gap-3">
            <Eyebrow>HOW IT WORKS</Eyebrow>
            <h2 className="m-0 text-4xl font-bold tracking-tight md:text-[44px] md:leading-[1.05]">
              A record of what AI actually said. Not a guess.
            </h2>
            <p className="m-0 text-[17px] leading-relaxed text-muted-foreground">
              AI answers change from one ask to the next, so every question is asked several times
              on every engine.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <span className="mb-2 flex size-9 items-center justify-center rounded-lg bg-accent font-semibold text-accent-foreground">
                  1
                </span>
                <CardTitle className="text-xl font-semibold">Ask the real questions</CardTitle>
                <CardDescription className="text-[15px]">
                  40 buyer questions built from your industry, city and services. Edit any of them.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-1.5 rounded-lg border bg-muted p-3 font-mono text-xs text-muted-foreground">
                  <span>best H-1B lawyer in Houston</span>
                  <span>vegan running shoes for wide feet</span>
                  <span>emergency AC repair near Phoenix</span>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <span className="mb-2 flex size-9 items-center justify-center rounded-lg bg-accent font-semibold text-accent-foreground">
                  2
                </span>
                <CardTitle className="text-xl font-semibold">Measure who gets named</CardTitle>
                <CardDescription className="text-[15px]">
                  Every business mentioned, its position, the reason given, and the sites cited.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-[13px]">
                <div className="flex justify-between">
                  <span>Alvarez &amp; Reyes</span>
                  <span className="text-muted-foreground">41%</span>
                </div>
                <Progress
                  value={41}
                  className="h-1.5 [&>*]:bg-chart-2"
                  aria-label="Alvarez and Reyes share"
                />
                <div className="flex justify-between font-semibold">
                  <span>You</span>
                  <span>18%</span>
                </div>
                <Progress value={18} className="h-1.5" aria-label="Your share" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <span className="mb-2 flex size-9 items-center justify-center rounded-lg bg-accent font-semibold text-accent-foreground">
                  3
                </span>
                <CardTitle className="text-xl font-semibold">Fix what the AI relies on</CardTitle>
                <CardDescription className="text-[15px]">
                  A ranked to-do list: listings, crawlers, pages, reviews. Each with steps and a
                  draft.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-1.5 text-[13px]">
                {["Claim your Avvo profile", "Unblock GPTBot"].map((f) => (
                  <div
                    key={f}
                    className="flex items-center justify-between rounded-md border px-2.5 py-2"
                  >
                    <span>{f}</span>
                    <Badge className="bg-accent text-accent-foreground">High</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Sources */}
        <section aria-label="Sources" className="border-y bg-muted">
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 py-24 lg:grid-cols-2">
            <div className="flex flex-col gap-3.5">
              <Eyebrow>THE PART EVERYONE MISSES</Eyebrow>
              <h2 className="m-0 text-4xl leading-[1.08] font-bold tracking-tight">
                AI didn’t pick your competitor. It read about them somewhere.
              </h2>
              <p className="m-0 text-[17px] leading-relaxed text-muted-foreground">
                See every site the engines cited, and where competitors are listed and you aren’t.
                That gap is usually the fastest win.
              </p>
            </div>
            <Card className="py-0">
              <Table aria-label="Sample: cited sources and whether you are listed">
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5">Cited source</TableHead>
                    <TableHead>Answers</TableHead>
                    <TableHead className="pr-5">You listed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SOURCES.map((s) => (
                    <TableRow key={s.domain}>
                      <TableCell className="py-3.5 pl-5">{s.domain}</TableCell>
                      <TableCell>{s.answers}</TableCell>
                      <TableCell className="pr-5">
                        <Badge
                          className={
                            s.listed
                              ? "bg-success text-success-foreground"
                              : "bg-warning text-warning-foreground"
                          }
                        >
                          {s.listed ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        </section>

        {/* Who it's for */}
        <section id="who" className="mx-auto flex max-w-6xl scroll-mt-20 flex-col gap-8 px-6 py-24">
          <div className="flex max-w-2xl flex-col gap-3">
            <Eyebrow>WHO IT’S FOR</Eyebrow>
            <h2 className="m-0 text-4xl font-bold tracking-tight md:text-[44px] md:leading-[1.05]">
              One engine. Tuned for three kinds of business.
            </h2>
          </div>
          <Tabs defaultValue="law" className="gap-6">
            <TabsList>
              {SEGMENTS.map((s) => (
                <TabsTrigger key={s.id} value={s.id}>
                  {s.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {SEGMENTS.map((s) => (
              <TabsContent key={s.id} value={s.id}>
                <Card className="p-8 md:p-9">
                  <div className="grid items-center gap-8 lg:grid-cols-2">
                    <div className="flex flex-col gap-4">
                      <h3 className="m-0 text-3xl font-bold tracking-tight">{s.title}</h3>
                      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[15px]">
                        {s.points.map((p) => (
                          <li key={p} className="flex gap-2">
                            <Check
                              className="mt-0.5 size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            {p}
                          </li>
                        ))}
                      </ul>
                      <Button variant="link" asChild className="h-auto self-start p-0 text-[15px]">
                        <Link href="/#pricing">
                          See the plan <ArrowRight />
                        </Link>
                      </Button>
                    </div>
                    <div className="flex flex-col gap-3 rounded-xl border bg-muted p-4">
                      <span className="self-end rounded-[12px_12px_3px_12px] bg-foreground px-3 py-2 text-sm text-background">
                        {s.question}
                      </span>
                      <ol className="m-0 flex flex-col gap-1 pl-5 text-sm leading-relaxed">
                        {s.answer.map((a) => (
                          <li key={a.name}>
                            <strong
                              className={
                                a.you ? "rounded bg-accent px-1.5 text-accent-foreground" : ""
                              }
                            >
                              {a.name}
                            </strong>{" "}
                            — {a.why}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </Card>
              </TabsContent>
            ))}
          </Tabs>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20 border-t bg-muted">
          <div className="mx-auto flex max-w-6xl flex-col gap-9 px-6 py-24">
            <div className="flex flex-col items-center gap-3 text-center">
              <Eyebrow>PRICING</Eyebrow>
              <h2 className="m-0 text-4xl font-bold tracking-tight md:text-[44px]">
                Plain pricing. All six engines.
              </h2>
              <p className="m-0 text-muted-foreground">
                Monthly, cancel any time. Paid plans open soon; start with the free audit.
              </p>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {PLANS.map((p) => (
                <Card
                  key={p.name}
                  className={
                    p.featured
                      ? "ring-2 ring-primary shadow-[0_20px_50px_-30px_var(--primary)]"
                      : ""
                  }
                >
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between text-[15px] font-semibold">
                      {p.name}
                      {p.tag ? (
                        <Badge className="bg-accent text-accent-foreground">{p.tag}</Badge>
                      ) : null}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-4">
                    <p className="m-0 text-4xl font-bold tracking-tight">
                      {p.price}
                      <span className="text-sm font-normal text-muted-foreground">/mo</span>
                    </p>
                    <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
                      {p.points.map((pt) => (
                        <li key={pt} className="flex gap-2">
                          <Check
                            className="mt-0.5 size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          {pt}
                        </li>
                      ))}
                    </ul>
                    <Button
                      asChild
                      variant={p.featured ? "default" : "outline"}
                      size="lg"
                      className="mt-auto"
                    >
                      <Link href="/audit">Start with a free audit</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto flex max-w-3xl scroll-mt-20 flex-col gap-6 px-6 py-24">
          <h2 className="m-0 text-center text-4xl font-bold tracking-tight">Questions</h2>
          <Accordion type="single" collapsible defaultValue="q0" className="border-t">
            {FAQ.map((f, i) => (
              <AccordionItem key={f.q} value={`q${i}`}>
                <AccordionTrigger className="text-base">{f.q}</AccordionTrigger>
                <AccordionContent className="text-[15px] leading-relaxed text-muted-foreground">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* Final CTA */}
        <section aria-label="Run your audit" className="mx-auto mb-24 max-w-6xl px-6">
          <div className="relative flex flex-col items-center gap-4 overflow-hidden rounded-3xl bg-inverse px-8 py-16 text-center text-inverse-foreground">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(color-mix(in_oklch,var(--inverse-foreground),transparent_85%)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
            />
            <h2 className="relative m-0 text-4xl font-bold tracking-tight md:text-[44px]">
              Find out what AI says about you.
            </h2>
            <p className="relative m-0 text-[17px] text-inverse-muted">
              Before your customers do. Free, about 60 seconds.
            </p>
            <Button asChild size="lg" variant="secondary" className="relative h-11 px-5">
              <Link href="/audit">Run your free audit</Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
