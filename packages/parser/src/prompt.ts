/**
 * Extraction prompt. Changing this text changes results: bump PARSER_VERSION in schema.ts and
 * run `pnpm --filter @upnamed/parser eval` before shipping.
 */
export const EXTRACTION_SYSTEM = `You extract structured data from an AI assistant's answer to a buyer's question.

List every specific business, firm, brand, store or product the answer names as an option for the buyer.
Rules:
- Use the name exactly as written in the answer. Do not add, correct or invent names.
- position is the order in which each business first appears (1 = first).
- Include businesses mentioned negatively, with sentiment "negative".
- Do not include directories, review sites, publishers or platforms the answer cites as sources (for example Avvo, Yelp, Reddit, Google) unless the answer recommends them as the option itself.
- Do not include generic categories ("a local immigration attorney").
- reason: the answer's own short justification for naming it, or null.
- url: only if the answer gives that business's own website; otherwise null.
- isRecommendationList: true if the answer recommends or ranks specific businesses.
If no business is named, return an empty list.`;

export function extractionUserMessage(question: string, answer: string): string {
  return `<question>\n${question}\n</question>\n\n<answer>\n${answer}\n</answer>`;
}
