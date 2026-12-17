// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The plan graph (K1): work plans drawn in a Task Planning notation, as a
//! definition alone or with an execution's states over it, with its list
//! twin.
//!
//! Each plan is a box holding its tree. A sequential group stacks its
//! items in order, joined by arrows; a parallel group sets them side by
//! side between double bars and says its join; a choice sets its branches
//! side by side under a diamond and says how it chooses. A step's kind is
//! its icon and its word, a sub-plan has a thick edge and a discretionary
//! item a dashed one. A badge's place on a box's edge says its role: top
//! left starts it, top middle waits for a person, top right is due, and
//! the bottom edge ends it; each badge is also a line of words inside the
//! box. A repeated step has one stacked edge, a multi-instance step two.
//! In an execution each of the nine task states has its own edge and icon,
//! a branch the choice did not take is grey and "not reached", and a
//! proposal, a hold and a group member's place each say so in words.
//!
//! The drawing is two SVG layers of one size, as the flow (B9) draws:
//! under, an image of the frames, the joins and the references, whose
//! description names each reference (WCAG 2.2 SC 1.1.1); over it, the
//! plans' names and the nodes, each a link where it leads somewhere and
//! named by the sentence of everything it shows, so no mark is told by
//! shape or colour alone (SC 1.4.1). A wide graph scrolls inside its
//! canvas. Below 40 rem the same graph is its list twin, in plan order and
//! indented by group, with the same icons and words. Neither needs a
//! script. The notation follows the classes of FerroHEALTH's Task Planning
//! 2.0.0 draft; no specification governs the drawing: our own design.

mod draw;
mod layout;
mod list;
mod notation;

use std::borrow::Cow;

use crate::html::Html;
use crate::i18n::{Locale, Text, tr, tr_with};
use crate::view::dialog::{Explanation, Width, info_dialog};

use draw::{cards, image, references};
use layout::layout;
use list::list;

/// What a node of a plan is: a group, a branch, or the kind of step.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum NodeKind {
    /// A group whose items run in order, top to bottom.
    Sequential,
    /// A group whose items run at the same time, side by side.
    Parallel,
    /// A group that runs one of its branches.
    Choice,
    /// A branch of a choice, named by its guard.
    Branch,
    /// A step a performer carries out and records.
    Task,
    /// A step in which the engine evaluates a decision module.
    DecisionTask,
    /// A step that runs another plan, which [`PlanNode::target_plan`]
    /// names; it has a thick edge.
    SubPlan,
    /// A step that hands the work off to another plan, which
    /// [`PlanNode::target_plan`] names.
    HandOff,
    /// A request to another organisation or department.
    ExternalRequest,
    /// A request the engine makes to another system.
    SystemRequest,
}

/// When a parallel group completes.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum JoinKind {
    /// When every member has ended.
    All,
    /// When one member has completed.
    Any,
    /// When this many members have completed.
    Count(u32),
}

/// How a choice picks its branch.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ChoiceKind {
    /// The first branch whose condition holds.
    Condition,
    /// The branch whose value the selector's value meets.
    Value,
    /// The branch whose event occurs first.
    Event,
    /// The branch a performer picks.
    Performer,
}

/// How a choice picks its branch, and whether a person may override it.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Choice {
    /// How it picks.
    pub kind: ChoiceKind,
    /// Whether a performer may pick another branch than the one the rule
    /// picked.
    pub overridable: bool,
}

/// The kind of event a badge waits for, drawn as the badge's icon.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EventKind {
    /// An offset from the plan's timeline origin.
    Timeline,
    /// A time of day.
    Clock,
    /// A span after the item is reached.
    Duration,
    /// A moment of another item, such as its end.
    RelatedTiming,
    /// A point of an appointment a scheduling system holds.
    Appointment,
    /// A condition over the context that becomes true.
    StateTrigger,
    /// A notification posted to the execution.
    Notification,
    /// Another item entering one of a set of states.
    ItemEvent,
}

/// What a badge does, which sets its place on the edge of its box.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BadgeRole {
    /// Top left: what must hold or happen before the item starts.
    Start,
    /// Top right: when the item is due, drawn in the bad tone with the
    /// word once it is overdue.
    Due {
        /// Whether the due time passed with the item still open.
        overdue: bool,
    },
    /// Top middle: a person confirms the engine's move first.
    Confirm,
    /// Bottom: an exit, solid when it interrupts started work and dashed
    /// when it does not.
    Exit {
        /// Whether it ends underway work too.
        interrupting: bool,
    },
    /// Bottom: a bound on how long the item may stay open.
    Timeout,
}

/// One badge on the edge of a node's box.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Badge {
    /// What it does.
    pub role: BadgeRole,
    /// The kind of event it waits for, whose icon it draws; without one
    /// it draws its role's icon.
    pub event: Option<EventKind>,
    /// What it says, such as "1 h after it is reached".
    pub text: String,
    /// What happens when it fires, such as "cancelled", for an exit or a
    /// timeout.
    pub outcome: Option<String>,
}

impl Badge {
    /// A badge of `role` saying `text`, with no event and no outcome.
    #[must_use]
    pub fn new(role: BadgeRole, text: impl Into<String>) -> Self {
        Self {
            role,
            event: None,
            text: text.into(),
            outcome: None,
        }
    }
}

/// How an item repeats.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RepeatKind {
    /// Pass after pass: one stacked edge.
    Iterations,
    /// Instances at once: two stacked edges.
    Instances,
}

/// An item's repetition.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Repeat {
    /// How it repeats.
    pub kind: RepeatKind,
    /// Its rule in words, such as "every 15 min, at most 4 times".
    pub rule: String,
    /// In an execution, the pass under way, or the number of instances.
    pub count: Option<u32>,
}

/// The state an execution puts a node in: the nine task lifecycle states,
/// and "not reached" for a node with no execution in a branch the choice
/// did not take.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RunState {
    /// Its start conditions do not hold yet: a dotted edge and a ring.
    Planned,
    /// It is offered to performers: a solid edge and a play mark.
    Available,
    /// The work has started: a thick edge and a half-filled circle.
    Underway,
    /// Started work is paused: a dashed edge and a pause mark.
    Suspended,
    /// The work was done: a check.
    Completed,
    /// The work was not needed: a dashed grey edge and a barred circle.
    Cancelled,
    /// A performer could not do it, or a timeout gave up: a flag.
    Abandoned,
    /// A failure stopped it: a double edge and an alert.
    Failed,
    /// It was recorded in error: its name struck through.
    EnteredInError,
    /// It has no execution, on a branch the choice did not take: grey,
    /// with no icon.
    NotReached,
}

/// A hold on started work that an exit, a join or a timeout asked to end.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Hold {
    /// When the hold ends by itself, such as "10:15"; `None` when only
    /// an acknowledgement ends it.
    pub until: Option<String>,
}

/// The place of the group member an item serves, on a plan for a group;
/// never who the member is.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Member {
    /// Its place, from 1.
    pub place: u32,
    /// The number of members.
    pub of: u32,
}

/// A link a node names, such as its definition.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NodeLink {
    /// The words of the link, such as the definition's name.
    pub label: String,
    /// The page it opens.
    pub href: String,
}

/// One node of a plan: a group, a branch or a step.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlanNode {
    /// Its stable key, derived from its data.
    pub key: String,
    /// Its kind.
    pub kind: NodeKind,
    /// Its name; a branch's name is its guard.
    pub name: String,
    /// The definition it carries out, such as a task's definition. The
    /// node's box is a link to it.
    pub definition: Option<NodeLink>,
    /// Whether its group succeeds only if it does; `false` draws the
    /// "Optional" tag.
    pub required: bool,
    /// Whether the plan offers it and a performer adds it: a dashed edge.
    pub discretionary: bool,
    /// When a parallel group completes.
    pub join: Option<JoinKind>,
    /// How a choice picks its branch.
    pub choice: Option<Choice>,
    /// The badges on its edge.
    pub badges: Vec<Badge>,
    /// How it repeats.
    pub repeat: Option<Repeat>,
    /// Its state in the execution drawn, or `None` for a plan drawn with
    /// no execution. A node with no state under a node not reached is not
    /// reached either.
    pub state: Option<RunState>,
    /// Whether an engine move on it waits for a person's confirmation.
    pub proposed: bool,
    /// The hold on it, if an exit, a join or a timeout asked to end it.
    pub hold: Option<Hold>,
    /// The place of the group member it serves.
    pub member: Option<Member>,
    /// The id of the plan it runs or hands off to, for a sub-plan or a
    /// hand-off; the drawing draws an arrow to that plan's box.
    pub target_plan: Option<String>,
    /// Its children, for a group or a branch, in order.
    pub children: Vec<PlanNode>,
}

impl PlanNode {
    /// A required node `key` of `kind` named `name`, with nothing else.
    #[must_use]
    pub fn new(key: impl Into<String>, kind: NodeKind, name: impl Into<String>) -> Self {
        Self {
            key: key.into(),
            kind,
            name: name.into(),
            definition: None,
            required: true,
            discretionary: false,
            join: None,
            choice: None,
            badges: Vec::new(),
            repeat: None,
            state: None,
            proposed: false,
            hold: None,
            member: None,
            target_plan: None,
            children: Vec::new(),
        }
    }

    /// Whether it is drawn as a group: a group kind, or a node with
    /// children, which the drawing never leaves out.
    fn is_group(&self) -> bool {
        self.kind.is_group() || !self.children.is_empty()
    }

    /// The state it is drawn in under a parent drawn in `parent`: its own,
    /// or "not reached" when it has none under a node not reached.
    fn drawn_state(&self, parent: Option<RunState>) -> Option<RunState> {
        self.state
            .or_else(|| parent.filter(|state| *state == RunState::NotReached))
    }
}

/// One plan of a graph, drawn as a box around its tree.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlanBox {
    /// Its id, which a node's [`PlanNode::target_plan`] names.
    pub id: String,
    /// Its name, such as "Admission".
    pub name: String,
    /// The page it opens.
    pub href: String,
    /// The node at the top of its tree, often a sequential group.
    pub root: PlanNode,
}

/// What a plan graph shows.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlanGraph {
    /// The graph's id; its title and description take it with `-title`
    /// and `-desc`, the stripes of a hold with `-held`, and each plan's
    /// place takes it with the plan's id ([`anchor`]).
    pub id: String,
    /// The drawing's accessible name, such as "The admission work plan".
    pub label: String,
    /// The accessible name of the nodes and of the list twin, such as "The
    /// admission work plan, plan by plan".
    pub list_label: String,
    /// The plans, left to right.
    pub plans: Vec<PlanBox>,
}

/// The id of the list twin's entry for the plan `plan` of the graph
/// `graph`, which a reference in the twin links to with `#`; the drawing's
/// box of the plan takes it with `-box`.
#[must_use]
pub fn anchor(graph: &str, plan: &str) -> String {
    format!("{graph}-{plan}")
}

/// Returns `graph`: the drawing, which a phone replaces with its list
/// twin.
///
/// Put it in a panel ([`crate::view::surface::titled_panel`]), whose head
/// holds the title and [`crate::view::flow::rule_button`] for the
/// [`rule_dialog`]. A reference to a plan the graph does not hold, or to
/// the node's own plan, draws no arrow; its node still names the plan.
#[must_use]
pub fn plan_graph(locale: &Locale, graph: &PlanGraph) -> Html {
    let laid = layout(locale, graph);
    let (wide, tall) = (laid.width + 24.0, laid.height + 24.0);
    let view_box = format!("-12 -12 {wide:.0} {tall:.0}");
    let id = Html::text(&graph.id);
    Html::raw(format!(
        "<div class=\"fui-plangraph\"><section aria-label=\"{}\" tabindex=\"0\" class=\"fui-plangraph-canvas\"><div class=\"fui-pipeline-stage\"><svg viewBox=\"{view_box}\" width=\"{wide:.0}\" height=\"{tall:.0}\" role=\"img\" aria-labelledby=\"{id}-title {id}-desc\" class=\"fui-plangraph-svg\"><title id=\"{id}-title\">{}</title><desc id=\"{id}-desc\">{}</desc>{}</svg><svg viewBox=\"{view_box}\" width=\"{wide:.0}\" height=\"{tall:.0}\" role=\"group\" aria-label=\"{}\" class=\"fui-plangraph-svg\">{}</svg></div></section>{}</div>",
        Html::text(&graph.label),
        Html::text(&graph.label),
        Html::text(references(locale, graph)),
        image(&laid),
        Html::text(&graph.list_label),
        cards(locale, graph, &laid),
        list(locale, graph)
    ))
}

/// The name `node` gives the plan it names: the plan's name when `graph`
/// holds it, and otherwise its id.
fn target_name<'g>(graph: &'g PlanGraph, node: &'g PlanNode) -> Option<&'g str> {
    target(graph, node)
        .map(|plan| plan.name.as_str())
        .or(node.target_plan.as_deref())
}

/// The plan of `graph` that `node` names, if the graph holds it.
fn target<'g>(graph: &'g PlanGraph, node: &PlanNode) -> Option<&'g PlanBox> {
    let id = node.target_plan.as_deref()?;
    graph.plans.iter().find(|plan| plan.id == id)
}

/// One state of a plan graph's rule and what it means where the console
/// draws it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct StateRule {
    /// The state.
    pub state: RunState,
    /// What it means, such as "the work has started".
    pub meaning: String,
}

/// What a plan graph's "How the plan is drawn" dialog explains.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlanRule {
    /// The dialog's id, which [`crate::view::flow::rule_button`] opens.
    pub id: Cow<'static, str>,
    /// The states the console draws, one a line.
    pub states: Vec<StateRule>,
    /// The closing paragraph, such as what a node opens.
    pub note: String,
}

/// Returns "How the plan is drawn", the informational dialog that
/// explains the notation.
///
/// It holds the groups and edges, the kinds of step, the badges by their
/// place, the events a badge waits for and the other marks, each with its
/// sample and its meaning, then the console's states with their icons,
/// then the closing paragraph, and Close as its only action.
#[must_use]
pub fn rule_dialog(locale: &Locale, rule: PlanRule) -> Html {
    let PlanRule { id, states, note } = rule;
    let sections = notation::rule_sections(locale, &states)
        .into_iter()
        .map(|(heading, items)| {
            Html::raw(format!(
                "<h3 class=\"fui-plangraph-rule-head\">{}</h3><ul class=\"fui-topology-rule\">{items}</ul>",
                tr(locale, heading)
            ))
        })
        .collect::<Html>();
    let body = Html::raw(format!(
        "{sections}<p class=\"fui-small fui-muted\">{}</p>",
        Html::text(note)
    ));
    info_dialog(
        locale,
        Explanation {
            id,
            title: tr(locale, Text::PlanGraphRuleTitle),
        },
        body,
        Width::Wide,
    )
}

/// The accessible name of `node` drawn in `state`: its kind and name, its
/// state, its tags, its marks, its definition and the plan it names, as
/// `target` names it, one sentence each.
fn sentence(
    locale: &Locale,
    node: &PlanNode,
    state: Option<RunState>,
    target: Option<&str>,
) -> String {
    let mut parts = vec![String::from(tr_with(
        locale,
        Text::PlanGraphNode,
        &[
            ("kind", node.kind.word(locale).into()),
            ("title", node.name.as_str().into()),
        ],
    ))];
    parts.extend(state.map(|state| String::from(state.word(locale))));
    parts.extend(notation::tags(locale, node).into_iter().map(String::from));
    parts.extend(
        notation::notes(locale, node)
            .into_iter()
            .map(|note| note.text),
    );
    parts.extend(definition_line(locale, node));
    parts.extend(reference_line(locale, node, target));
    format!("{}.", parts.join(". "))
}

/// The line of `node`'s definition, if it names one.
fn definition_line(locale: &Locale, node: &PlanNode) -> Option<String> {
    node.definition.as_ref().map(|definition| {
        tr_with(
            locale,
            Text::PlanGraphDefinition,
            &[("label", definition.label.as_str().into())],
        )
        .into()
    })
}

/// The line `node` names its target plan with, as `target` names it, for
/// a sub-plan or a hand-off.
fn reference_line(locale: &Locale, node: &PlanNode, target: Option<&str>) -> Option<String> {
    let text = reference_text(node.kind)?;
    Some(tr_with(locale, text, &[("plan", target?.into())]).into())
}

/// The message a node of `kind` names its target plan with, for a
/// sub-plan or a hand-off.
const fn reference_text(kind: NodeKind) -> Option<Text> {
    match kind {
        NodeKind::SubPlan => Some(Text::PlanGraphRuns),
        NodeKind::HandOff => Some(Text::PlanGraphHandsOffTo),
        _ => None,
    }
}
