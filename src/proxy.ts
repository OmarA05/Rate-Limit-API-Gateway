import { Request } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";

const backendUrl = process.env.BACKEND_URL || "http://localhost:4001";
const backendTimeoutMs = Number(process.env.BACKEND_TIMEOUT_MS || 5000);

export const apiProxy = createProxyMiddleware({
  target: backendUrl,
  changeOrigin: true,
  proxyTimeout: backendTimeoutMs,
  timeout: backendTimeoutMs,
  pathRewrite: {
    "^/api": ""
  },
  onProxyReq: (proxyReq, req) => {
    const request = req as Request;
    if (request.requestId) {
      proxyReq.setHeader("x-request-id", request.requestId);
    }
    proxyReq.setHeader("x-gateway", "rate-limited-gateway");
  },
  onError: (_err, _req, res) => {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "application/json" });
    }
    res.end(JSON.stringify({ error: "Bad Gateway" }));
  }
});
