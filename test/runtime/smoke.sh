#!/usr/bin/env bash
# Runtime smoke test (spec §9.1.4) against the packed tarball, as a user would install it.
# Usage: test/runtime/smoke.sh <node|bun|deno|workerd>   (run `npm run build` first)
set -euo pipefail

runtime="${1:?usage: smoke.sh <node|bun|deno|workerd>}"
root="$(cd "$(dirname "$0")/../.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

[ -f "$root/dist/index.js" ] || { echo "smoke.sh: no dist/; run npm run build first" >&2; exit 1; }
(cd "$root" && npm pack --silent --pack-destination "$work" >/dev/null)
cp "$root"/test/runtime/{smoke.js,cli.js,dual.cjs,worker.js,workerd.mjs} "$work"/
cd "$work"
printf '{ "name": "smoke", "private": true, "type": "module" }\n' > package.json
packages=(./thamen-bhai-*.tgz)
if [ "$runtime" = workerd ]; then
  packages+=(miniflare@4 rolldown@~1.3.4)
fi
npm install --silent --no-audit --no-fund "${packages[@]}"

case "$runtime" in
  node) node cli.js && node dual.cjs ;;
  bun) bun cli.js ;;
  deno) deno run cli.js ;;
  workerd) node workerd.mjs ;;
  *) echo "smoke.sh: unknown runtime $runtime" >&2; exit 2 ;;
esac
