#!/usr/bin/env bash
# Embedded review gate (spec §9.1.7). Fails when the diff from BASE_SHA to HEAD adds a line
# with `embedded: true` under src/lexicon/, unless APPROVED is `true` (the pull request has
# the label lexicon:embedded-approved). Run locally: BASE_SHA=main bash <this file>
set -euo pipefail

base="${BASE_SHA:?BASE_SHA must name the base commit}"

# Each added line with `embedded: true`, as file:line: text.
added="$(git diff --unified=0 "$base" HEAD -- src/lexicon/ | awk '
  /^\+\+\+ / { file = substr($0, 7); next }
  /^@@/ { split($3, hunk, ","); line = substr(hunk[1], 2); next }
  /^\+/ {
    if ($0 ~ /embedded["\047]?[[:space:]]*:[[:space:]]*true/) print file ":" line ": " substr($0, 2)
    line++
  }
')"

if [ -z "$added" ]; then
  echo "No new Embedded Entries under src/lexicon/."
  exit 0
fi

echo "This change adds Embedded Entries:"
echo "$added"
if [ "${APPROVED:-false}" = "true" ]; then
  echo "Approved: the pull request has the label lexicon:embedded-approved."
  exit 0
fi
echo "::error::New Embedded Entries need the label lexicon:embedded-approved from a reviewer (ADR-0001)."
exit 1
