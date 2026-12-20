- `SecretField({ label, name, set, required?, multiline?, hint?, lines?,
  value, onChange, error? })`: a secret the server writes and never shows
  back. It draws the secret's name with "Set" or "Not set", never its
  value, and the choice Keep, Set a value (a password input, or a
  textarea for a PEM), Read from a file (an absolute path) and Clear.
  Keep reads "Leave unset" for an optional secret that is not set; a
  required one that is not set offers no Keep, and Clear needs an
  optional secret that is set (`secretModes`). The draft is
  `SecretDraft` `{ mode, value, file }`, started with `secretDraft(set,
  required)`; leaving Set a value empties `value`. `lines` replaces the
  line under a mode. Replace a secret field composed from
  `SegmentedChoice`, `Input` and `Textarea` with it.
