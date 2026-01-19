import { NextFunction, Request, Response } from "express";
import { rateLimitedCounter } from "./metrics";

type Bucket = {
  tokens: number;
  lastRefillMs: number;
};

const buckets = new Map<string, Bucket>();

const getEnvNumber = (key: string, fallback: number) => {
  const raw = process.env[key];
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const createRateLimiter = () => {
  const capacity = getEnvNumber("RATE_CAPACITY", 20);
  const refillPerSec = getEnvNumber("RATE_REFILL_PER_SEC", 5);

  return (req: Request, res: Response, next: NextFunction) => {
    const clientKey = req.ip || "unknown";
    const nowMs = Date.now();
    const bucket = buckets.get(clientKey) ?? {
      tokens: capacity,
      lastRefillMs: nowMs
    };

    const elapsedSec = Math.max(0, (nowMs - bucket.lastRefillMs) / 1000);
    const refill = elapsedSec * refillPerSec;
    bucket.tokens = Math.min(capacity, bucket.tokens + refill);
    bucket.lastRefillMs = nowMs;

    if (bucket.tokens < 1) {
      const secondsUntilNext = Math.ceil((1 - bucket.tokens) / refillPerSec);
      res.setHeader("Retry-After", String(secondsUntilNext));
      res.status(429).json({ error: "Too Many Requests" });
      req.rateLimited = true;
      rateLimitedCounter.inc();
      return;
    }

    bucket.tokens -= 1;
    buckets.set(clientKey, bucket);
    next();
  };
};
