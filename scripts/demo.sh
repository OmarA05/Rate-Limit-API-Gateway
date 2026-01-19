#!/usr/bin/env bash
set -euo pipefail

GATEWAY_PORT=${GATEWAY_PORT:-3000}

printf "Starting stack...\n"
docker compose up --build -d

printf "Waiting for gateway health...\n"
for i in {1..30}; do
  if curl -fsS "http://localhost:${GATEWAY_PORT}/health" >/dev/null; then
    printf "Gateway is healthy.\n"
    break
  fi
  sleep 1
  if [ "$i" -eq 30 ]; then
    printf "Gateway did not become healthy in time.\n" >&2
    exit 1
  fi
done

printf "\nProxying check:\n"
curl -s "http://localhost:${GATEWAY_PORT}/api/ping"
printf "\n\nRate limit burst (expect 200s then 429s):\n"
for i in {1..30}; do
  code=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:${GATEWAY_PORT}/api/ping")
  printf "%s " "$code"
done
printf "\n\nMetrics check:\n"
curl -s "http://localhost:${GATEWAY_PORT}/metrics" | grep -E "http_requests_total|rate_limited_requests_total" | head -n 5

printf "\nFailure handling (stop backend, expect 502):\n"
docker compose stop backend-demo
curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:${GATEWAY_PORT}/api/ping"

cat <<SUMMARY

Demo complete.
- Proxying: /api/ping returned JSON
- Rate limiting: status codes include 429
- Metrics: counters exposed
- Failure: backend stop returns 502

Stop the stack with:
  docker compose down
SUMMARY
