- `TreeNav({ label, rows, onToggle })`: a tree of links after the WAI-ARIA
  navigation treeview, for a hierarchy beside a page (a concept's ancestors
  and children). The console sends the visible rows with their depth and
  state and answers `onToggle(id)`. `LinkProps` gains `id`, `role`,
  `tabIndex`, `style` and the treeitem's `aria-*` attributes, so a
  console's link component passes them to its `<a>` (Inertia's `Link`
  does); a console with its own link wrapper forwards them.
