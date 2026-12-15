# SPDX-FileCopyrightText: Cadasto B.V.
# SPDX-License-Identifier: BUSL-1.1

# The English words of the plan graph: one message per `Text` of
# `src/i18n/words/plans.rs`, in the order of their ids.

plan-graph-branch = Branch
plan-graph-choice = Choice
plan-graph-definition = Definition: { $label }
plan-graph-discretionary = Discretionary
plan-graph-exit = Exit: { $condition }
plan-graph-hand-off = Hand-off
plan-graph-hands-off-to = Hands off to { $plan }
plan-graph-no-reference = No plan refers to another.
plan-graph-node = { $kind }: { $title }
plan-graph-parallel = Parallel
plan-graph-reference-hand-off = { $item } in { $plan } hands off to { $target }
plan-graph-reference-sub-plan = { $item } in { $plan } runs { $target }
plan-graph-repeat = Repeat: { $condition }
plan-graph-rule-choice = one branch runs, the one whose condition holds, which is the branch's label
plan-graph-rule-discretionary = a dashed edge and frame: it runs only when someone chooses it
plan-graph-rule-hand-off = a dashed arrow to the plan that takes the work over
plan-graph-rule-parallel = the items side by side between two bars run at the same time
plan-graph-rule-sequential = the items run in order, top to bottom, joined by arrows
plan-graph-rule-sub-plan = a solid arrow to the plan it runs
plan-graph-rule-title = How the plan is drawn
plan-graph-runs = Runs { $plan }
plan-graph-sequential = Sequential
plan-graph-sub-plan = Sub-plan
plan-graph-task = Task
