#!/usr/bin/env bash
# SPDX-FileCopyrightText: Cadasto B.V.
# SPDX-License-Identifier: BUSL-1.1
# scripts/vendor/shadcn-css.sh: copies shadcn's Tailwind stylesheet
# (dist/tailwind.css and its LICENSE.md) from the shadcn release that
# package-lock.json pins, verbatim, into src/styles/vendor/shadcn/ with its
# PROVENANCE.md. Run it after `npm ci --ignore-scripts`.
#
#   scripts/vendor/shadcn-css.sh           copy and write the provenance
#   scripts/vendor/shadcn-css.sh --check   fail when the copy or its recorded
#                                          version differs from the pinned one
#
# No specification governs the vendoring: our own design. Needs jq.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$root"
source_dir=node_modules/shadcn
target=src/styles/vendor/shadcn
version="$(jq -r '.packages["node_modules/shadcn"].version' package-lock.json)"
installed="$(jq -r .version "$source_dir/package.json")"
if [[ "$version" != "$installed" ]]; then
  echo "shadcn-css: package-lock.json pins shadcn $version, node_modules holds $installed; run npm ci --ignore-scripts" >&2
  exit 1
fi
sum="$(shasum -a 256 "$source_dir/dist/tailwind.css" | cut -d' ' -f1)"

if [[ "${1:-}" == --check ]]; then
  failed=0
  cmp -s "$source_dir/dist/tailwind.css" "$target/tailwind.css" ||
    { echo "shadcn-css: $target/tailwind.css is not shadcn $version's dist/tailwind.css" >&2; failed=1; }
  cmp -s "$source_dir/LICENSE.md" "$target/LICENSE.md" ||
    { echo "shadcn-css: $target/LICENSE.md is not shadcn $version's LICENSE.md" >&2; failed=1; }
  grep -Fq "shadcn $version" "$target/PROVENANCE.md" ||
    { echo "shadcn-css: $target/PROVENANCE.md does not record shadcn $version" >&2; failed=1; }
  [[ "$failed" -eq 0 ]] && echo "shadcn-css: the copy is shadcn $version's, verbatim"
  exit "$failed"
fi

mkdir -p "$target"
cp "$source_dir/dist/tailwind.css" "$target/tailwind.css"
cp "$source_dir/LICENSE.md" "$target/LICENSE.md"
cat >"$target/PROVENANCE.md" <<PROVENANCE
<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# shadcn's Tailwind stylesheet

- **Source:** \`dist/tailwind.css\` of the npm package shadcn $version, the
  version \`package-lock.json\` pins, copied verbatim with its \`LICENSE.md\`.
- **sha256:** \`$sum\`
- **Licence:** MIT, in \`LICENSE.md\` beside it.
- **Refresh:** move the \`shadcn\` pin in \`package.json\`, run
  \`npm ci --ignore-scripts\`, then \`scripts/vendor/shadcn-css.sh\`.
PROVENANCE
echo "shadcn-css: copied shadcn $version's stylesheet into $target"
