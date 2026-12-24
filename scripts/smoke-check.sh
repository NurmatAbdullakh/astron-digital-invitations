#!/usr/bin/env bash
# Smoke check of a running Astron web server: key pages and one art file per template.
# Run from the repository root: scripts/smoke-check.sh <base-url>
# Used by CI (Docker image), by the deploy on the server, and against the public URL.
set -euo pipefail
BASE="${1:?usage: scripts/smoke-check.sh <base-url>}"
fail=0

check() {
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$BASE$1" || true)
  if [[ "$code" == "200" ]]; then
    echo "ok   $1"
  else
    echo "FAIL $code $1" >&2
    fail=1
  fi
}

for page in /uz/templates /ru/templates /en/templates /ru/templates/botanical; do
  check "$page"
done

shopt -s nullglob
dirs=(public/templates/*/)
if (( ${#dirs[@]} == 0 )); then
  echo "FAIL no public/templates/* directories found (run from the repo root)" >&2
  exit 1
fi
for dir in "${dirs[@]}"; do
  id=$(basename "$dir")
  file=$(cd "$dir" && ls | head -1)
  [[ -n "$file" ]] && check "/templates/$id/$file"
done

exit "$fail"
