#!/usr/bin/env bash
# SPDX-FileCopyrightText: Cadasto B.V.
# SPDX-License-Identifier: BUSL-1.1
# Vendors the Lucide icon outlines FerroUI draws, verbatim, from the pinned
# Lucide release, with the release's licence, into
# crates/ferrohealth-ui/vendor/lucide/ (no specification governs this: our own
# design; .claude/rules/vendored-inputs.md).
#
# Each icon is the release's own `icons/<name>.svg`, unchanged. The glyph
# table of crates/ferrohealth-ui/src/icon.rs carries each outline's inner markup, and
# its test holds every entry to the vendored file, so a glyph never drifts
# from its source. Add a name to ICONS and to the glyph table together.
#
# Usage:
#   scripts/vendor/lucide.sh          fetch every icon and the licence
#   scripts/vendor/lucide.sh --check  fail unless every icon of ICONS is
#                                     vendored and no other file is
set -Eeuo pipefail

version="1.51.0"
base="https://raw.githubusercontent.com/lucide-icons/lucide/${version}"
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
dir="$root/crates/ferrohealth-ui/vendor/lucide"

ICONS=(
  activity alarm-clock arrow-down arrow-left arrow-left-right arrow-right arrow-up arrow-up-down ban
  bell book-a book-open book-x building-complex calendar chart-line check chevron-down chevron-left
  chevron-right chevron-up chevrons-left chevrons-right circle circle-alert circle-check circle-user
  circle-x clipboard-copy clock code cog compass contrast copy corner-down-right database delete
  download ellipsis equal-not external-link eye eye-off file-clock file-code file-plus file-text
  files flag flame flask-conical folder folder-open folder-plus folder-search folder-x funnel gauge
  git-branch git-commit-horizontal git-compare hand heart-pulse hourglass inbox info key-round
  keyboard layers layout-dashboard link list-checks list-filter list-tree lock log-in log-out mail
  menu message-square milestone minus monitor moon network panel-left-close panel-left-open
  panel-right pause pencil play plug plus radio-tower refresh-cw rotate-ccw rotate-ccw-clock route
  save scroll-text search search-code search-x send server server-crash settings shield shield-check
  shield-off sliders-horizontal square-check square-plus square-terminal sun table-2 tags timer-off
  trash triangle-alert undo upload user user-plus user-round-search users workflow x zap
)

die() {
  echo "lucide: $*" >&2
  exit 1
}

check() {
  local name missing=0
  for name in "${ICONS[@]}"; do
    if [[ ! -s "$dir/icons/$name.svg" ]]; then
      echo "lucide: $name.svg is not vendored" >&2
      missing=1
    fi
  done
  # The list is read from a here-string: grep -q closing a pipe early would
  # end printf with SIGPIPE, which pipefail reads as an unlisted icon.
  local file listed
  listed="$(printf '%s\n' "${ICONS[@]}")"
  for file in "$dir"/icons/*.svg; do
    name="$(basename "$file" .svg)"
    if ! grep -qx -- "$name" <<<"$listed"; then
      echo "lucide: $name.svg is vendored but not listed" >&2
      missing=1
    fi
  done
  [[ -s "$dir/LICENSE" ]] || {
    echo "lucide: the licence is not vendored" >&2
    missing=1
  }
  [[ "$missing" -eq 0 ]] || exit 1
  echo "lucide: ${#ICONS[@]} icons of Lucide ${version} are vendored"
}

case "${1:-}" in
  --check)
    check
    exit 0
    ;;
  "") ;;
  *)
    echo "usage: scripts/vendor/lucide.sh [--check]" >&2
    exit 2
    ;;
esac

command -v curl > /dev/null || die "curl is not installed"
mkdir -p "$dir/icons"
curl --proto =https --fail --silent --show-error --location --retry 3 \
  --output "$dir/LICENSE" "$base/LICENSE"
for name in "${ICONS[@]}"; do
  curl --proto =https --fail --silent --show-error --location --retry 3 \
    --output "$dir/icons/$name.svg" "$base/icons/$name.svg"
done
check
