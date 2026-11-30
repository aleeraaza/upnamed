import type { EngineId } from "@upnamed/core";

/** Base class so callers can branch on engine failures without string matching. */
export class EngineError extends Error {
  constructor(
    readonly engine: EngineId,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = new.target.name;
  }
}

/** 429 or quota exhausted. The job queue retries these with backoff. */
export class RateLimitedError extends EngineError {}

/** Provider returned 5xx, a malformed payload, or refused. Retry a few times, then give up. */
export class ProviderError extends EngineError {}

/** The request took longer than the engine's timeout. */
export class EngineTimeoutError extends EngineError {}

/** Missing API key or model in env. Never retry. */
export class EngineConfigError extends EngineError {}

function statusOf(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "status" in error) {
    const s = (error as { status: unknown }).status;
    return typeof s === "number" ? s : undefined;
  }
  return undefined;
}

/** Map any SDK/fetch error to our typed errors. */
export function toEngineError(engine: EngineId, error: unknown): EngineError {
  if (error instanceof EngineError) return error;
  if (error instanceof Error && error.name === "AbortError") {
    return new EngineTimeoutError(engine, "Request aborted or timed out", { cause: error });
  }
  const status = statusOf(error);
  const msg = error instanceof Error ? error.message : String(error);
  if (status === 429) return new RateLimitedError(engine, msg, { cause: error });
  if (status === 401 || status === 403) return new EngineConfigError(engine, msg, { cause: error });
  return new ProviderError(engine, msg, { cause: error });
}
