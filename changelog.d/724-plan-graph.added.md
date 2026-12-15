- The plan graph (K1, `view::plan_graph::plan_graph`) draws plans as boxed
  trees on the server: a sequential group stacks its items joined by arrows,
  a parallel group sets them side by side between two bars, and a choice
  sets its branches under a diamond, each labelled with its condition. A
  discretionary item has a dashed edge and frame and says so; repeat and
  exit conditions are quiet lines under their item. A sub-plan or a
  hand-off that names another plan (`PlanNode::target_plan`) draws an arrow
  to that plan's box, and the drawing's description names each reference.
  Every node says its kind as a word and carries its execution state as an
  F12 mark (`PlanNode::state`). On a phone the graph is its list twin,
  nested lists whose references link to the plans they name, and
  `view::plan_graph::rule_dialog` with `view::flow::rule_button` is "How the
  plan is drawn". It needs no script and writes no inline style.
