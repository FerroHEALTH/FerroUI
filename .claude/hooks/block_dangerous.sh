#!/usr/bin/env bash
# SPDX-FileCopyrightText: Cadasto B.V.
# SPDX-License-Identifier: BUSL-1.1
# .claude/hooks/block_dangerous.sh
#
# Claude Code PreToolUse hook (matcher: Bash). Blocks destructive commands:
#   - a recursive forced delete (delete specific files, use git rm, or work
#     under /tmp)
#   - every force push
#   - deletion of LICENSE or CLAUDE.md (the licence and the working discipline)
#
# Reads the tool-call JSON on stdin. Exit 2 blocks; exit 0 allows.

set -euo pipefail

payload="$(cat)"

if command -v jq >/dev/null 2>&1; then
  cmd="$(printf '%s' "$payload" | jq -r '.tool_input.command // empty' 2>/dev/null || true)"
else
  cmd="$payload"
fi
[[ -n "${cmd:-}" ]] || exit 0

# A delete carrying both -r and -f (combined or separate flags), unless it is
# scoped under /tmp.
if {
  printf '%s' "$cmd" | grep -qE '(^|[;&|[:space:]])rm[[:space:]]+-[a-zA-Z]*([rR][a-zA-Z]*f|f[a-zA-Z]*[rR])' ||
    printf '%s' "$cmd" | grep -qE '(^|[;&|[:space:]])rm[[:space:]]+(-[a-zA-Z]+[[:space:]]+)*-[a-zA-Z]*[rR][a-zA-Z]*([[:space:]]+-[a-zA-Z]+)*[[:space:]]+-[a-zA-Z]*f'
} && ! printf '%s' "$cmd" | grep -qE 'rm[[:space:]]+-[a-zA-Z]+[[:space:]]+"?(/private)?/tmp/'; then
  echo "BLOCKED: a recursive forced delete is not allowed (block_dangerous hook). Delete specific files with 'git rm' or a plain 'rm <file>', or operate under /tmp." >&2
  exit 2
fi

# Force pushes: never, to any branch. A conflicting branch takes a signed
# local merge of origin/main and a plain push (.claude/rules/parallel-prs.md).
if printf '%s' "$cmd" | grep -qE 'git[[:space:]]+push[^;|&]*(--force([^-]|$)|--force-with-lease|--force-if-includes|[[:space:]]-f([[:space:]]|$)|[[:space:]]\+[[:alnum:]])'; then
  echo "BLOCKED: force push refused (block_dangerous hook). Bring the branch up to date with git fetch, a signed git merge origin/main and a plain git push." >&2
  exit 2
fi

# Never delete the licence or the working discipline.
if printf '%s' "$cmd" | grep -qE '(^|[;&|[:space:]])(git[[:space:]]+rm|rm)[^;|&]*(LICENSE|CLAUDE\.md)([[:space:]]|$|["'"'"';&|])'; then
  echo "BLOCKED: LICENSE (the Business Source License 1.1, the project licence) and CLAUDE.md (the working discipline) must not be deleted." >&2
  exit 2
fi

exit 0
