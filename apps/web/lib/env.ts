import { z } from "zod";

/** Server-side env, validated once. Import only from server code (route handlers, server components, lib/). */
const EnvSchema = z.object({
  APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().optional(),
  ENGINES_MODE: z.enum(["fake", "live"]).default("fake"),
  /** Engines the free audit asks. Cheap ones by default. */
  AUDIT_ENGINES: z.string().default("chatgpt,perplexity"),
  /** Hard spend cap per free audit, USD. */
  AUDIT_BUDGET_USD: z.coerce.number().positive().max(2).default(0.1),
  AUDITS_PER_IP_PER_DAY: z.coerce.number().int().positive().default(3),
  /** Salt for hashing visitor IPs. Set a long random value in production. */
  AUDIT_IP_SALT: z.string().default("dev-only-salt"),
  TURNSTILE_SECRET_KEY: z.string().optional(),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  PARSER_MODEL: z.string().optional(),
  PARSER_PRICE_IN: z.coerce.number().default(4),
  PARSER_PRICE_OUT: z.coerce.number().default(20),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | undefined;

export function env(): Env {
  cached ??= EnvSchema.parse(process.env);
  return cached;
}
