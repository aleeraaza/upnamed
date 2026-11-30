import { expandTemplates, type GeneratedQuestion, type QuestionTemplate } from "@upnamed/core";

export type VerticalId = "law" | "shopify" | "home_services";

/**
 * Everything industry-specific lives in a pack. Adding an industry = adding a pack and a landing
 * page; engines, parser and scoring don't change.
 */
export interface VerticalPack {
  id: VerticalId;
  label: string;
  questionTemplates: QuestionTemplate[];
  /** Directories and review sites AI engines cite for this industry. Used for source-gap fixes. */
  keySources: string[];
  /** schema.org types the business website should declare. */
  schemaTypes: string[];
  /** Injected into every content draft prompt for this industry. */
  complianceNotes: string[];
  /** Default number of tracked questions. */
  defaultQuestionCount: number;
}

export const LAW_PACK: VerticalPack = {
  id: "law",
  label: "Law firms",
  questionTemplates: [
    { template: "best {service} lawyer in {city}", intent: "discovery" },
    { template: "who is the best {service} attorney in {city}", intent: "discovery" },
    { template: "top rated {service} law firm in {city}", intent: "discovery" },
    { template: "{service} lawyer near {neighborhood}", intent: "discovery" },
    { template: "{language}-speaking {service} lawyer in {city}", intent: "discovery" },
    { template: "affordable {service} lawyer in {city}", intent: "price" },
    { template: "how much does a {service} lawyer cost in {city}", intent: "price" },
    { template: "{service} lawyer in {city} with free consultation", intent: "price" },
    { template: "which {service} law firm in {city} has the best reviews", intent: "comparison" },
    { template: "{service} lawyer in {city} open on weekends", intent: "urgent" },
  ],
  keySources: [
    "avvo.com",
    "justia.com",
    "martindale.com",
    "superlawyers.com",
    "lawyers.com",
    "findlaw.com",
    "nolo.com",
    "yelp.com",
    "google.com",
    "bbb.org",
  ],
  schemaTypes: ["LegalService", "Attorney"],
  complianceNotes: [
    "Lawyer advertising rules apply: do not call the firm 'the best', 'top' or 'leading' unless an award is named and dated.",
    "Never promise or imply a result. Past results do not guarantee future outcomes.",
    "Do not describe attorneys as 'specialists' unless certified by a recognised board in that state.",
  ],
  defaultQuestionCount: 40,
};

export const SHOPIFY_PACK: VerticalPack = {
  id: "shopify",
  label: "Shopify brands",
  questionTemplates: [
    { template: "best {product} for {useCase}", intent: "discovery" },
    { template: "best {product} under {price}", intent: "price" },
    { template: "top {product} brands", intent: "discovery" },
    { template: "{product} recommendations for {audience}", intent: "discovery" },
    { template: "is {brand} a good {product} brand", intent: "comparison" },
    { template: "{brand} vs {competitor}", intent: "comparison" },
    { template: "where to buy {product} online in {country}", intent: "discovery" },
  ],
  keySources: [
    "reddit.com",
    "youtube.com",
    "amazon.com",
    "trustpilot.com",
    "wirecutter.com",
    "rtings.com",
    "nytimes.com",
    "forbes.com",
  ],
  schemaTypes: ["Product", "Organization"],
  complianceNotes: [
    "Only state product claims the brand can prove; no health or medical claims.",
    "Disclose affiliate relationships in any comparison content.",
  ],
  defaultQuestionCount: 30,
};

export const HOME_SERVICES_PACK: VerticalPack = {
  id: "home_services",
  label: "Home services",
  questionTemplates: [
    { template: "best {service} company in {city}", intent: "discovery" },
    { template: "{service} near {neighborhood}", intent: "discovery" },
    { template: "emergency {service} in {city}", intent: "urgent" },
    { template: "24 hour {service} {city}", intent: "urgent" },
    { template: "affordable {service} in {city}", intent: "price" },
    { template: "how much does {service} cost in {city}", intent: "price" },
    { template: "most trusted {service} company in {city}", intent: "comparison" },
  ],
  keySources: [
    "yelp.com",
    "angi.com",
    "homeadvisor.com",
    "thumbtack.com",
    "bbb.org",
    "nextdoor.com",
    "google.com",
  ],
  schemaTypes: ["HomeAndConstructionBusiness", "LocalBusiness"],
  complianceNotes: ["Only mention licences, insurance and warranties the business actually holds."],
  defaultQuestionCount: 30,
};

export const VERTICALS: Record<VerticalId, VerticalPack> = {
  law: LAW_PACK,
  shopify: SHOPIFY_PACK,
  home_services: HOME_SERVICES_PACK,
};

export function getVertical(id: string): VerticalPack {
  const pack = (VERTICALS as Record<string, VerticalPack | undefined>)[id];
  if (!pack) throw new Error(`Unknown vertical: ${id}`);
  return pack;
}

/**
 * Template-based starter questions. Onboarding later expands these with an LLM and lets the user
 * edit them; this is the deterministic base so a workspace always has questions.
 */
export function starterQuestions(
  pack: VerticalPack,
  vars: Record<string, string[]>,
  limit: number = pack.defaultQuestionCount,
): GeneratedQuestion[] {
  return expandTemplates(pack.questionTemplates, vars, limit);
}
