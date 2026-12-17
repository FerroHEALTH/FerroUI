- The plan graph (K1) draws the Task Planning notation of FerroHEALTH's Task
  Planning 2.0.0 draft, in a definition and in a running execution. A step's
  kind is its icon and word (task, decision task, sub-plan with a thick edge,
  hand-off, external request, system request), a discretionary item is
  dashed, a parallel group runs between double bars with its join as a tag,
  and a choice says how it picks and whether a person may override it. A
  badge's place on a box's edge says its role (start, a person confirms, due,
  exit solid when it interrupts and dashed when not, timeout), its icon the
  event it waits for, and a line inside the box says it in words with its
  outcome. A repeat has one stacked edge with its pass, multi-instance two
  with the instance count, and "Optional" marks a step that is not required.
  In an execution each of the nine task states has its own edge, icon, tone
  and word, a branch the choice did not take is grey and "Not reached" down
  to its steps, and an overdue due badge, a proposal, a hold and a group
  member's place each say so. The list twin below 40 rem keeps every mark,
  and "How the plan is drawn" explains the whole notation.
- `icon::icon_at` draws a glyph inside an SVG drawing, and the icon set gains
  Lucide `alarm-clock`, `circle`, `cog`, `contrast`, `delete`, `flag`, `hand`,
  `hourglass`, `mail`, `milestone`, `pause`, `square-check`, `square-plus`,
  `timer-off`, `user`, `workflow` and `zap`.
