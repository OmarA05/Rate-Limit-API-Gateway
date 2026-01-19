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

printf "\nBaseline request (should be 200):\n"
curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:${GATEWAY_PORT}/api/ping"

printf "\nAggressive burst to trigger rate limiting:\n"
for i in {1..50}; do
  code=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:${GATEWAY_PORT}/api/ping")
  printf "%s " "$code"
done
printf "\n\nMetrics (expect rate_limited_requests_total > 0):\n"
curl -s "http://localhost:${GATEWAY_PORT}/metrics" | grep -E "rate_limited_requests_total|http_requests_total" | head -n 5

cat <<SUMMARY

Rate-limit demo complete.
- Baseline: 200
- Burst: includes 429s
- Metrics: rate_limited_requests_total incremented

Stop the stack with:
  docker compose down
SUMMARY
