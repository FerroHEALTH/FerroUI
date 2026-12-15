// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The library's words of the plan graph.

use crate::i18n::Text;

texts! {
    /// The kind of a choice's branch.
    PlanGraphBranch = "plan-graph-branch",
    /// The kind of a group that runs one of its branches.
    PlanGraphChoice = "plan-graph-choice",
    /// A node's definition: `$label` its name.
    PlanGraphDefinition = "plan-graph-definition",
    /// The mark of an item that runs only when someone chooses it.
    PlanGraphDiscretionary = "plan-graph-discretionary",
    /// A node's exit condition: `$condition` the condition.
    PlanGraphExit = "plan-graph-exit",
    /// The kind of an item that hands the work off to another plan.
    PlanGraphHandOff = "plan-graph-hand-off",
    /// A hand-off's line: `$plan` the plan it hands off to.
    PlanGraphHandsOffTo = "plan-graph-hands-off-to",
    /// The description of a plan graph with no reference between its plans.
    PlanGraphNoReference = "plan-graph-no-reference",
    /// A node's accessible name: `$kind` its kind, `$title` its name.
    PlanGraphNode = "plan-graph-node",
    /// The kind of a group whose items run at the same time.
    PlanGraphParallel = "plan-graph-parallel",
    /// A hand-off in the drawing's description: `$item` the item, `$plan`
    /// its plan, `$target` the plan it hands off to.
    PlanGraphReferenceHandOff = "plan-graph-reference-hand-off",
    /// A sub-plan in the drawing's description: `$item` the item, `$plan`
    /// its plan, `$target` the plan it runs.
    PlanGraphReferenceSubPlan = "plan-graph-reference-sub-plan",
    /// A node's repeat condition: `$condition` the condition.
    PlanGraphRepeat = "plan-graph-repeat",
    /// What a choice looks like and means, in the rule.
    PlanGraphRuleChoice = "plan-graph-rule-choice",
    /// What a discretionary item looks like and means, in the rule.
    PlanGraphRuleDiscretionary = "plan-graph-rule-discretionary",
    /// What a hand-off looks like and means, in the rule.
    PlanGraphRuleHandOff = "plan-graph-rule-hand-off",
    /// What a parallel group looks like and means, in the rule.
    PlanGraphRuleParallel = "plan-graph-rule-parallel",
    /// What a sequential group looks like and means, in the rule.
    PlanGraphRuleSequential = "plan-graph-rule-sequential",
    /// What a sub-plan looks like and means, in the rule.
    PlanGraphRuleSubPlan = "plan-graph-rule-sub-plan",
    /// The title of a plan graph's rule dialog.
    PlanGraphRuleTitle = "plan-graph-rule-title",
    /// A sub-plan's line: `$plan` the plan it runs.
    PlanGraphRuns = "plan-graph-runs",
    /// The kind of a group whose items run in order.
    PlanGraphSequential = "plan-graph-sequential",
    /// The kind of an item that runs another plan.
    PlanGraphSubPlan = "plan-graph-sub-plan",
    /// The kind of an item a person or a system does.
    PlanGraphTask = "plan-graph-task",
}
