import "express";

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      requestStartMs?: number;
      rateLimited?: boolean;
    }
  }
}

export {};
