import { NextFunction, Request, Response } from "express";

export const loggerMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  req.requestStartMs = Date.now();

  res.on("finish", () => {
    const durationMs = req.requestStartMs
      ? Date.now() - req.requestStartMs
      : undefined;

    const logEntry = {
      requestId: req.requestId,
      clientIp: req.ip,
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs,
      rateLimited: Boolean(req.rateLimited)
    };

    console.log(JSON.stringify(logEntry));
  });

  next();
};
