- The agent kit's `versions_guard.sh` checks a `laravel-rust` requirement the
  console inherits from its workspace (`laravel-rust.workspace = true`)
  against `[workspace.dependencies]` of the root `Cargo.toml`, and fails when
  the root names none; an edit of the root `Cargo.toml` runs it too. A
  console copies the new `versions_guard.sh` into `.claude/hooks/`; nothing
  else changes.
