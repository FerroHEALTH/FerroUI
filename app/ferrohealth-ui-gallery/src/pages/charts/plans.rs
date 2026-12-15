// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The charts page's plan graph: a synthetic admission work plan of three
//! plans, with every kind of node, a sub-plan and a hand-off between the
//! plans, a discretionary item, repeat and exit conditions and every state
//! mark, and its "How the plan is drawn".

use ferrohealth_ui::html::Html;
use ferrohealth_ui::view::flow::rule_button;
use ferrohealth_ui::view::plan_graph::{
    NodeKind, NodeLink, NodeState, PlanBox, PlanGraph, PlanNode, PlanRule, StateRule, plan_graph,
    rule_dialog,
};
use ferrohealth_ui::view::state::Mark;
use ferrohealth_ui::view::surface::titled_panel;

use crate::locale::Msg;
use crate::visit::Visit;

/// A node `key` of `kind` named by `name`, in the state `state` when it
/// has one.
fn node(v: &Visit, key: &str, kind: NodeKind, name: Msg, state: Option<(Mark, Msg)>) -> PlanNode {
    let mut node = PlanNode::new(key, kind, v.tr(name));
    node.state = state.map(|(mark, word)| NodeState {
        mark,
        word: v.tr(word).into(),
    });
    node
}

/// A group `key` of `kind` named by `name`, holding `children`.
fn group(v: &Visit, key: &str, kind: NodeKind, name: Msg, children: Vec<PlanNode>) -> PlanNode {
    let mut group = node(v, key, kind, name, None);
    group.children = children;
    group
}

/// The admission plan: its vital signs, the checks side by side, the
/// choice on the lactate and the hand-off to the ward.
fn admission(v: &Visit) -> PlanNode {
    let mut vitals = node(
        v,
        "vitals",
        NodeKind::Task,
        Msg::PlanVitals,
        Some((Mark::Ok, Msg::PlanDone)),
    );
    vitals.definition = Some(NodeLink {
        label: v.tr(Msg::PlanVitalSigns),
        href: String::from("#definition-vitals"),
    });
    let mut allergies = node(
        v,
        "allergies",
        NodeKind::Task,
        Msg::PlanAllergies,
        Some((Mark::Off, Msg::PlanNotChosen)),
    );
    allergies.discretionary = true;
    let checks = group(
        v,
        "checks",
        NodeKind::Parallel,
        Msg::PlanInitialChecks,
        vec![
            node(
                v,
                "cultures",
                NodeKind::Task,
                Msg::PlanCultures,
                Some((Mark::Ok, Msg::PlanDone)),
            ),
            node(
                v,
                "lactate",
                NodeKind::Task,
                Msg::PlanLactate,
                Some((Mark::Warn, Msg::PlanOverdue)),
            ),
            allergies,
        ],
    );
    let mut fluids = node(
        v,
        "start-fluids",
        NodeKind::SubPlan,
        Msg::PlanStartFluids,
        Some((Mark::Neutral, Msg::PlanWaiting)),
    );
    fluids.target_plan = Some(String::from("fluids"));
    let mut reassess = node(v, "reassess", NodeKind::Task, Msg::PlanReassess, None);
    reassess.repeat = Some(v.tr(Msg::PlanReassessRepeat));
    reassess.exit = Some(v.tr(Msg::PlanStable));
    let choice = group(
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
    let mut hand = node(
        v,
        "hand-off",
        NodeKind::HandOff,
        Msg::PlanHandOff,
        Some((Mark::Bad, Msg::PlanFailed)),
    );
    hand.target_plan = Some(String::from("ward"));
    group(
        v,
        "admission-steps",
        NodeKind::Sequential,
        Msg::PlanAdmissionSteps,
        vec![vitals, checks, choice, hand],
    )
}

/// The fluid plan the admission runs, and the ward plan it hands off to.
fn others(v: &Visit) -> (PlanNode, PlanNode) {
    let mut pressure = node(v, "pressure", NodeKind::Task, Msg::PlanBloodPressure, None);
    pressure.repeat = Some(v.tr(Msg::PlanEvery4H));
    let fluids = group(
        v,
        "fluid-steps",
        NodeKind::Sequential,
        Msg::PlanFluidSteps,
        vec![
            node(v, "give", NodeKind::Task, Msg::PlanGiveFluids, None),
            pressure,
        ],
    );
    let mut round = node(v, "round", NodeKind::Task, Msg::PlanObservation, None);
    round.repeat = Some(v.tr(Msg::PlanEvery4H));
    round.exit = Some(v.tr(Msg::PlanDischarge));
    let ward = group(
        v,
        "ward-steps",
        NodeKind::Sequential,
        Msg::PlanWardSteps,
        vec![round],
    );
    (fluids, ward)
}

/// The synthetic admission work plan as a plan graph in its panel, with
/// "How the plan is drawn".
pub(super) fn plan_graph_panel(v: &Visit) -> Html {
    let (fluids, ward) = others(v);
    let plan = |id: &str, name: Msg, root| PlanBox {
        id: id.to_owned(),
        name: v.tr(name),
        href: format!("#plan-{id}"),
        root,
    };
    let drawn = plan_graph(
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
    let rule = |mark, word, meaning| StateRule {
        mark,
        word: v.tr(word).into(),
        meaning: v.tr(meaning),
    };
    let help = rule_dialog(
        &v.locale,
        PlanRule {
            id: "plan-rule".into(),
            states: vec![
                rule(Mark::Ok, Msg::PlanDone, Msg::PlanRuleDone),
                rule(Mark::Warn, Msg::PlanOverdue, Msg::PlanRuleOverdue),
                rule(Mark::Bad, Msg::PlanFailed, Msg::PlanRuleFailed),
                rule(Mark::Neutral, Msg::PlanWaiting, Msg::PlanRuleWaiting),
                rule(Mark::Off, Msg::PlanNotChosen, Msg::PlanRuleNotChosen),
            ],
            note: v.tr(Msg::PlanRuleNote),
        },
    );
    Html::join([
        titled_panel(
            v.tr(Msg::PlanGraphTitle),
            rule_button(&v.locale, "plan-rule"),
            drawn,
        ),
        help,
    ])
}
