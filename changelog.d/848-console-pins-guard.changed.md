- The agent kit's pin guard is `console_pins_guard.sh` (it was
  `versions_guard.sh`), a name no product guard uses, so a product copies
  it verbatim beside its own guards. A console deletes
  `.claude/hooks/versions_guard.sh` if it is the kit's copy, copies
  `console_pins_guard.sh`, and renames the hook entry in
  `.claude/settings.json` and the `--all` step of CI. A product whose own
  `versions_guard.sh` merged the kit's checks (FerroTERM) drops them from
  its file and registers the kit's file as a second hook, or calls it from
  its own hook (`agent-kit/README.md`).
