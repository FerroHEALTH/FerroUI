- A command entry `{ id, action: 'shortcuts', icon?, keywords? }` opens the
  shell's keyboard shortcuts dialog from the ⌘K menu. The entry is titled
  "Keyboard shortcuts" in the package's words and shows `?` while
  single-key shortcuts are on. Put it last in your Actions section, as the
  canvas does, and remove any component that handed `useShellActions()` to
  a command entry.
