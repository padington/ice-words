#!/usr/bin/env bash
# The Node suite has no dependency on tests/browser/node_modules. Stage the
# site only after both jobs finish; a bare 'wait' would discard their errors.
set -euo pipefail

(
  node --test tests/*.cjs
  echo "Node tests: ${SECONDS}s"
) &
suite=$!

(
  npm ci --prefix tests/browser --ignore-scripts --no-audit --no-fund
  echo "Browser packages ready: ${SECONDS}s"
  tests/browser/node_modules/.bin/playwright install --only-shell chromium
  echo "Chromium ready (including packages): ${SECONDS}s"
) &
browser=$!

status=0
wait "$suite" || status=$?
wait "$browser" || status=$?
exit "$status"
