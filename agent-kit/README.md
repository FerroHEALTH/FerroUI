<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# The agent kit for Laravel for Rust consoles

Every FerroHEALTH console is a Laravel for Rust application
(`docs/rendering-model.md`). The framework ships an agent setup with every
new application, so agents read the exact framework docs of the pinned
version instead of guessing (`laravel-rust` `docs/development.md`,
"Developing with AI agents"). This kit is that setup adapted to the
family, held once here. A product copies it when its console moves, and
again when it moves its `laravel-rust` pin. The kit is not part of the npm
package.

No specification governs the kit: our own design.

## What it holds

| Path | What it is | Where it goes in a product |
|---|---|---|
| `.agents/skills/` | The nine Agent Skills of the starter kit `laravel/rust` at the pinned version, verbatim, MIT, with `LICENSE.md` and `PROVENANCE.md` | `.agents/skills/`, each skill symlinked into `.claude/skills/` |
| `rules/console-laravel.md` | The playbook: the framework, the family's choices and their traps, with citations | `.claude/rules/console-laravel.md` |
| `skills/` | The family skills: `console-components`, `console-i18n`, `console-props-privacy`, `console-sign-in`, `console-screens-in-ci` | `.claude/skills/` |
| `agents/` | `ui-implementer` and `ui-reviewer`, on Opus | `.claude/agents/` |
| `hooks/` | `framework_skills_guard.sh`, `format_edit.sh`, `console_pins_guard.sh` | `.claude/hooks/` |
| `AGENTS.md` | The section on the console for the product's `AGENTS.md` | appended to the product's `AGENTS.md` |

## Adopting it

From the product's repository root, with FerroUI checked out beside it at
the release tag the console pins (`../FerroUI`):

```sh
kit=../FerroUI/agent-kit
mkdir -p .agents/skills .claude/skills .claude/agents .claude/hooks .claude/rules
cp "$kit/.agents/skills/LICENSE.md" "$kit/.agents/skills/PROVENANCE.md" .agents/skills/
for skill in "$kit"/.agents/skills/*/; do
  name="$(basename "$skill")"
  case "$name" in ai-sdk | database-and-models | queues-and-workflows) continue ;; esac
  cp -R "$skill" ".agents/skills/$name"
  ln -s "../../.agents/skills/$name" ".claude/skills/$name"
done
cp -R "$kit"/skills/* .claude/skills/
cp "$kit"/agents/*.md .claude/agents/
cp "$kit"/hooks/*.sh .claude/hooks/
cp "$kit/rules/console-laravel.md" .claude/rules/
```

A console has no database and calls no model, so the loop leaves out `ai-sdk`, `database-and-models`
and `queues-and-workflows`; a console that gets a database copies them too.

Then, in the same pull request:

1. Append `AGENTS.md`'s section to the product's `AGENTS.md`, with the
   console's folder name, and make sure `CLAUDE.md` imports or points to it.
2. Register the hooks in `.claude/settings.json`: `framework_skills_guard.sh`
   under `PreToolUse` with the matcher `Edit|Write`, and `format_edit.sh`
   and `console_pins_guard.sh` under `PostToolUse` with the matcher
   `Edit|Write`, each as
   `"command": "\"$CLAUDE_PROJECT_DIR/.claude/hooks/<name>.sh\""`.
3. Add `bash .claude/hooks/console_pins_guard.sh --all` to the guards of
   CI, so the pins hold beyond the editor.
4. Point the product's `console-ui.md` at the playbook and FerroUI's
   component rules, keeping only what is particular to the product.
5. Leave out a Playwright MCP server. Context7 may serve the docs of
   React, Base UI, React Flow, Tailwind and shadcn; the pinned version
   decides, and for Laravel for Rust the bundled docs come first.

The product's own guards (SPDX, writing style, comments) leave
`.agents/skills/` alone: it is vendored, under its upstream licence.

## How the kit finds a console

A console is an `app/<name>/` folder that holds a `package.json` and a
`Cargo.toml` requiring `laravel-rust` (written, inherited from the
workspace, or in a form the pin guard refuses), whatever the folder is
called: `app/ferropix-console` and FerroEHR's `app/ferroehr-viewer` alike.
`console_pins_guard.sh` checks every such folder (`--all`) or the one an
edit touches, and `format_edit.sh` formats an edit inside one. An app
without a `package.json`, or whose `Cargo.toml` names no `laravel-rust`,
is left alone, so a product's server crates beside its console never
meet the console's checks. The playbook loads for every file of an
`app/*-console/` folder and for the `resources/`, `package.json` and
`vite.config.ts` of an app of any name. Each hook proves this in its
`--self-test`, which FerroUI's CI runs.

## The kit's hooks beside a product's own

Every file of `hooks/` is copied verbatim, so a kit release reaches the
product with a plain copy. No product guard takes a kit file name, so a
product's own guard (a pin matrix guard named `versions_guard.sh`, for
one) keeps its file and its checks. Claude Code runs every hook whose
matcher fits an edit, so the kit's guard is a second entry under the same
`PostToolUse` matcher. A product that wants one hook per event calls the
kit's guard from its own, with the payload on stdin, and passes a finding
on:

```sh
payload="$(cat)"
"$CLAUDE_PROJECT_DIR/.claude/hooks/console_pins_guard.sh" <<<"$payload" || exit 2
# the product's own checks follow
```

CI runs `console_pins_guard.sh --all` as its own step beside the product's
own guards. A product that merged the kit's checks into its own guard
splits them back out: it takes the kit's file and keeps only its own
checks in its own.

## The pin and its drift guard

The row "Laravel for Rust" of `docs/VERSIONS.md` names the framework
version and the commit of its starter-kit tag. `scripts/vendor/laravel-skills.sh`
copies the skills from that commit, and `--check`, in the `guards` job of
CI, fails when a file differs from it or `PROVENANCE.md` records another
pin. To move the pin, change the row, run the script, read the diff of
every skill against the playbook, and release FerroUI. In a product,
`console_pins_guard.sh` fails when the console's `laravel-rust` requirement
and the copied skills name different versions. A console that inherits
the requirement (`laravel-rust.workspace = true`) is held to the entry
under `[workspace.dependencies]` of the root `Cargo.toml`, and fails when
the root names none.
