#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$ROOT/docs/test-report"
cd "$ROOT/e2e"
npx playwright test 2>&1 | tee "$ROOT/docs/test-report/e2e-output.txt"
