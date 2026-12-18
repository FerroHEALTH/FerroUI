- `ThemeProvider` takes the person's `density` (`comfortable`, the default, or
  `compact`) and writes it as `data-density` on `<html>`; under `compact` the
  stylesheet tightens table rows, table headers and items, and every control
  keeps its size. `Density` moves to the theme provider. The registry's
  console layout reads `density` from the shared props. A console passes the
  saved choice to `ThemeProvider` and shares it with every page.
