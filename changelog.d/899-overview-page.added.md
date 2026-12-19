- `OverviewPage({ description, primary, stats, attention, charts, details? })`
  draws the first page of every console in one shape, after FerroPIX's:
  the title "Overview" from the catalog with one line and one primary
  action, exactly four stat cards each with a required context line, Needs
  attention (one quiet line when nothing needs it), one or two charts side
  by side, and at most a status card and a table card. Its types refuse
  any other shape. Replace a console's own overview grid with it, rename a
  "Dashboard" page to the overview, and move every other section to its
  own page. `ChartCardProps` is exported for its `charts`. The agent kit's
  playbook and `console-components` skill name it; copy them again.
