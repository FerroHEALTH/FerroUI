#!/usr/bin/env bash
# SPDX-FileCopyrightText: Cadasto B.V.
# SPDX-License-Identifier: BUSL-1.1
# scripts/vendor/laravel-skills.sh: copies the eight Agent Skills a new
# Laravel for Rust application ships (`.agents/skills/` of the starter kit
# `laravel/rust`) and its `LICENSE.md`, verbatim, into
# agent-kit/.agents/skills/ with a PROVENANCE.md. The pin is the row
# "Laravel for Rust" of docs/VERSIONS.md: the framework version and the
# commit its starter-kit tag names.
#
#   scripts/vendor/laravel-skills.sh           fetch, copy, write the provenance
#   scripts/vendor/laravel-skills.sh --check   fail when the copy differs from
#                                              the pinned commit's files, or the
#                                              provenance records another pin
#
# No specification governs the vendoring: our own design. Needs curl and tar.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$root"
target=agent-kit/.agents/skills

row="$(grep -E '^\| Laravel for Rust \|' docs/VERSIONS.md || true)"
bt='`'
version="$(sed -nE "s/.*${bt}laravel-rust${bt} ${bt}([0-9]+\.[0-9]+\.[0-9]+)${bt}.*/\1/p" <<<"$row")"
commit="$(grep -oE '[0-9a-f]{40}' <<<"$row" | head -n 1 || true)"
if [[ -z "$version" || -z "$commit" ]]; then
  echo "laravel-skills: docs/VERSIONS.md has no 'Laravel for Rust' row naming \`laravel-rust\` \`X.Y.Z\` and a 40-hex commit" >&2
  exit 1
fi

work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
curl -fsSL --proto =https --tlsv1.2 --retry 3 "https://codeload.github.com/laravel/rust/tar.gz/$commit" | tar -xz -C "$work"
upstream="$work/rust-$commit"
if [[ ! -d "$upstream/.agents/skills" || ! -f "$upstream/LICENSE.md" ]]; then
  echo "laravel-skills: laravel/rust at $commit carries no .agents/skills/ or LICENSE.md" >&2
  exit 1
fi

# Prints the sorted list of the tree's files with the sha256 of each.
digests() {
  local tree="$1"
  (cd "$tree" && find . -type f ! -name PROVENANCE.md -print0 | LC_ALL=C sort -z | xargs -0 shasum -a 256)
}

stage="$work/stage"
mkdir -p "$stage"
cp -R "$upstream/.agents/skills/." "$stage/"
cp "$upstream/LICENSE.md" "$stage/LICENSE.md"

if [[ "${1:-}" == --check ]]; then
  failed=0
  if [[ "$(digests "$stage")" != "$(digests "$target")" ]]; then
    echo "laravel-skills: $target is not laravel/rust $commit's .agents/skills/ and LICENSE.md, verbatim:" >&2
    diff <(digests "$stage") <(digests "$target") >&2 || true
    failed=1
  fi
  grep -Fq "laravel-rust $version" "$target/PROVENANCE.md" ||
    { echo "laravel-skills: $target/PROVENANCE.md does not record laravel-rust $version" >&2; failed=1; }
  grep -Fq "$commit" "$target/PROVENANCE.md" ||
    { echo "laravel-skills: $target/PROVENANCE.md does not record commit $commit" >&2; failed=1; }
  if [[ "$failed" -ne 0 ]]; then
    echo "laravel-skills: run scripts/vendor/laravel-skills.sh and read the diff of every skill" >&2
    exit 1
  fi
  echo "laravel-skills: the skills are laravel-rust $version's (laravel/rust $commit), verbatim"
  exit 0
fi

if [[ -d "$target" ]]; then
  find "$target" -mindepth 1 -maxdepth 1 ! -name PROVENANCE.md -exec rm -r -- {} +
fi
mkdir -p "$target"
cp -R "$stage/." "$target/"
cat >"$target/PROVENANCE.md" <<PROVENANCE
<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Laravel for Rust's Agent Skills

- **Source:** \`.agents/skills/\` and \`LICENSE.md\` of the starter kit
  <https://github.com/laravel/rust> at tag \`v$version\`, commit
  \`$commit\`, the skills a new application of laravel-rust $version
  ships. Copied verbatim by \`scripts/vendor/laravel-skills.sh\`.
- **Licence:** MIT, Copyright (c) Laravel Holdings Inc., in \`LICENSE.md\`
  beside the skills.
- **Pin:** the row "Laravel for Rust" of FerroUI's \`docs/VERSIONS.md\`.
  The \`guards\` job runs \`scripts/vendor/laravel-skills.sh --check\`,
  which fails when a file differs from the pinned commit's or this file
  records another pin.
- **Refresh:** move the row to the new release and its tag's commit, run
  \`scripts/vendor/laravel-skills.sh\`, read the diff of every skill, and
  release FerroUI so each console copies the new skills with its
  \`laravel-rust\` bump.
- **Never edited.** A disagreement with the bundled framework docs is an
  \`upstream-report\` issue; family guidance goes in \`agent-kit/skills/\`.
PROVENANCE
echo "laravel-skills: copied laravel-rust $version's skills (laravel/rust $commit) into $target"
