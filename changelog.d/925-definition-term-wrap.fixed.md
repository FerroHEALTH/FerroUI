- `DefinitionList` keeps a long term inside its column: a term that is one token, such as
  `cdr.endpoint.credentials.oauth.client_id`, wraps before its dots, underscores and single slashes,
  and any word still too long wraps anywhere, so it never draws over its value. `KeyText({ text })`
  draws a key that way anywhere else, and the settings card's section key, `ShortcutList` and the
  phone list of `StatCards` wrap a long word inside their box.
