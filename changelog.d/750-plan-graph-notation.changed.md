- Breaking: `view::plan_graph` takes the notation's data. `NodeKind` gains
  `DecisionTask`, `ExternalRequest` and `SystemRequest`; `PlanNode::state` is
  a `RunState` (the nine task states and `NotReached`) in place of
  `NodeState`, which is gone; `PlanNode::repeat` is a `Repeat` with its
  `RepeatKind`; `PlanNode::exit` is gone, an exit being a `Badge` with
  `BadgeRole::Exit`; and `PlanNode` gains `required`, `join`, `choice`,
  `badges`, `proposed`, `hold` and `member`. `StateRule` takes a `RunState`
  in place of a mark and a word, and the rule dialog opens wide.
