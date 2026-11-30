export interface QuestionTemplate {
  /** Uses `{placeholders}` filled from the workspace, e.g. "best {service} lawyer in {city}". */
  template: string;
  intent: "discovery" | "comparison" | "price" | "urgent";
}

export interface GeneratedQuestion {
  text: string;
  intent: QuestionTemplate["intent"];
}

const PLACEHOLDER = /\{([a-zA-Z]+)\}/g;

/**
 * Expand templates against list-valued variables (every combination), skipping a template
 * that names a variable with no values. Output is deduped case-insensitively and capped at `limit`.
 */
export function expandTemplates(
  templates: QuestionTemplate[],
  vars: Record<string, string[]>,
  limit: number,
): GeneratedQuestion[] {
  const out: GeneratedQuestion[] = [];
  const seen = new Set<string>();
  for (const t of templates) {
    const names = [...new Set([...t.template.matchAll(PLACEHOLDER)].map((m) => m[1] ?? ""))];
    if (names.some((n) => (vars[n] ?? []).length === 0)) continue;
    let combos: Record<string, string>[] = [{}];
    for (const n of names) {
      const values = vars[n] ?? [];
      combos = combos.flatMap((c) => values.map((v) => ({ ...c, [n]: v })));
    }
    for (const c of combos) {
      const text = t.template
        .replace(PLACEHOLDER, (_, n: string) => c[n] ?? "")
        .replace(/\s+/g, " ")
        .trim();
      const key = text.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ text, intent: t.intent });
      if (out.length >= limit) return out;
    }
  }
  return out;
}

/** Stable key for a question across workspaces, used by the shared answer cache. */
export function normalizeQuestion(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
