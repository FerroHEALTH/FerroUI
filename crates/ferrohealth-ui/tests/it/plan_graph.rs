// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The plan graph (K1): work plans in the Task Planning notation, with
//! every kind of step, group, badge, event, repeat and mark, an
//! execution's nine states, the references between plans, the list twin
//! and the rule dialog. The drawing names each reference for assistive
//! technology (WCAG 2.2 SC 1.1.1), every node and every mark says itself
//! in words (SC 1.4.1), and nothing is written as an inline style or
//! script, so a console keeps `style-src 'self'` and `script-src 'self'`.

use std::collections::BTreeMap;

use ferrohealth_ui::icon::Glyph;
use ferrohealth_ui::view::plan_graph::{
    Badge, BadgeRole, Choice, ChoiceKind, EventKind, Hold, JoinKind, Member, NodeKind, NodeLink,
    PlanBox, PlanGraph, PlanNode, PlanRule, Repeat, RepeatKind, RunState, StateRule, anchor,
    plan_graph, rule_dialog,
};

use crate::markup::{has, tags};
use crate::render::{en, html};

fn node(key: &str, kind: NodeKind, name: &str) -> PlanNode {
    PlanNode::new(key, kind, name)
}

fn running(mut node: PlanNode, state: RunState) -> PlanNode {
    node.state = Some(state);
    node
}

/// A synthetic work plan of three plans: the admission with every kind of
/// group and a sub-plan and a hand-off, a plan it runs and a plan it hands
/// off to, drawn with no execution.
fn work_plan() -> PlanGraph {
    let mut record = node("record", NodeKind::Task, "Record vital signs");
    record.definition = Some(NodeLink {
        label: String::from("vital-signs.v1"),
        href: String::from("/definitions/vital-signs"),
    });
    let mut allergies = node("allergies", NodeKind::Task, "Ask about allergies");
    allergies.discretionary = true;
    allergies.required = false;
    let mut checks = node("checks", NodeKind::Parallel, "Initial checks");
    checks.join = Some(JoinKind::Count(1));
    checks.children = vec![
        node("cultures", NodeKind::ExternalRequest, "Draw blood cultures"),
        node("screen", NodeKind::DecisionTask, "Sepsis screen"),
        allergies,
    ];
    let mut fluids = node("fluids-run", NodeKind::SubPlan, "Start fluids");
    fluids.target_plan = Some(String::from("fluids"));
    let mut high = node("high", NodeKind::Branch, "lactate >= 4 mmol/L");
    high.children = vec![fluids];
    let mut reassess = node("reassess", NodeKind::Task, "Reassess");
    reassess.repeat = Some(Repeat {
        kind: RepeatKind::Iterations,
        rule: String::from("every 3 h, at most 4 times"),
        count: None,
    });
    let mut stable = Badge::new(
        BadgeRole::Exit {
            interrupting: false,
        },
        "when stable",
    );
    stable.event = Some(EventKind::StateTrigger);
    stable.outcome = Some(String::from("cancelled"));
    reassess.badges = vec![stable];
    let mut low = node("low", NodeKind::Branch, "lactate < 4 mmol/L");
    low.children = vec![reassess];
    let mut choice = node("result", NodeKind::Choice, "Lactate result");
    choice.choice = Some(Choice {
        kind: ChoiceKind::Value,
        overridable: true,
    });
    choice.children = vec![high, low];
    let mut hand = node("hand", NodeKind::HandOff, "Hand off to the ward");
    hand.target_plan = Some(String::from("ward"));
    let mut book = node("book", NodeKind::SystemRequest, "Book a bed");
    book.badges = vec![Badge::new(BadgeRole::Confirm, "the booking")];
    let mut root = node("steps", NodeKind::Sequential, "Admission steps");
    root.children = vec![record, checks, choice, hand, book];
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

/// One plan of a sequence of `children`, for a test of their marks.
fn one_plan(children: Vec<PlanNode>) -> PlanGraph {
    let mut root = node("steps", NodeKind::Sequential, "Steps");
    root.children = children;
    PlanGraph {
        id: String::from("run"),
        label: String::from("A running plan"),
        list_label: String::from("A running plan, plan by plan"),
        plans: vec![PlanBox {
            id: String::from("main"),
            name: String::from("Main"),
            href: String::from("/plans/main"),
            root,
        }],
    }
}

/// The start tag of the drawn node whose key is `key`.
fn node_tag(shown: &str, key: &str) -> BTreeMap<String, String> {
    tags(shown, "g")
        .into_iter()
        .find(|g| g.get("data-key").map(String::as_str) == Some(key))
        .unwrap_or_else(|| panic!("no node {key}"))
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
        "Decision task",
        "Sub-plan",
        "Hand-off",
        "External request",
        "System request",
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
            &[
                ("role", "img"),
                ("aria-label", "Parallel: Initial checks. Join: 1 of 2.")
            ]
        ),
        "a node with no link is named by its kind, its name and its tags: {shown}"
    );
}

#[test]
fn a_step_shows_its_kind_by_its_icon_and_a_sub_plan_by_its_thick_edge() {
    let shown = html(plan_graph(&en(), &work_plan()));
    for glyph in [
        Glyph::USER,
        Glyph::SQUARE_CHECK,
        Glyph::SQUARE_PLUS,
        Glyph::ARROW_RIGHT,
        Glyph::MAIL,
        Glyph::COG,
    ] {
        let drawn = format!(
            "class=\"fui-icon fui-plangraph-glyph is-kind\">{}</svg>",
            glyph.markup()
        );
        assert!(shown.contains(&drawn), "{glyph:?} is drawn in the box");
    }
    assert!(
        node_tag(&shown, "fluids-run")
            .get("class")
            .is_some_and(|class| class.split(' ').any(|c| c == "is-sub-plan")),
        "a sub-plan is drawn with its thick edge"
    );
    assert!(has(
        &shown,
        "li",
        &[
            ("data-key", "fluids-run"),
            ("class", "fui-plangraph-item is-sub-plan")
        ]
    ));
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
                    "Sub-plan: Start fluids. Runs Fluid resuscitation."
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

/// The nine states and a branch not reached, each with the class of
/// its edge, its icon, its tone and its word.
const STATES: [(RunState, &str, Option<Glyph>, &str, &str); 10] = [
    (
        RunState::Planned,
        "planned",
        Some(Glyph::CIRCLE),
        "neutral",
        "Planned",
    ),
    (
        RunState::Available,
        "available",
        Some(Glyph::PLAY),
        "info",
        "Available",
    ),
    (
        RunState::Underway,
        "underway",
        Some(Glyph::CONTRAST),
        "warn",
        "Underway",
    ),
    (
        RunState::Suspended,
        "suspended",
        Some(Glyph::PAUSE),
        "neutral",
        "Suspended",
    ),
    (
        RunState::Completed,
        "completed",
        Some(Glyph::CHECK),
        "ok",
        "Completed",
    ),
    (
        RunState::Cancelled,
        "cancelled",
        Some(Glyph::BAN),
        "neutral",
        "Cancelled",
    ),
    (
        RunState::Abandoned,
        "abandoned",
        Some(Glyph::FLAG),
        "warn",
        "Abandoned",
    ),
    (
        RunState::Failed,
        "failed",
        Some(Glyph::CIRCLE_ALERT),
        "bad",
        "Failed",
    ),
    (
        RunState::EnteredInError,
        "entered-in-error",
        Some(Glyph::DELETE),
        "neutral",
        "Entered in error",
    ),
    (
        RunState::NotReached,
        "not-reached",
        None,
        "neutral",
        "Not reached",
    ),
];

#[test]
fn each_of_the_nine_states_has_its_own_edge_icon_tone_and_word() {
    let graph = one_plan(
        STATES
            .iter()
            .map(|(state, key, ..)| running(node(key, NodeKind::Task, key), *state))
            .collect(),
    );
    let shown = html(plan_graph(&en(), &graph));
    for (state, key, glyph, tone, word) in STATES {
        assert_eq!(glyph, state.glyph(), "{key}'s icon");
        assert_eq!(
            Some(&format!("fui-plangraph-node is-{key} fui-tone-{tone}")),
            node_tag(&shown, key).get("class"),
            "{key}'s edge and tone"
        );
        assert!(
            shown.contains(&format!("class=\"fui-plangraph-state\">{word}</text>")),
            "{word} is drawn"
        );
        assert!(
            shown.contains(&format!(
                "<span class=\"fui-plangraph-run is-{key} fui-tone-{tone}\">"
            )),
            "the twin draws {word} as its mark"
        );
        assert!(
            has(
                &shown,
                "g",
                &[
                    ("role", "img"),
                    ("aria-label", &format!("Task: {key}. {word}."))
                ]
            ),
            "the node says {word}"
        );
        if let Some(glyph) = glyph {
            assert!(
                shown.contains(&format!(
                    "class=\"fui-icon fui-plangraph-glyph is-state\">{}</svg>",
                    glyph.markup()
                )),
                "{glyph:?} marks {word}"
            );
        }
    }
    assert_eq!(
        9,
        shown.matches("fui-plangraph-glyph is-state").count(),
        "not reached draws no state icon"
    );
    assert_eq!(
        1,
        shown.matches("class=\"fui-plangraph-inner\"").count(),
        "a failed step has a double edge"
    );
    assert!(
        shown.contains("class=\"fui-plangraph-name is-struck\">entered-in-error</text>"),
        "an entry in error is struck through"
    );
}

#[test]
fn a_branch_the_choice_did_not_take_is_not_reached_down_to_its_steps() {
    let mut taken = node("taken", NodeKind::Branch, "likely");
    taken.children = vec![running(
        node("bundle", NodeKind::Task, "Bundle"),
        RunState::Completed,
    )];
    let mut other = running(
        node("other", NodeKind::Branch, "otherwise"),
        RunState::NotReached,
    );
    other.children = vec![node("rescreen", NodeKind::Task, "Re-screen")];
    let mut choice = node("pick", NodeKind::Choice, "Sepsis likely");
    choice.choice = Some(Choice {
        kind: ChoiceKind::Condition,
        overridable: false,
    });
    choice.children = vec![taken, other];
    let shown = html(plan_graph(&en(), &one_plan(vec![choice])));
    assert_eq!(
        Some(&String::from(
            "fui-plangraph-node is-not-reached fui-tone-neutral"
        )),
        node_tag(&shown, "rescreen").get("class"),
        "a step with no state under a branch not reached is not reached"
    );
    assert!(has(
        &shown,
        "g",
        &[
            ("role", "img"),
            ("aria-label", "Task: Re-screen. Not reached.")
        ]
    ));
    assert!(
        has(
            &shown,
            "li",
            &[
                ("data-key", "rescreen"),
                (
                    "class",
                    "fui-plangraph-item is-not-reached fui-tone-neutral"
                )
            ]
        ),
        "{shown}"
    );
    assert_eq!(
        2,
        shown.matches("fui-plangraph-step is-muted").count(),
        "the lines into the branch not reached are muted"
    );
    assert!(shown.contains(">By condition</text>"));
}

#[test]
fn tags_say_optional_discretionary_the_join_and_how_a_choice_picks() {
    let shown = html(plan_graph(&en(), &work_plan()));
    assert!(
        shown.contains("class=\"fui-plangraph-tags\">Optional \u{b7} Discretionary</text>"),
        "{shown}"
    );
    assert!(shown.contains("class=\"fui-plangraph-tags\">Join: 1 of 2</text>"));
    assert!(shown.contains("class=\"fui-plangraph-tags\">By value \u{b7} Override</text>"));
    for tag in [
        "Optional",
        "Discretionary",
        "Join: 1 of 2",
        "By value",
        "Override",
    ] {
        assert!(
            shown.contains(&format!("<span class=\"fui-plangraph-tag\">{tag}</span>")),
            "the twin tags {tag}"
        );
    }
    assert!(
        node_tag(&shown, "allergies")
            .get("class")
            .is_some_and(|class| class.contains("is-discretionary")),
        "a discretionary item is dashed"
    );
    assert!(shown.contains("class=\"fui-plangraph-step is-discretionary\""));
    for (join, tag) in [(JoinKind::All, "Join: all"), (JoinKind::Any, "Join: any")] {
        let mut graph = work_plan();
        graph.plans[0].root.children[1].join = Some(join);
        let drawn = html(plan_graph(&en(), &graph));
        assert!(drawn.contains(&format!(">{tag}</text>")), "{tag}");
    }
    for (kind, tag) in [
        (ChoiceKind::Condition, "By condition"),
        (ChoiceKind::Event, "First event"),
        (ChoiceKind::Performer, "By performer"),
    ] {
        let mut graph = work_plan();
        graph.plans[0].root.children[2].choice = Some(Choice {
            kind,
            overridable: false,
        });
        let drawn = html(plan_graph(&en(), &graph));
        assert!(drawn.contains(&format!(">{tag}</text>")), "{tag}");
        assert!(!drawn.contains("Override"), "no override unless allowed");
    }
}

#[test]
fn a_badge_sits_where_its_role_says_and_says_itself_as_a_line() {
    let mut start = Badge::new(BadgeRole::Start, "the patient arrives");
    start.event = Some(EventKind::Notification);
    let confirm = Badge::new(BadgeRole::Confirm, "the start");
    let due = Badge::new(BadgeRole::Due { overdue: false }, "1 h after it is reached");
    let mut exit = Badge::new(
        BadgeRole::Exit { interrupting: true },
        "sepsis is ruled out",
    );
    exit.outcome = Some(String::from("cancelled"));
    let mut timeout = Badge::new(BadgeRole::Timeout, "after 4 h");
    timeout.outcome = Some(String::from("notify"));
    let mut step = node("bolus", NodeKind::Task, "Fluid bolus");
    step.badges = vec![start, confirm, due, exit, timeout];
    let shown = html(plan_graph(&en(), &one_plan(vec![step])));
    let circles: Vec<(String, String)> = tags(&shown, "circle")
        .into_iter()
        .filter(|circle| circle.get("r").map(String::as_str) == Some("10"))
        .map(|circle| (circle["cx"].clone(), circle["cy"].clone()))
        .collect();
    assert_eq!(5, circles.len(), "{circles:?}");
    let bottom = circles[3].1.clone();
    assert_eq!(
        vec![
            (String::from("22.0"), String::from("0.0")),
            (String::from("116.0"), String::from("0.0")),
            (String::from("210.0"), String::from("0.0")),
            (String::from("22.0"), bottom.clone()),
            (String::from("48.0"), bottom.clone()),
        ],
        circles,
        "start top left, confirm top middle, due top right, the ends on the bottom"
    );
    assert_ne!("0.0", bottom, "the ends sit on the bottom edge");
    for class in [
        "fui-plangraph-badge is-start",
        "fui-plangraph-badge is-confirm",
        "fui-plangraph-badge is-due",
        "fui-plangraph-badge is-exit is-interrupting",
        "fui-plangraph-badge is-timeout",
    ] {
        assert!(has(&shown, "g", &[("class", class)]), "{class}");
    }
    for glyph in [
        Glyph::BELL,
        Glyph::HAND,
        Glyph::ALARM_CLOCK,
        Glyph::X,
        Glyph::TIMER_OFF,
    ] {
        assert!(
            shown.contains(&format!(
                "fui-plangraph-glyph\">{}</svg></g>",
                glyph.markup()
            )),
            "{glyph:?}: an event's icon, else the role's"
        );
    }
    for line in [
        "Starts: the patient arrives (notification)",
        "A person confirms: the start",
        "Due: 1 h after it is reached",
        "Interrupting exit: sepsis is ruled out, then cancelled",
        "Timeout: after 4 h, then notify",
    ] {
        let role = line.split(':').next().unwrap_or_default();
        assert!(
            shown.contains(&format!("class=\"fui-plangraph-quiet\">{role}:")),
            "the drawing opens a row with {role}: {shown}"
        );
        assert!(
            shown.contains(&format!("</svg>{line}</p>")),
            "the twin says {line}"
        );
    }
    assert!(
        has(
            &shown,
            "g",
            &[(
                "aria-label",
                "Task: Fluid bolus. Starts: the patient arrives (notification). A person confirms: the start. Due: 1 h after it is reached. Interrupting exit: sepsis is ruled out, then cancelled. Timeout: after 4 h, then notify."
            )]
        ),
        "every badge is in the node's name: {shown}"
    );
}

#[test]
fn an_exit_that_does_not_interrupt_is_dashed_and_an_overdue_due_badge_says_so() {
    let mut late = running(
        node("abx", NodeKind::Task, "Antibiotics"),
        RunState::Underway,
    );
    late.badges = vec![
        Badge::new(BadgeRole::Due { overdue: true }, "1 h after it is reached"),
        Badge::new(
            BadgeRole::Exit {
                interrupting: false,
            },
            "the patient leaves",
        ),
    ];
    let shown = html(plan_graph(&en(), &one_plan(vec![late])));
    assert!(has(
        &shown,
        "g",
        &[("class", "fui-plangraph-badge is-due is-overdue")]
    ));
    assert!(has(
        &shown,
        "g",
        &[("class", "fui-plangraph-badge is-exit")]
    ));
    assert!(
        shown.contains("class=\"fui-plangraph-quiet is-overdue\">overdue</text>"),
        "{shown}"
    );
    assert!(shown.contains("Due: 1 h after it is reached, overdue</p>"));
    assert!(shown.contains("<p class=\"fui-plangraph-line is-overdue\">"));
    assert!(shown.contains("Exit, not interrupting: the patient leaves"));
}

#[test]
fn every_event_kind_draws_its_own_icon_in_the_badge() {
    let events = [
        (EventKind::Timeline, Glyph::MILESTONE, "timeline"),
        (EventKind::Clock, Glyph::CLOCK, "clock time"),
        (EventKind::Duration, Glyph::HOURGLASS, "duration"),
        (EventKind::RelatedTiming, Glyph::LINK, "related timing"),
        (EventKind::Appointment, Glyph::CALENDAR, "appointment"),
        (EventKind::StateTrigger, Glyph::ZAP, "state trigger"),
        (EventKind::Notification, Glyph::BELL, "notification"),
        (EventKind::ItemEvent, Glyph::WORKFLOW, "item event"),
    ];
    let mut step = node("wait", NodeKind::Task, "Wait");
    step.badges = events
        .iter()
        .map(|(event, ..)| {
            let mut badge = Badge::new(BadgeRole::Start, "it occurs");
            badge.event = Some(*event);
            badge
        })
        .collect();
    let shown = html(plan_graph(&en(), &one_plan(vec![step])));
    for (_, glyph, word) in events {
        assert!(
            shown.contains(&format!(
                "fui-plangraph-glyph\">{}</svg></g>",
                glyph.markup()
            )),
            "{word}'s icon is in its badge"
        );
        assert!(
            shown.contains(&format!("Starts: it occurs ({word})")),
            "{word} is said"
        );
    }
}

#[test]
fn a_repeat_stacks_one_edge_for_passes_and_two_for_instances_with_its_count() {
    let mut again = node("vitals", NodeKind::Task, "Vital signs");
    again.repeat = Some(Repeat {
        kind: RepeatKind::Iterations,
        rule: String::from("every 15 min, 4 times"),
        count: Some(3),
    });
    let mut many = node("label", NodeKind::Task, "Label specimen");
    many.repeat = Some(Repeat {
        kind: RepeatKind::Instances,
        rule: String::from("one per tube"),
        count: Some(6),
    });
    let mut one = node("one", NodeKind::Task, "One tube");
    one.repeat = Some(Repeat {
        kind: RepeatKind::Instances,
        rule: String::from("one per tube"),
        count: Some(1),
    });
    let shown = html(plan_graph(&en(), &one_plan(vec![again, many, one])));
    assert_eq!(
        5,
        shown.matches("class=\"fui-plangraph-stack\"").count(),
        "one edge for passes, two for each multi-instance step"
    );
    for line in [
        "Repeats: every 15 min, 4 times, pass 3",
        "Instances: one per tube, 6 instances",
        "Instances: one per tube, 1 instance",
    ] {
        assert!(shown.contains(line), "{line}: {shown}");
    }
    assert!(has(
        &shown,
        "li",
        &[
            ("data-key", "vitals"),
            ("class", "fui-plangraph-item is-repeated")
        ]
    ));
    assert!(has(
        &shown,
        "li",
        &[
            ("data-key", "label"),
            ("class", "fui-plangraph-item is-instances")
        ]
    ));
}

#[test]
fn a_proposal_a_hold_and_a_members_place_each_say_so_in_words() {
    let mut escalate = running(
        node("escalate", NodeKind::HandOff, "Escalate to ICU"),
        RunState::Available,
    );
    escalate.proposed = true;
    let mut bolus = running(
        node("bolus", NodeKind::Task, "Fluid bolus"),
        RunState::Underway,
    );
    bolus.hold = Some(Hold {
        until: Some(String::from("10:15")),
    });
    let mut line = running(
        node("line", NodeKind::Task, "Arterial line"),
        RunState::Suspended,
    );
    line.hold = Some(Hold { until: None });
    let mut bloods = node("bloods", NodeKind::Task, "Bloods");
    bloods.member = Some(Member { place: 3, of: 12 });
    let shown = html(plan_graph(
        &en(),
        &one_plan(vec![escalate, bolus, line, bloods]),
    ));
    assert_eq!(
        Some(&String::from(
            "fui-plangraph-node is-available fui-tone-info is-proposed"
        )),
        node_tag(&shown, "escalate").get("class")
    );
    for (line, class) in [
        ("Waits for confirmation", " is-pending"),
        ("Held until 10:15", " is-pending"),
        ("Held until acknowledged", " is-pending"),
        ("Member 3 of 12", ""),
    ] {
        assert!(
            shown.contains(&format!(
                "class=\"fui-plangraph-quiet{class}\">{line}</text>"
            )),
            "{line}: {shown}"
        );
    }
    assert!(
        has(
            &shown,
            "pattern",
            &[("id", "run-held"), ("patternUnits", "userSpaceOnUse")]
        ),
        "a hold's stripes are drawn once: {shown}"
    );
    assert_eq!(
        2,
        shown.matches("fill=\"url(#run-held)\"").count(),
        "each held step is striped"
    );
    assert!(has(
        &shown,
        "li",
        &[
            ("data-key", "bolus"),
            (
                "class",
                "fui-plangraph-item is-underway fui-tone-warn is-held"
            )
        ]
    ));
    assert!(has(
        &shown,
        "g",
        &[(
            "aria-label",
            "Hand-off: Escalate to ICU. Available. Waits for confirmation."
        )]
    ));
    let quiet = html(plan_graph(&en(), &work_plan()));
    assert!(!quiet.contains("<pattern"), "no stripes without a hold");
}

#[test]
fn a_definition_is_a_link_and_a_long_line_breaks_between_words() {
    let shown = html(plan_graph(&en(), &work_plan()));
    assert!(
        has(
            &shown,
            "a",
            &[
                ("href", "/definitions/vital-signs"),
                (
                    "aria-label",
                    "Task: Record vital signs. Definition: vital-signs.v1."
                ),
            ]
        ),
        "a node with a definition is a link to it: {shown}"
    );
    assert!(
        shown.contains("</svg>Repeats: every 3 h, at most 4 times</p>"),
        "the twin says the whole repeat"
    );
    let rows: Vec<&str> = shown
        .split("class=\"fui-plangraph-quiet\">")
        .skip(1)
        .filter_map(|rest| rest.split("</text>").next())
        .collect();
    assert!(
        rows.iter()
            .any(|row| row.starts_with("Exit, not interrupting:"))
            && rows.iter().any(|row| row.ends_with("cancelled")),
        "a line too long for its card breaks between words: {rows:?}"
    );
}

#[test]
fn groups_join_in_order_side_by_side_and_by_a_choice_and_the_twin_nests_lists() {
    let shown = html(plan_graph(&en(), &work_plan()));
    assert_eq!(
        4,
        shown.matches("class=\"fui-plangraph-head\"").count(),
        "four arrows join the five steps"
    );
    assert_eq!(
        4,
        shown.matches("fui-plangraph-bar is-parallel").count(),
        "a parallel group runs between two double bars"
    );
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
    graph.plans[0].root.badges = vec![Badge::new(BadgeRole::Start, "<i>now</i>")];
    let shown = html(plan_graph(&en(), &graph));
    assert!(!shown.contains("<b>"), "{shown}");
    assert!(!shown.contains("<i>"), "{shown}");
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
fn the_rule_explains_the_notation_then_the_consoles_states() {
    let dialog = html(rule_dialog(
        &en(),
        PlanRule {
            id: "plan-rule".into(),
            states: vec![StateRule {
                state: RunState::Underway,
                meaning: String::from("the work has started <now>"),
            }],
            note: String::from("A node opens its definition."),
        },
    ));
    assert!(has(&dialog, "dialog", &[("id", "plan-rule")]), "{dialog}");
    assert!(dialog.contains("How the plan is drawn</h2>"), "{dialog}");
    for heading in [
        "Groups and edges",
        "Steps",
        "Badges on the edge",
        "Events in a badge",
        "Other marks",
        "States",
    ] {
        assert!(
            dialog.contains(&format!(
                "<h3 class=\"fui-plangraph-rule-head\">{heading}</h3>"
            )),
            "{heading}"
        );
    }
    for word in [
        "Sequential",
        "Parallel",
        "Choice",
        "Discretionary",
        "Sub-plan",
        "Hand-off",
        "Task",
        "Decision task",
        "External request",
        "System request",
        "timeline",
        "item event",
    ] {
        assert!(
            dialog.contains(&format!("<strong>{word}</strong>")),
            "{word}"
        );
    }
    for line in [
        "Top left: what must hold or happen before it starts",
        "Top middle: a person confirms",
        "Top right: when it is due",
        "Bottom: an exit",
        "Bottom: a timeout",
        "Repeats: one stacked edge",
        "Instances: two stacked edges",
        "Optional: its group can complete without it",
        "Waits for confirmation",
        "Held: striped",
        "Member: on a plan for a group",
    ] {
        assert!(dialog.contains(line), "{line}: {dialog}");
    }
    assert!(dialog.contains("<span class=\"fui-plangraph-run is-underway fui-tone-warn\">"));
    assert!(
        dialog.contains("the work has started &#60;now&#62;"),
        "{dialog}"
    );
    assert!(dialog.contains("A node opens its definition."));
}
