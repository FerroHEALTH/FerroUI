// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The library's words of the plan graph.

use crate::i18n::Text;

texts! {
    /// A badge where a person confirms the move: `$text` what it says.
    PlanGraphBadgeConfirm = "plan-graph-badge-confirm",
    /// A due badge: `$text` what it says.
    PlanGraphBadgeDue = "plan-graph-badge-due",
    /// A badge's words with the event it waits for: `$text` its words, `$event`
    /// the event's word.
    PlanGraphBadgeEvent = "plan-graph-badge-event",
    /// A non-interrupting exit badge: `$text` what it says.
    PlanGraphBadgeExit = "plan-graph-badge-exit",
    /// An interrupting exit badge: `$text` what it says.
    PlanGraphBadgeExitInterrupting = "plan-graph-badge-exit-interrupting",
    /// A badge's line with its outcome: `$line` the line, `$outcome` the
    /// outcome.
    PlanGraphBadgeOutcome = "plan-graph-badge-outcome",
    /// A start badge: `$text` what it says.
    PlanGraphBadgeStart = "plan-graph-badge-start",
    /// A timeout badge: `$text` what it says.
    PlanGraphBadgeTimeout = "plan-graph-badge-timeout",
    /// The kind of a choice's branch.
    PlanGraphBranch = "plan-graph-branch",
    /// The kind of a group that runs one of its branches.
    PlanGraphChoice = "plan-graph-choice",
    /// The tag of a choice that takes the first branch whose condition holds.
    PlanGraphChoiceCondition = "plan-graph-choice-condition",
    /// The tag of a choice that takes the branch whose event comes first.
    PlanGraphChoiceEvent = "plan-graph-choice-event",
    /// The tag of a choice a performer makes.
    PlanGraphChoicePerformer = "plan-graph-choice-performer",
    /// The tag of a choice made by a value.
    PlanGraphChoiceValue = "plan-graph-choice-value",
    /// The kind of a step in which the engine evaluates a decision module.
    PlanGraphDecisionTask = "plan-graph-decision-task",
    /// A node's definition: `$label` its name.
    PlanGraphDefinition = "plan-graph-definition",
    /// The tag of an item a performer adds.
    PlanGraphDiscretionary = "plan-graph-discretionary",
    /// The event of an appointment's point.
    PlanGraphEventAppointment = "plan-graph-event-appointment",
    /// The event of a time of day.
    PlanGraphEventClock = "plan-graph-event-clock",
    /// The event of a span after the item is reached.
    PlanGraphEventDuration = "plan-graph-event-duration",
    /// The event of another item entering a state.
    PlanGraphEventItemEvent = "plan-graph-event-item-event",
    /// The event of a posted notification.
    PlanGraphEventNotification = "plan-graph-event-notification",
    /// The event of a moment of another item.
    PlanGraphEventRelatedTiming = "plan-graph-event-related-timing",
    /// The event of a condition that becomes true.
    PlanGraphEventStateTrigger = "plan-graph-event-state-trigger",
    /// The event of an offset on the plan's timeline.
    PlanGraphEventTimeline = "plan-graph-event-timeline",
    /// The kind of a request to another organisation or department.
    PlanGraphExternalRequest = "plan-graph-external-request",
    /// The kind of an item that hands the work off to another plan.
    PlanGraphHandOff = "plan-graph-hand-off",
    /// A hand-off's line: `$plan` the plan it hands off to.
    PlanGraphHandsOffTo = "plan-graph-hands-off-to",
    /// The line of a hold only an acknowledgement ends.
    PlanGraphHeld = "plan-graph-held",
    /// The line of a hold that ends by itself: `$time` when.
    PlanGraphHeldUntil = "plan-graph-held-until",
    /// A multi-instance line with its count: `$line` the line, `$count` the
    /// instances.
    PlanGraphInstanceCount = "plan-graph-instance-count",
    /// A multi-instance line: `$rule` its rule.
    PlanGraphInstances = "plan-graph-instances",
    /// A repeat's line: `$rule` its rule.
    PlanGraphIterations = "plan-graph-iterations",
    /// The tag of a parallel group that completes when every member has ended.
    PlanGraphJoinAll = "plan-graph-join-all",
    /// The tag of a parallel group that completes when one member has.
    PlanGraphJoinAny = "plan-graph-join-any",
    /// The tag of a parallel group that completes when `$count` of its `$of`
    /// members have.
    PlanGraphJoinCount = "plan-graph-join-count",
    /// The place of the group member an item serves: `$place` of `$of`.
    PlanGraphMember = "plan-graph-member",
    /// The description of a plan graph with no reference between its plans.
    PlanGraphNoReference = "plan-graph-no-reference",
    /// A node's accessible name: `$kind` its kind, `$title` its name.
    PlanGraphNode = "plan-graph-node",
    /// The tag of an item its group can complete without.
    PlanGraphOptional = "plan-graph-optional",
    /// A due line past its time: `$line` the line.
    PlanGraphOverdue = "plan-graph-overdue",
    /// The tag of a choice a person may override.
    PlanGraphOverride = "plan-graph-override",
    /// The kind of a group whose items run at the same time.
    PlanGraphParallel = "plan-graph-parallel",
    /// A repeat's line with the pass under way: `$line` the line, `$count` the
    /// pass.
    PlanGraphPass = "plan-graph-pass",
    /// The line of an engine move that waits for a person.
    PlanGraphProposed = "plan-graph-proposed",
    /// A hand-off in the drawing's description: `$item` the item, `$plan` its
    /// plan, `$target` the plan it hands off to.
    PlanGraphReferenceHandOff = "plan-graph-reference-hand-off",
    /// A sub-plan in the drawing's description: `$item` the item, `$plan` its
    /// plan, `$target` the plan it runs.
    PlanGraphReferenceSubPlan = "plan-graph-reference-sub-plan",
    /// The rule's heading over the badges.
    PlanGraphRuleBadgesHead = "plan-graph-rule-badges-head",
    /// What a choice looks like and means, in the rule.
    PlanGraphRuleChoice = "plan-graph-rule-choice",
    /// What a badge at the top middle means, in the rule.
    PlanGraphRuleConfirm = "plan-graph-rule-confirm",
    /// What a decision task is, in the rule.
    PlanGraphRuleDecisionTask = "plan-graph-rule-decision-task",
    /// What a discretionary item looks like and means, in the rule.
    PlanGraphRuleDiscretionary = "plan-graph-rule-discretionary",
    /// What a badge at the top right means, in the rule.
    PlanGraphRuleDue = "plan-graph-rule-due",
    /// What an appointment event is, in the rule.
    PlanGraphRuleEventAppointment = "plan-graph-rule-event-appointment",
    /// What a clock event is, in the rule.
    PlanGraphRuleEventClock = "plan-graph-rule-event-clock",
    /// What a duration event is, in the rule.
    PlanGraphRuleEventDuration = "plan-graph-rule-event-duration",
    /// What an item event is, in the rule.
    PlanGraphRuleEventItemEvent = "plan-graph-rule-event-item-event",
    /// What a notification event is, in the rule.
    PlanGraphRuleEventNotification = "plan-graph-rule-event-notification",
    /// What a related timing event is, in the rule.
    PlanGraphRuleEventRelatedTiming = "plan-graph-rule-event-related-timing",
    /// What a state trigger event is, in the rule.
    PlanGraphRuleEventStateTrigger = "plan-graph-rule-event-state-trigger",
    /// What a timeline event is, in the rule.
    PlanGraphRuleEventTimeline = "plan-graph-rule-event-timeline",
    /// The rule's heading over the events.
    PlanGraphRuleEventsHead = "plan-graph-rule-events-head",
    /// What an exit badge means, in the rule.
    PlanGraphRuleExit = "plan-graph-rule-exit",
    /// What an external request is, in the rule.
    PlanGraphRuleExternalRequest = "plan-graph-rule-external-request",
    /// The rule's heading over the groups and edges.
    PlanGraphRuleGroupsHead = "plan-graph-rule-groups-head",
    /// What a hand-off's arrow looks like and means, in the rule.
    PlanGraphRuleHandOff = "plan-graph-rule-hand-off",
    /// What a hand-off step is, in the rule.
    PlanGraphRuleHandOffStep = "plan-graph-rule-hand-off-step",
    /// What a hold looks like and means, in the rule.
    PlanGraphRuleHeld = "plan-graph-rule-held",
    /// What instances look like and mean, in the rule.
    PlanGraphRuleInstances = "plan-graph-rule-instances",
    /// What iterations look like and mean, in the rule.
    PlanGraphRuleIterations = "plan-graph-rule-iterations",
    /// The rule's heading over the other marks.
    PlanGraphRuleMarksHead = "plan-graph-rule-marks-head",
    /// What a member's place means, in the rule.
    PlanGraphRuleMember = "plan-graph-rule-member",
    /// What the optional tag means, in the rule.
    PlanGraphRuleOptional = "plan-graph-rule-optional",
    /// What a parallel group looks like and means, in the rule.
    PlanGraphRuleParallel = "plan-graph-rule-parallel",
    /// What a proposal looks like and means, in the rule.
    PlanGraphRuleProposed = "plan-graph-rule-proposed",
    /// What a sequential group looks like and means, in the rule.
    PlanGraphRuleSequential = "plan-graph-rule-sequential",
    /// What a badge at the top left means, in the rule.
    PlanGraphRuleStart = "plan-graph-rule-start",
    /// The rule's heading over the states.
    PlanGraphRuleStatesHead = "plan-graph-rule-states-head",
    /// The rule's heading over the kinds of step.
    PlanGraphRuleStepsHead = "plan-graph-rule-steps-head",
    /// What a sub-plan's arrow looks like and means, in the rule.
    PlanGraphRuleSubPlan = "plan-graph-rule-sub-plan",
    /// What a sub-plan step is, in the rule.
    PlanGraphRuleSubPlanBox = "plan-graph-rule-sub-plan-box",
    /// What a system request is, in the rule.
    PlanGraphRuleSystemRequest = "plan-graph-rule-system-request",
    /// What a task is, in the rule.
    PlanGraphRuleTask = "plan-graph-rule-task",
    /// What a timeout badge means, in the rule.
    PlanGraphRuleTimeout = "plan-graph-rule-timeout",
    /// The title of a plan graph's rule dialog.
    PlanGraphRuleTitle = "plan-graph-rule-title",
    /// A sub-plan's line: `$plan` the plan it runs.
    PlanGraphRuns = "plan-graph-runs",
    /// The kind of a group whose items run in order.
    PlanGraphSequential = "plan-graph-sequential",
    /// The state of work a performer could not do, or a timeout gave up.
    PlanGraphStateAbandoned = "plan-graph-state-abandoned",
    /// The state of work offered to performers.
    PlanGraphStateAvailable = "plan-graph-state-available",
    /// The state of work that was not needed.
    PlanGraphStateCancelled = "plan-graph-state-cancelled",
    /// The state of work that was done.
    PlanGraphStateCompleted = "plan-graph-state-completed",
    /// The state of an execution recorded in error.
    PlanGraphStateEnteredInError = "plan-graph-state-entered-in-error",
    /// The state of work a failure stopped.
    PlanGraphStateFailed = "plan-graph-state-failed",
    /// The mark of a node on a branch the choice did not take.
    PlanGraphStateNotReached = "plan-graph-state-not-reached",
    /// The state of work whose start conditions do not hold yet.
    PlanGraphStatePlanned = "plan-graph-state-planned",
    /// The state of started work that is paused.
    PlanGraphStateSuspended = "plan-graph-state-suspended",
    /// The state of work that has started.
    PlanGraphStateUnderway = "plan-graph-state-underway",
    /// The kind of an item that runs another plan.
    PlanGraphSubPlan = "plan-graph-sub-plan",
    /// The kind of a request the engine makes to another system.
    PlanGraphSystemRequest = "plan-graph-system-request",
    /// The kind of a step a performer carries out.
    PlanGraphTask = "plan-graph-task",
}
