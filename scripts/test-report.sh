#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/docs/test-report"
mkdir -p "$OUT"

cd "$ROOT/backend"
npx jest --coverage --verbose \
  --coverageReporters=text --coverageReporters=html \
  --coverageDirectory="$OUT/backend-coverage" 2>&1 | tee "$OUT/backend-test-output.txt"

cd "$ROOT/frontend"
npx vitest run --coverage --reporter=verbose \
  --coverage.reporter=text --coverage.reporter=html \
  --coverage.reportsDirectory="$OUT/frontend-coverage" 2>&1 | tee "$OUT/frontend-test-output.txt"
