#!/usr/bin/env bash
# SPDX-FileCopyrightText: Cadasto B.V.
# SPDX-License-Identifier: BUSL-1.1
#
# What the npm registry serves for one version (no specification governs
# this: our own design). The release workflow's npm leg asks it before it
# publishes, so a re-run never publishes a version twice, and polls it after,
# because npm takes a few minutes to serve a new version.
#
#   npm-served.sh <name>@<version>
#       Prints the served dist.integrity and exits 0. Prints nothing and
#       exits 0 when the registry answers E404 (the version is not served).
#       Exits 1 on any other npm failure, with npm's message on stderr.
#   npm-served.sh --self-test
#       Proves the three outcomes against a stub npm.
#
# Exit 2 on a usage error. Requires npm.
set -euo pipefail

usage() {
  echo "usage: npm-served.sh <name>@<version> | --self-test" >&2
  exit 2
}

served() {
  local spec=$1 out err status=0
  err=$(mktemp)
  out=$(npm view "$spec" dist.integrity 2>"$err") || status=$?
  if [[ $status -eq 0 ]]; then
    rm -f "$err"
    printf '%s\n' "$out"
    return 0
  fi
  if grep -q 'E404' "$err"; then
    rm -f "$err"
    return 0
  fi
  cat "$err" >&2
  rm -f "$err"
  echo "::error::npm-served: npm view $spec failed" >&2
  return 1
}

self_test() {
  local dir fail=0 got
  dir=$(mktemp -d)
  trap 'rm -rf "$dir"' RETURN
  cat >"$dir/npm" <<'STUB'
#!/usr/bin/env bash
case "${STUB_MODE:?}" in
  served) echo "sha512-abc==" ;;
  absent) echo "npm error code E404" >&2; exit 1 ;;
  broken) echo "npm error code ECONNRESET" >&2; exit 1 ;;
esac
STUB
  chmod +x "$dir/npm"

  got=$(STUB_MODE=served PATH="$dir:$PATH" served "@x/y@1.0.0")
  [[ $got == "sha512-abc==" ]] || { echo "FAIL: a served version prints its integrity, got '$got'" >&2; fail=1; }

  got=$(STUB_MODE=absent PATH="$dir:$PATH" served "@x/y@1.0.0")
  [[ -z $got ]] || { echo "FAIL: an E404 prints nothing, got '$got'" >&2; fail=1; }

  if STUB_MODE=broken PATH="$dir:$PATH" served "@x/y@1.0.0" >/dev/null 2>&1; then
    echo "FAIL: another npm failure exits non-zero" >&2
    fail=1
  fi

  [[ $fail -eq 0 ]] && echo "npm-served.sh: self-test passed"
  return "$fail"
}

[[ $# -eq 1 ]] || usage
case "$1" in
  --self-test) self_test ;;
  -*) usage ;;
  *@*) served "$1" ;;
  *) usage ;;
esac
