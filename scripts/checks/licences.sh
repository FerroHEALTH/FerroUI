#!/usr/bin/env bash
# SPDX-FileCopyrightText: Cadasto B.V.
# SPDX-License-Identifier: BUSL-1.1
# Licence guard: every package package-lock.json resolves carries a licence
# the policy admits (.claude/rules/npm-publishing.md, Licences).
#
# A licence expression is admitted when it is in `allowed`, or when the
# package and its exact expression are a row of `exceptions`, each with the
# reason the policy records. A package that states no licence fails.
#
#   scripts/checks/licences.sh [package-lock.json]
#   scripts/checks/licences.sh --self-test
set -euo pipefail

# shellcheck source=scripts/lib/guard-args.sh
. "$(dirname "$0")/../lib/guard-args.sh"
guard_known_flags "[--self-test | <package-lock.json>]" "--self-test" "$@"

allowed='[
  "MIT", "ISC", "0BSD", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0",
  "BlueOak-1.0.0", "MPL-2.0", "CC-BY-4.0", "(MIT OR CC0-1.0)",
  "MIT AND ISC AND BSD-3-Clause"
]'

# elkjs: the layout engine of the flow layer. FerroUI takes it under EPL-2.0,
# unmodified, as a separate module the package imports (FerroHEALTH/FerroUI#778).
# Bricolage Grotesque: the typeface of the public sites, which site/ ships
# unmodified with its licence text (FerroHEALTH/FerroUI#1096).
exceptions='{
  "elkjs": "EPL-2.0 OR GPL-3.0-or-later",
  "@fontsource-variable/bricolage-grotesque": "OFL-1.1"
}'

check() {
  local lockfile="$1"
  jq -r --argjson allowed "$allowed" --argjson exceptions "$exceptions" '
    .packages | to_entries[]
    | select(.key != "")
    | (.key | sub("^.*node_modules/"; "")) as $name
    | (.value.license // "") as $licence
    | select(
        ($licence == "")
        or ((($allowed | index($licence)) == null) and ($exceptions[$name] != $licence))
      )
    | "\(.key): \(if $licence == "" then "states no licence" else "licence \($licence) is not admitted" end)"
  ' "$lockfile"
}

run() {
  local lockfile="$1" findings
  findings="$(check "$lockfile")"
  if [[ -n "$findings" ]]; then
    printf 'licences: %s\n' "$findings" >&2
    echo "licences: admit a licence in .claude/rules/npm-publishing.md and here, or drop the package" >&2
    return 1
  fi
  echo "licences: every package of $lockfile carries an admitted licence"
}

self_test() {
  local dir
  dir="$(mktemp -d)"
  trap 'rm -rf "$dir"' RETURN
  printf '%s' '{"packages":{"":{},"node_modules/a":{"license":"MIT"},"node_modules/elkjs":{"license":"EPL-2.0 OR GPL-3.0-or-later"}}}' >"$dir/good.json"
  printf '%s' '{"packages":{"":{},"node_modules/a":{"license":"GPL-3.0-only"}}}' >"$dir/gpl.json"
  printf '%s' '{"packages":{"":{},"node_modules/a":{}}}' >"$dir/none.json"
  printf '%s' '{"packages":{"":{},"node_modules/b":{"license":"EPL-2.0 OR GPL-3.0-or-later"}}}' >"$dir/other.json"
  run "$dir/good.json" >/dev/null || { echo "self-test: an admitted tree failed" >&2; return 1; }
  local bad
  for bad in gpl none other; do
    if run "$dir/$bad.json" >/dev/null 2>&1; then
      echo "self-test: $bad.json passed" >&2
      return 1
    fi
  done
  echo "licences: self-test passed"
}

if [[ "${1:-}" == "--self-test" ]]; then
  self_test
else
  run "${1:-package-lock.json}"
fi
