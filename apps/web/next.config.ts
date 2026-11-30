import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// Secrets live in the repo-root .env (shared with the CLI and jobs).
if (existsSync("../../.env")) process.loadEnvFile("../../.env");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Workspace packages ship TypeScript source.
  transpilePackages: [
    "@upnamed/core",
    "@upnamed/db",
    "@upnamed/engines",
    "@upnamed/jobs",
    "@upnamed/parser",
    "@upnamed/verticals",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
