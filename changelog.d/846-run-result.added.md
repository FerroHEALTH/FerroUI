- `RunResult({ title, verdict?, meta?, rows?, children?, request, copyLabel, json, jsonLabel })`
  draws the answer to a run, as the canvas's operation and translate pages
  end: the heading with a verdict badge and a status line, the answer as
  key and value rows or as the console's own table, a Copy request button
  and a disclosure that opens the response's JSON in a `JsonBlock`. A
  console replaces its own result card with it.
