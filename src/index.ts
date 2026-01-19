import express from "express";
import { requestIdMiddleware } from "./requestId";
import { loggerMiddleware } from "./logger";
import { metricsEndpoint, metricsMiddleware } from "./metrics";
import { createRateLimiter } from "./rateLimiter";
import { apiProxy } from "./proxy";

const app = express();
app.set("trust proxy", true);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(requestIdMiddleware);
app.use((_req, res, next) => {
  res.setHeader("x-gateway", "rate-limited-gateway");
  next();
});
app.use(loggerMiddleware);
app.use(metricsMiddleware);

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/metrics", metricsEndpoint);

const rateLimiter = createRateLimiter();
app.use("/api", rateLimiter, apiProxy);

const port = Number(process.env.GATEWAY_PORT || 3000);
const server = app.listen(port, () => {
  console.log(`gateway listening on ${port}`);
});

const shutdown = () => {
  console.log("shutdown signal received");
  server.close(() => {
    process.exit(0);
  });

  setTimeout(() => {
    process.exit(1);
  }, 10000).unref();
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
