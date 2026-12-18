#!/usr/bin/env bash
# SPDX-FileCopyrightText: Cadasto B.V.
# SPDX-License-Identifier: BUSL-1.1
# .claude/hooks/format_lint.sh
#
# Claude Code PostToolUse hook (matcher: Write|Edit). An edited .ts, .tsx or
# .mjs file is formatted with oxfmt (never blocks) and linted with oxlint,
# whose findings block (exit 2) so they come back as a correction. An edited
# .sh file meets shellcheck. A tool that is not installed is skipped: the
# hook never installs anything.

set -uo pipefail

payload="$(cat)" || true
file_path="$(printf '%s' "$payload" | jq -r '.tool_input.file_path // empty' 2>/dev/null)" || true
[[ -n "${file_path:-}" && -f "$file_path" ]] || exit 0

root="$(git -C "$(dirname "$file_path")" rev-parse --show-toplevel 2>/dev/null)" || exit 0

case "$file_path" in
*.ts | *.tsx | *.mjs)
  [[ -x "$root/node_modules/.bin/oxlint" ]] || exit 0
  "$root/node_modules/.bin/oxfmt" "$file_path" >/dev/null 2>&1 || true
  findings="$(cd "$root" && node_modules/.bin/oxlint --deny-warnings "$file_path" 2>&1)" || {
    printf '%s\n' "$findings" >&2
    exit 2
  }
  ;;
*.sh)
  command -v shellcheck >/dev/null 2>&1 || exit 0
  findings="$(shellcheck --severity=style "$file_path" 2>&1)" || {
    printf '%s\n' "$findings" >&2
    exit 2
  }
  ;;
*)
  # Other files have no formatter or linter here.
  ;;
esac
exit 0
