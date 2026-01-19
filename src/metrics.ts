import { NextFunction, Request, Response } from "express";
import client from "prom-client";

const registry = new client.Registry();
client.collectDefaultMetrics({ register: registry });

export const httpRequestsTotal = new client.Counter({
  name: "http_requests_total",
  help: "Total HTTP requests",
  labelNames: ["method", "route", "status"],
  registers: [registry]
});

export const httpRequestDurationSeconds = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route"],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
  registers: [registry]
});

export const rateLimitedCounter = new client.Counter({
  name: "rate_limited_requests_total",
  help: "Total requests rejected by rate limiting",
  registers: [registry]
});

const getRouteLabel = (req: Request) => {
  if (req.route?.path) {
    return String(req.route.path);
  }
  if (req.baseUrl) {
    return req.baseUrl;
  }
  return req.path || "unknown";
};

export const metricsMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const route = getRouteLabel(req);
  const endTimer = httpRequestDurationSeconds.startTimer({
    method: req.method,
    route
  });

  res.on("finish", () => {
    httpRequestsTotal.inc({
      method: req.method,
      route,
      status: String(res.statusCode)
    });
    endTimer();
  });

  next();
};

export const metricsEndpoint = async (_req: Request, res: Response) => {
  res.setHeader("Content-Type", registry.contentType);
  res.end(await registry.metrics());
};
