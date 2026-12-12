#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../backend"
OUT=../docs/test-report
mkdir -p "$OUT"
npx jest --coverage --verbose \
  --coverageReporters=text --coverageReporters=html \
  --coverageDirectory="$OUT/backend-coverage" 2>&1 | tee "$OUT/backend-test-output.txt"
