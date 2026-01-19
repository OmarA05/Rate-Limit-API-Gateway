# Rate-Limited API Gateway (TypeScript)

A lightweight API gateway that reverse-proxies traffic to a backend service while enforcing per-client rate limits and exposing Prometheus metrics. It is intentionally small but production-minded: observability-first, failure-aware, and easy to run locally with Docker.

## Architecture

```
Client ───▶ API Gateway ───▶ Backend Service
             │
             ├── /metrics (Prometheus)
             └── /health
```

## Token Bucket Rate Limiting

Each client IP has a bucket of tokens. A request consumes 1 token. Tokens refill at a constant rate over time.

- `RATE_CAPACITY`: maximum tokens in the bucket
- `RATE_REFILL_PER_SEC`: tokens added per second

If there are fewer than 1 token available, the gateway returns `429 Too Many Requests` with `Retry-After`.

## Environment Variables

- `BACKEND_URL` (default `http://localhost:4001`): backend service URL
- `GATEWAY_PORT` (default `3000`): gateway listen port
- `BACKEND_TIMEOUT_MS` (default `5000`): upstream timeout
- `RATE_CAPACITY` (default `20`): token bucket capacity
- `RATE_REFILL_PER_SEC` (default `5`): token refill rate
- `BACKEND_PORT` (backend demo default `4001`)

## Demo (One Command)

Start the stack:

```bash
docker compose up --build
```

Or run the full demo script:

```bash
./scripts/demo.sh
```te

What you should observe:
- `/api/ping` is proxied to the backend
- A burst of requests shows 200s followed by 429s
- `/metrics` includes `http_requests_total` and `rate_limited_requests_total`
- Stopping the backend makes `/api/ping` return 502

Stop the stack:

```bash
docker compose down
```

## Demo (Rate Limiting Focus)

This demo intentionally generates a heavier burst so rate limiting definitely triggers.

```bash
./scripts/demo-rate-limit.sh
```

## Example Requests

```bash
# Health
curl http://localhost:3000/health

# Proxy to backend
curl http://localhost:3000/api/ping

# Burst to trigger rate limiting
for i in {1..30}; do curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/ping; done
```

## Metrics

Prometheus metrics are exposed at `/metrics`.

Sample output (truncated):

```
http_requests_total{method="GET",route="/api",status="200"} 12
http_requests_total{method="GET",route="/api",status="429"} 3
rate_limited_requests_total 3
http_request_duration_seconds_bucket{method="GET",route="/api",le="0.1"} 5
```

## Project Structure

```
src/
  index.ts            # App bootstrap
  rateLimiter.ts      # Token bucket middleware
  proxy.ts            # Reverse proxy setup
  metrics.ts          # Prometheus metrics
  requestId.ts        # Request ID middleware
  logger.ts           # Structured logging
backend-demo/
  index.ts            # Minimal backend service
scripts/
  demo.sh             # One-command demo
prometheus/
  prometheus.yml      # Optional Prometheus config
Dockerfile
docker-compose.yml
README.md
```
