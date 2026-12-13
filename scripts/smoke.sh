#!/usr/bin/env bash
set -euo pipefail

BASE="${1:?usage: smoke.sh <base-url>}"
BASE="${BASE%/}"
: "${SMOKE_EMAIL:?set SMOKE_EMAIL}"
: "${SMOKE_PASSWORD:?set SMOKE_PASSWORD}"

fail() {
  echo "FAIL: $1"
  exit 1
}

http() {
  curl -s --max-time 120 "$@"
}

[ "$(http -o /dev/null -w '%{http_code}' "$BASE/api/health")" = 200 ] || fail "health check"
echo "ok  health check"

[ "$(http -o /dev/null -w '%{http_code}' "$BASE/api/events")" = 401 ] || fail "events must require a token"
echo "ok  events are protected"

payload="$(node -e 'console.log(JSON.stringify({ email: process.env.SMOKE_EMAIL, password: process.env.SMOKE_PASSWORD }))')"
token="$(http -X POST -H 'Content-Type: application/json' -d "$payload" "$BASE/api/auth/login" | node -pe "JSON.parse(require('fs').readFileSync(0, 'utf8')).token || ''")"
[ -n "$token" ] || fail "login"
echo "ok  login"

count="$(http -H "Authorization: Bearer $token" "$BASE/api/events" | node -pe "JSON.parse(require('fs').readFileSync(0, 'utf8')).length")"
[ "$count" -gt 0 ] || fail "no upcoming events returned"
echo "ok  $count upcoming events"
