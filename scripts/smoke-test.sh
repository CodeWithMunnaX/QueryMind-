#!/usr/bin/env bash
# End-to-end smoke test against a running QueryMind (docker compose or Kubernetes).
# Usage: scripts/smoke-test.sh http://localhost:8080
# Needs no OpenAI key: it checks auth, the dashboard, a safe query and the SQL guard.
set -euo pipefail
BASE="${1:-http://localhost:3000}"
EMAIL="smoke-$(date +%s)@example.com"
PASS="smoke-pass-123"

fail() { echo "FAIL: $*" >&2; exit 1; }
json() { python3 -c "import sys,json; print(json.load(sys.stdin)$1)"; }

for i in $(seq 1 30); do
  curl -fsS "$BASE/api/health" >/dev/null 2>&1 && break
  sleep 2
done
health=$(curl -fsS "$BASE/api/health")
echo "health: $health"
[ "$(echo "$health" | json '["database"]')" = connected ] || fail "database not connected"

curl -fsS -X POST "$BASE/api/auth/register" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\",\"name\":\"Smoke\"}" >/dev/null || fail "register"
TOKEN=$(curl -fsS -X POST "$BASE/api/auth/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}" | json '["access_token"]')
[ -n "$TOKEN" ] || fail "login returned no token"
AUTH="Authorization: Bearer $TOKEN"

orders=$(curl -fsS "$BASE/api/dashboard" -H "$AUTH" | json '["metrics"]["total_orders"]')
[ "$orders" -gt 0 ] || fail "dashboard shows no orders"
echo "dashboard: $orders orders"

rows=$(curl -fsS -X POST "$BASE/api/query" -H "$AUTH" -H 'Content-Type: application/json' \
  -d '{"sql":"SELECT region, SUM(sales) AS revenue FROM sales GROUP BY region"}' | json '["rows"].__len__()')
[ "$rows" -gt 0 ] || fail "read-only query returned no rows"
echo "query: $rows regions"

code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/query" -H "$AUTH" \
  -H 'Content-Type: application/json' -d '{"sql":"DROP TABLE sales"}')
[ "$code" -ge 400 ] || fail "DROP TABLE was not rejected (HTTP $code)"
echo "guard: DROP TABLE rejected with HTTP $code"

code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/")
[ "$code" = 200 ] || fail "frontend returned HTTP $code"
echo "frontend: HTTP 200"
echo "ALL SMOKE TESTS PASSED"
