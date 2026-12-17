// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The charts page's plan graphs in the Task Planning notation: a
//! synthetic admission work plan of three plans drawn as a definition,
//! with every kind of step and group, every badge and event, the repeats
//! and the references between plans; then a synthetic sepsis pathway
//! drawn as a running execution, with the nine states, a branch not
//! reached, an overdue step, a proposal, a hold and a group member; and
//! their "How the plan is drawn".

use ferrohealth_ui::html::Html;
use ferrohealth_ui::view::flow::rule_button;
use ferrohealth_ui::view::plan_graph::{
    Badge, BadgeRole, Choice, ChoiceKind, EventKind, Hold, JoinKind, Member, NodeKind, NodeLink,
    PlanBox, PlanGraph, PlanNode, PlanRule, Repeat, RepeatKind, RunState, StateRule, plan_graph,
    rule_dialog,
};
use ferrohealth_ui::view::surface::titled_panel;

use crate::locale::Msg;
use crate::visit::Visit;

/// The id of the rule dialog both graphs open.
const RULE: &str = "plan-rule";

/// A node `key` of `kind` named by `name`.
fn node(v: &Visit, key: &str, kind: NodeKind, name: Msg) -> PlanNode {
    PlanNode::new(key, kind, v.tr(name))
}

/// A group `key` of `kind` named by `name`, holding `children`.
fn group(v: &Visit, key: &str, kind: NodeKind, name: Msg, children: Vec<PlanNode>) -> PlanNode {
    let mut group = node(v, key, kind, name);
    group.children = children;
    group
}

/// A badge of `role` waiting for `event`, saying `text`.
fn badge(v: &Visit, role: BadgeRole, event: Option<EventKind>, text: Msg) -> Badge {
    let mut badge = Badge::new(role, v.tr(text));
    badge.event = event;
    badge
}

/// A repeat of `kind` by the rule `rule`, at `count` in an execution.
fn repeat(v: &Visit, kind: RepeatKind, rule: Msg, count: Option<u32>) -> Repeat {
    Repeat {
        kind,
        rule: v.tr(rule),
        count,
    }
}

/// The admission's checks side by side, complete when two have: the
/// cultures, the lactate with its timeout, the screen and the allergies a
/// performer may add.
fn checks(v: &Visit) -> PlanNode {
    let mut lactate = node(v, "lactate", NodeKind::ExternalRequest, Msg::PlanLactate);
    let mut late = badge(v, BadgeRole::Timeout, None, Msg::PlanAfter30);
    late.outcome = Some(v.tr(Msg::PlanNotify));
    lactate.badges = vec![late];
    let mut allergies = node(v, "allergies", NodeKind::Task, Msg::PlanAllergies);
    allergies.discretionary = true;
    allergies.required = false;
    let mut checks = group(
        v,
        "checks",
        NodeKind::Parallel,
        Msg::PlanInitialChecks,
        vec![
            node(v, "cultures", NodeKind::ExternalRequest, Msg::PlanCultures),
            lactate,
            node(v, "screen", NodeKind::DecisionTask, Msg::PlanScreen),
            allergies,
        ],
    );
    checks.join = Some(JoinKind::Count(2));
    checks
}

/// The admission plan: vital signs on arrival, the checks side by side,
/// the choice on the lactate, the hand-off to the ward and the bed.
fn admission(v: &Visit) -> PlanNode {
    let mut vitals = node(v, "vitals", NodeKind::Task, Msg::PlanVitals);
    vitals.definition = Some(NodeLink {
        label: v.tr(Msg::PlanVitalSigns),
        href: String::from("#definition-vitals"),
    });
    vitals.badges = vec![
        badge(
            v,
            BadgeRole::Start,
            Some(EventKind::Notification),
            Msg::PlanArrives,
        ),
        badge(
            v,
            BadgeRole::Due { overdue: false },
            None,
            Msg::PlanWithin15,
        ),
    ];
    let checks = checks(v);
    let mut fluids = node(v, "start-fluids", NodeKind::SubPlan, Msg::PlanStartFluids);
    fluids.target_plan = Some(String::from("fluids"));
    fluids.badges = vec![badge(v, BadgeRole::Confirm, None, Msg::PlanTheStart)];
    let mut reassess = node(v, "reassess", NodeKind::Task, Msg::PlanReassess);
    reassess.repeat = Some(repeat(
        v,
        RepeatKind::Iterations,
        Msg::PlanReassessRepeat,
        None,
    ));
    let mut stable = badge(
        v,
        BadgeRole::Exit {
            interrupting: false,
        },
        Some(EventKind::StateTrigger),
        Msg::PlanStable,
    );
    stable.outcome = Some(v.tr(Msg::PlanCancelled));
    reassess.badges = vec![stable];
    let mut choice = group(
        v,
        "lactate-result",
        NodeKind::Choice,
        Msg::PlanLactateResult,
        vec![
            group(
                v,
                "high",
                NodeKind::Branch,
                Msg::PlanLactateHigh,
                vec![fluids],
            ),
            group(
                v,
                "low",
                NodeKind::Branch,
                Msg::PlanLactateLow,
                vec![reassess],
            ),
        ],
    );
    choice.choice = Some(Choice {
        kind: ChoiceKind::Value,
        overridable: true,
    });
    let mut hand = node(v, "hand-off", NodeKind::HandOff, Msg::PlanHandOff);
    hand.target_plan = Some(String::from("ward"));
    let mut refused = badge(
        v,
        BadgeRole::Exit { interrupting: true },
        Some(EventKind::ItemEvent),
        Msg::PlanBedRefused,
    );
    refused.outcome = Some(v.tr(Msg::PlanAbandoned));
    hand.badges = vec![refused];
    let mut bed = node(v, "bed", NodeKind::SystemRequest, Msg::PlanBookBed);
    bed.badges = vec![badge(
        v,
        BadgeRole::Start,
        Some(EventKind::Appointment),
        Msg::PlanBedRound,
    )];
    group(
        v,
        "admission-steps",
        NodeKind::Sequential,
        Msg::PlanAdmissionSteps,
        vec![vitals, checks, choice, hand, bed],
    )
}

/// The fluid plan the admission runs, and the ward plan it hands off to.
fn others(v: &Visit) -> (PlanNode, PlanNode) {
    let mut give = node(v, "give", NodeKind::Task, Msg::PlanGiveFluids);
    give.badges = vec![badge(
        v,
        BadgeRole::Due { overdue: false },
        Some(EventKind::Duration),
        Msg::PlanWithin1H,
    )];
    let mut pressure = node(v, "pressure", NodeKind::Task, Msg::PlanBloodPressure);
    pressure.repeat = Some(repeat(v, RepeatKind::Iterations, Msg::PlanEvery4H, None));
    pressure.badges = vec![badge(
        v,
        BadgeRole::Start,
        Some(EventKind::RelatedTiming),
        Msg::PlanAfterFluids,
    )];
    let fluids = group(
        v,
        "fluid-steps",
        NodeKind::Sequential,
        Msg::PlanFluidSteps,
        vec![give, pressure],
    );
    let mut round = node(v, "round", NodeKind::Task, Msg::PlanObservation);
    round.repeat = Some(repeat(v, RepeatKind::Iterations, Msg::PlanEvery4H, None));
    round.badges = vec![badge(
        v,
        BadgeRole::Start,
        Some(EventKind::Clock),
        Msg::PlanAt0800,
    )];
    let mut labels = node(v, "labels", NodeKind::Task, Msg::PlanLabels);
    labels.repeat = Some(repeat(v, RepeatKind::Instances, Msg::PlanPerTube, None));
    let mut ward = group(
        v,
        "ward-steps",
        NodeKind::Sequential,
        Msg::PlanWardSteps,
        vec![round, labels],
    );
    let mut day3 = badge(
        v,
        BadgeRole::Exit {
            interrupting: false,
        },
        Some(EventKind::Timeline),
        Msg::PlanDay3,
    );
    day3.outcome = Some(v.tr(Msg::PlanCompleted));
    ward.badges = vec![day3];
    (fluids, ward)
}

/// A node `key` of `kind` named by `name`, in the state `state`.
fn run(v: &Visit, key: &str, kind: NodeKind, name: Msg, state: RunState) -> PlanNode {
    let mut node = node(v, key, kind, name);
    node.state = Some(state);
    node
}

/// The pathway's nursing steps side by side, in the states the bundle
/// leaves out (suspended, a proposal, a hold, abandoned), then further
/// care side by side: an optional step offered, one cancelled and one
/// entered in error.
fn nursing(v: &Visit) -> [PlanNode; 2] {
    let mut escalate = run(
        v,
        "escalate",
        NodeKind::HandOff,
        Msg::PlanEscalate,
        RunState::Available,
    );
    escalate.proposed = true;
    let mut bolus = run(
        v,
        "bolus",
        NodeKind::Task,
        Msg::PlanBolus,
        RunState::Underway,
    );
    bolus.hold = Some(Hold {
        until: Some(v.tr(Msg::Plan1015)),
    });
    let mut xray = run(
        v,
        "xray",
        NodeKind::Task,
        Msg::PlanXray,
        RunState::Available,
    );
    xray.required = false;
    let mut nursing = group(
        v,
        "nursing",
        NodeKind::Parallel,
        Msg::PlanNursing,
        vec![
            run(
                v,
                "catheter",
                NodeKind::Task,
                Msg::PlanCatheter,
                RunState::Suspended,
            ),
            escalate,
            bolus,
            run(
                v,
                "arterial",
                NodeKind::Task,
                Msg::PlanArterial,
                RunState::Abandoned,
            ),
        ],
    );
    nursing.join = Some(JoinKind::All);
    nursing.state = Some(RunState::Underway);
    let mut further = group(
        v,
        "further",
        NodeKind::Parallel,
        Msg::PlanFurtherCare,
        vec![
            xray,
            run(
                v,
                "output",
                NodeKind::Task,
                Msg::PlanOutput,
                RunState::Cancelled,
            ),
            run(
                v,
                "repeat-lactate",
                NodeKind::ExternalRequest,
                Msg::PlanRepeatLactate,
                RunState::EnteredInError,
            ),
        ],
    );
    further.join = Some(JoinKind::Any);
    [nursing, further]
}

/// The pathway's choice: the bundle under way on the branch taken, with
/// a failed request and an overdue step, and the branch not taken.
fn sepsis_choice(v: &Visit) -> PlanNode {
    let mut antibiotics = run(
        v,
        "antibiotics",
        NodeKind::Task,
        Msg::PlanAntibiotics,
        RunState::Underway,
    );
    antibiotics.badges = vec![badge(
        v,
        BadgeRole::Due { overdue: true },
        None,
        Msg::PlanWithin1H,
    )];
    let mut bundle = group(
        v,
        "bundle",
        NodeKind::Parallel,
        Msg::PlanBundle,
        vec![
            run(
                v,
                "run-cultures",
                NodeKind::Task,
                Msg::PlanCultures,
                RunState::Completed,
            ),
            run(
                v,
                "run-lactate",
                NodeKind::ExternalRequest,
                Msg::PlanLactate,
                RunState::Failed,
            ),
            antibiotics,
        ],
    );
    bundle.join = Some(JoinKind::Count(2));
    bundle.state = Some(RunState::Underway);
    let likely = group(v, "likely", NodeKind::Branch, Msg::PlanLikely, vec![bundle]);
    let mut otherwise = group(
        v,
        "otherwise",
        NodeKind::Branch,
        Msg::PlanOtherwise,
        vec![node(
            v,
            "rescreen",
            NodeKind::DecisionTask,
            Msg::PlanRescreen,
        )],
    );
    otherwise.state = Some(RunState::NotReached);
    let mut choice = group(
        v,
        "sepsis-likely",
        NodeKind::Choice,
        Msg::PlanSepsisLikely,
        vec![likely, otherwise],
    );
    choice.choice = Some(Choice {
        kind: ChoiceKind::Condition,
        overridable: false,
    });
    choice
}

/// The synthetic sepsis pathway as a running execution: the screen done,
/// the bundle under way with a failed request and an overdue step, the
/// branch not taken, the vital signs on their third pass, and the
/// nursing steps in every other state.
fn pathway(v: &Visit) -> PlanNode {
    let choice = sepsis_choice(v);
    let mut vitals = run(
        v,
        "run-vitals",
        NodeKind::Task,
        Msg::PlanVitals,
        RunState::Underway,
    );
    vitals.repeat = Some(repeat(v, RepeatKind::Iterations, Msg::PlanEvery15, Some(3)));
    let [nursing, further] = nursing(v);
    let mut bloods = run(
        v,
        "bloods",
        NodeKind::Task,
        Msg::PlanBloods,
        RunState::Planned,
    );
    bloods.member = Some(Member { place: 3, of: 12 });
    let fluids = run(
        v,
        "run-fluids",
        NodeKind::SubPlan,
        Msg::PlanStartFluids,
        RunState::Planned,
    );
    let mut labels = run(
        v,
        "run-labels",
        NodeKind::Task,
        Msg::PlanLabels,
        RunState::Completed,
    );
    labels.repeat = Some(repeat(v, RepeatKind::Instances, Msg::PlanPerTube, Some(6)));
    group(
        v,
        "pathway-steps",
        NodeKind::Sequential,
        Msg::PlanPathwaySteps,
        vec![
            run(
                v,
                "run-screen",
                NodeKind::DecisionTask,
                Msg::PlanScreen,
                RunState::Completed,
            ),
            choice,
            vitals,
            nursing,
            further,
            labels,
            bloods,
            fluids,
        ],
    )
}

/// The rule both graphs open: the notation, then the ten marks of an
/// execution with what each means.
fn rule(v: &Visit) -> Html {
    let state = |state, meaning| StateRule {
        state,
        meaning: v.tr(meaning),
    };
    rule_dialog(
        &v.locale,
        PlanRule {
            id: RULE.into(),
            states: vec![
                state(RunState::Planned, Msg::PlanRulePlanned),
                state(RunState::Available, Msg::PlanRuleAvailable),
                state(RunState::Underway, Msg::PlanRuleUnderway),
                state(RunState::Suspended, Msg::PlanRuleSuspended),
                state(RunState::Completed, Msg::PlanRuleCompleted),
                state(RunState::Cancelled, Msg::PlanRuleCancelled),
                state(RunState::Abandoned, Msg::PlanRuleAbandoned),
                state(RunState::Failed, Msg::PlanRuleFailed),
                state(RunState::EnteredInError, Msg::PlanRuleEnteredInError),
                state(RunState::NotReached, Msg::PlanRuleNotReached),
            ],
            note: v.tr(Msg::PlanRuleNote),
        },
    )
}

/// The synthetic admission work plan as a plan graph in its panel, the
/// sepsis pathway running in the next, and "How the plan is drawn".
pub(super) fn plan_graph_panel(v: &Visit) -> Html {
    let (fluids, ward) = others(v);
    let plan = |id: &str, name: Msg, root| PlanBox {
        id: id.to_owned(),
        name: v.tr(name),
        href: format!("#plan-{id}"),
        root,
    };
    let definition = plan_graph(
        &v.locale,
        &PlanGraph {
            id: String::from("work-plan"),
            label: v.tr(Msg::PlanGraphLabel),
            list_label: v.tr(Msg::PlanGraphList),
            plans: vec![
                plan("admission", Msg::PlanAdmission, admission(v)),
                plan("fluids", Msg::PlanFluids, fluids),
                plan("ward", Msg::PlanWard, ward),
            ],
        },
    );
    let running = plan_graph(
        &v.locale,
        &PlanGraph {
            id: String::from("run-plan"),
            label: v.tr(Msg::PlanRunLabel),
            list_label: v.tr(Msg::PlanRunList),
            plans: vec![plan("pathway", Msg::PlanPathway, pathway(v))],
        },
    );
    Html::join([
        titled_panel(
            v.tr(Msg::PlanGraphTitle),
            rule_button(&v.locale, RULE),
            definition,
        ),
        titled_panel(
            v.tr(Msg::PlanRunTitle),
            rule_button(&v.locale, RULE),
            running,
        ),
        rule(v),
    ])
}
