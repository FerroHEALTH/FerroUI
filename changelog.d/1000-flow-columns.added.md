- The flow layer's `columns` preset reads top to bottom: a row on top, a centre column below it
  and a column on each side, placed by each node's `place`, with `headings` above the side
  columns and each edge entering and leaving by the sides that face each other.
- `StatusNode` takes an edge on every side through the handles named `top`, `right`, `bottom`
  and `left`.
- `FlowView` takes `outline`, the outline's items in the order the page reads its graph.
