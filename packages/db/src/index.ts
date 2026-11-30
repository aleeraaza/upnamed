import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema.js";

export * from "./money.js";
export { schema };

/** One client per process. `DATABASE_URL` must be Neon's pooled connection string. */
export function createDb(databaseUrl: string) {
  return drizzle({ client: neon(databaseUrl), schema, casing: "snake_case" });
}

export type Db = ReturnType<typeof createDb>;
