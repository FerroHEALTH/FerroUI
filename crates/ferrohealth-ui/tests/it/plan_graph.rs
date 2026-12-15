// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The plan graph (K1): plans as boxed trees with every kind of node, the
//! references between plans, an execution's F12 states, the list twin and
//! the rule dialog. The drawing names each reference for assistive
//! technology (WCAG 2.2 SC 1.1.1), every node says its kind and its state
//! in words (SC 1.4.1), and nothing is written as an inline style or
//! script, so a console keeps `style-src 'self'` and `script-src 'self'`.

use ferrohealth_ui::view::plan_graph::{
    NodeKind, NodeLink, NodeState, PlanBox, PlanGraph, PlanNode, PlanRule, StateRule, anchor,
    plan_graph, rule_dialog,
};
use ferrohealth_ui::view::state::Mark;

use crate::markup::{has, tags};
use crate::render::{en, html};

fn node(key: &str, kind: NodeKind, name: &str) -> PlanNode {
    PlanNode::new(key, kind, name)
}

fn marked(mut node: PlanNode, mark: Mark, word: &str) -> PlanNode {
    node.state = Some(NodeState {
        mark,
        word: word.into(),
    });
    node
}

/// A synthetic work plan of three plans: the admission with every kind of
/// node and every state mark, a sub-plan it runs and a plan it hands off
/// to.
fn work_plan() -> PlanGraph {
    let mut record = marked(
        node("record", NodeKind::Task, "Record vital signs"),
        Mark::Ok,
        "Done",
    );
    record.definition = Some(NodeLink {
        label: String::from("vital-signs.v1"),
        href: String::from("/definitions/vital-signs"),
    });
    let mut allergies = marked(
        node("allergies", NodeKind::Task, "Ask about allergies"),
        Mark::Off,
        "Not chosen",
    );
    allergies.discretionary = true;
    let mut checks = node("checks", NodeKind::Parallel, "Initial checks");
    checks.children = vec![
        marked(
            node("cultures", NodeKind::Task, "Draw blood cultures"),
            Mark::Warn,
            "Overdue",
        ),
        allergies,
    ];
    let mut fluids = marked(
        node("fluids-run", NodeKind::SubPlan, "Start fluids"),
        Mark::Neutral,
        "Waiting",
    );
    fluids.target_plan = Some(String::from("fluids"));
    let mut high = node("high", NodeKind::Branch, "lactate >= 4 mmol/L");
    high.children = vec![fluids];
    let mut reassess = node("reassess", NodeKind::Task, "Reassess");
    reassess.repeat = Some(String::from("every 3 h, at most 4 times"));
    reassess.exit = Some(String::from("when stable"));
    let mut low = node("low", NodeKind::Branch, "lactate < 4 mmol/L");
    low.children = vec![reassess];
    let mut choice = node("result", NodeKind::Choice, "Lactate result");
    choice.children = vec![high, low];
    let mut hand = marked(
        node("hand", NodeKind::HandOff, "Hand off to the ward"),
        Mark::Bad,
        "Failed",
    );
    hand.target_plan = Some(String::from("ward"));
    let mut root = node("steps", NodeKind::Sequential, "Admission steps");
    root.children = vec![record, checks, choice, hand];
    let plan = |id: &str, name: &str, root| PlanBox {
        id: id.to_owned(),
        name: name.to_owned(),
        href: format!("/plans/{id}"),
        root,
    };
    PlanGraph {
        id: String::from("work"),
        label: String::from("The admission work plan"),
        list_label: String::from("The admission work plan, plan by plan"),
        plans: vec![
            plan("admission", "Admission", root),
            plan(
                "fluids",
                "Fluid resuscitation",
                node("give", NodeKind::Task, "Give fluids"),
            ),
            plan(
                "ward",
                "Ward care",
                node("round", NodeKind::Task, "Ward round"),
            ),
        ],
    }
}

#[test]
fn every_kind_of_node_says_its_kind_in_words_on_the_drawing_and_in_the_twin() {
    let shown = html(plan_graph(&en(), &work_plan()));
    for word in [
        "Sequential",
        "Parallel",
        "Choice",
        "Branch",
        "Task",
        "Sub-plan",
        "Hand-off",
    ] {
        assert!(
            shown.contains(&format!("class=\"fui-plangraph-kind\">{word}</text>")),
            "the drawing says {word}: {shown}"
        );
        assert!(
            shown.contains(&format!("<span class=\"fui-plangraph-kind\">{word}</span>")),
            "the twin says {word}"
        );
    }
    assert!(
        has(
            &shown,
            "g",
            &[("role", "img"), ("aria-label", "Parallel: Initial checks.")]
        ),
        "a node with no link is named by its kind and name: {shown}"
    );
}

#[test]
fn the_drawing_is_an_image_whose_description_names_each_reference() {
    let shown = html(plan_graph(&en(), &work_plan()));
    assert!(
        has(
            &shown,
            "svg",
            &[
                ("role", "img"),
                ("aria-labelledby", "work-title work-desc"),
                ("class", "fui-plangraph-svg"),
            ]
        ),
        "{shown}"
    );
    assert!(shown.contains("<title id=\"work-title\">The admission work plan</title>"));
    assert!(
        shown.contains(
            "<desc id=\"work-desc\">Start fluids in Admission runs Fluid resuscitation. Hand off to the ward in Admission hands off to Ward care.</desc>"
        ),
        "{shown}"
    );
    assert_eq!(1, shown.matches("class=\"fui-plangraph-ref\"").count());
    assert_eq!(
        1,
        shown
            .matches("class=\"fui-plangraph-ref is-hand-off\"")
            .count()
    );
    let mut alone = work_plan();
    alone.plans.truncate(1);
    alone.plans[0].root.children.truncate(2);
    let quiet = html(plan_graph(&en(), &alone));
    assert!(quiet.contains("<desc id=\"work-desc\">No plan refers to another.</desc>"));
    assert!(!quiet.contains("fui-plangraph-ref"), "{quiet}");
}

#[test]
fn a_reference_is_a_link_to_the_plan_it_names_in_the_drawing_and_in_the_twin() {
    let shown = html(plan_graph(&en(), &work_plan()));
    assert_eq!("work-fluids", anchor("work", "fluids"));
    assert!(
        has(
            &shown,
            "a",
            &[
                ("href", "#work-fluids-box"),
                ("class", "fui-plangraph-link"),
                (
                    "aria-label",
                    "Sub-plan: Start fluids. Waiting. Runs Fluid resuscitation."
                ),
            ]
        ),
        "{shown}"
    );
    assert!(has(&shown, "g", &[("id", "work-fluids-box")]));
    assert!(has(
        &shown,
        "li",
        &[("id", "work-fluids"), ("class", "fui-plangraph-entry")]
    ));
    assert!(
        shown.contains(
            "<p class=\"fui-plangraph-line\">Runs <a href=\"#work-fluids\">Fluid resuscitation</a></p>"
        ),
        "{shown}"
    );
    assert!(shown.contains(
        "<p class=\"fui-plangraph-line\">Hands off to <a href=\"#work-ward\">Ward care</a></p>"
    ));
    assert!(has(
        &shown,
        "a",
        &[("href", "/plans/ward"), ("aria-label", "Ward care")]
    ));
}

#[test]
fn a_reference_to_a_plan_the_graph_does_not_hold_names_it_and_draws_no_arrow() {
    let mut graph = work_plan();
    graph.plans.truncate(2);
    let shown = html(plan_graph(&en(), &graph));
    assert_eq!(0, shown.matches("fui-plangraph-ref is-hand-off").count());
    assert!(
        shown.contains("<p class=\"fui-plangraph-line\">Hands off to ward</p>"),
        "{shown}"
    );
    assert!(shown.contains(">Hands off to ward</text>"), "{shown}");
}

#[test]
fn every_state_is_a_shape_a_colour_and_a_word_on_each_node() {
    let shown = html(plan_graph(&en(), &work_plan()));
    for (shape, word) in [
        (
            "<circle cx=\"15\" cy=\"49\" r=\"4\" class=\"fui-tdot fui-tone-ok\">",
            "Done",
        ),
        ("class=\"fui-tdot fui-tone-warn\"", "Overdue"),
        ("class=\"fui-tdot fui-tdot-cross fui-tone-bad\"", "Failed"),
        ("class=\"fui-tdot fui-tdot-ring\"", "Waiting"),
    ] {
        assert!(shown.contains(shape), "{word}'s shape: {shown}");
        assert!(
            shown.contains(&format!("class=\"fui-plangraph-state\">{word}</text>")),
            "{word} is drawn"
        );
        assert!(
            shown.contains(&format!("aria-hidden=\"true\"></span>{word}</span>")),
            "the twin draws {word} as F12"
        );
    }
    assert!(
        shown.contains("class=\"fui-plangraph-state is-muted\">Not chosen</text>"),
        "an off state's word is muted"
    );
    assert!(has(
        &shown,
        "g",
        &[
            ("data-key", "record"),
            ("class", "fui-plangraph-node fui-tone-ok")
        ]
    ));
}

#[test]
fn a_discretionary_item_is_dashed_and_says_so_and_conditions_are_quiet_lines() {
    let shown = html(plan_graph(&en(), &work_plan()));
    assert!(shown.contains("class=\"fui-plangraph-box is-discretionary\""));
    assert!(shown.contains("class=\"fui-plangraph-step is-discretionary\""));
    assert!(shown.contains("class=\"fui-plangraph-quiet\">Discretionary</text>"));
    assert!(shown.contains("<span class=\"fui-plangraph-tag\">Discretionary</span>"));
    assert!(has(
        &shown,
        "li",
        &[
            ("data-key", "allergies"),
            ("class", "fui-plangraph-item is-discretionary")
        ]
    ));
    for line in ["Repeat: every 3 h, at most 4 times", "Exit: when stable"] {
        assert!(shown.contains(&format!("<p class=\"fui-plangraph-line\">{line}</p>")));
    }
    for row in ["Repeat: every 3 h, at most 4", "times", "Exit: when stable"] {
        assert!(
            shown.contains(&format!("class=\"fui-plangraph-quiet\">{row}</text>")),
            "a line too long for its card breaks between words, {row}: {shown}"
        );
    }
    assert!(
        has(
            &shown,
            "a",
            &[
                ("href", "/definitions/vital-signs"),
                (
                    "aria-label",
                    "Task: Record vital signs. Done. Definition: vital-signs.v1."
                ),
            ]
        ),
        "a node with a definition is a link to it: {shown}"
    );
}

#[test]
fn groups_join_in_order_side_by_side_and_by_a_choice_and_the_twin_nests_lists() {
    let shown = html(plan_graph(&en(), &work_plan()));
    assert_eq!(
        3,
        shown.matches("class=\"fui-plangraph-head\"").count(),
        "three arrows join the four steps"
    );
    assert_eq!(2, shown.matches("fui-plangraph-bar is-parallel").count());
    assert_eq!(1, shown.matches("class=\"fui-plangraph-decision\"").count());
    assert!(has(
        &shown,
        "ol",
        &[
            ("aria-label", "The admission work plan, plan by plan"),
            ("class", "fui-plangraph-list")
        ]
    ));
    assert_eq!(
        3,
        shown.matches("<ol class=\"fui-plangraph-items\">").count(),
        "the sequence and each branch list their items in order"
    );
    assert_eq!(
        5,
        shown.matches("<ul class=\"fui-plangraph-items\">").count(),
        "three plans' roots, the parallel group and the choice"
    );
}

#[test]
fn every_text_is_escaped_and_nothing_is_an_inline_style_or_script() {
    let mut graph = work_plan();
    graph.label = String::from("<plan>");
    graph.plans[1].name = String::from("Fluids & <more>");
    graph.plans[0].root.name = String::from("<b>steps</b>");
    let shown = html(plan_graph(&en(), &graph));
    assert!(!shown.contains("<b>"), "{shown}");
    assert!(!shown.contains("<more>"));
    assert!(shown.contains("Fluids &#38; &#60;more&#62;"));
    assert!(!shown.contains("style="), "no inline style");
    assert!(!shown.contains("<style"), "no style element");
    assert!(!shown.contains("<script"), "no script");
    assert!(
        tags(&shown, "a")
            .iter()
            .all(|a| a.keys().all(|name| !name.starts_with("on"))),
        "no handler"
    );
    assert!(
        has(
            &shown,
            "section",
            &[("aria-label", "&#60;plan&#62;"), ("tabindex", "0")]
        ),
        "the canvas is a named scroll box the keyboard reaches"
    );
}

#[test]
fn the_rule_explains_each_join_and_edge_then_the_consoles_states() {
    let dialog = html(rule_dialog(
        &en(),
        PlanRule {
            id: "plan-rule".into(),
            states: vec![StateRule {
                mark: Mark::Warn,
                word: "Overdue".into(),
                meaning: String::from("its time passed <late>"),
            }],
            note: String::from("A node opens its definition."),
        },
    ));
    assert!(has(&dialog, "dialog", &[("id", "plan-rule")]), "{dialog}");
    assert!(dialog.contains("How the plan is drawn</h2>"), "{dialog}");
    for word in [
        "Sequential",
        "Parallel",
        "Choice",
        "Discretionary",
        "Sub-plan",
        "Hand-off",
    ] {
        assert!(
            dialog.contains(&format!("<strong>{word}</strong>")),
            "{word}"
        );
    }
    assert!(dialog.contains("fui-state fui-tone-warn"));
    assert!(
        dialog.contains("its time passed &#60;late&#62;"),
        "{dialog}"
    );
    assert!(dialog.contains("A node opens its definition."));
}
