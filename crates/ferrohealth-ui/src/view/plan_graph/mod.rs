// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The plan graph (K1): plans drawn as boxed trees, the references between
//! them, and an execution's state on each node, with its list twin.
//!
//! Each plan is a box holding its tree. A sequential group stacks its
//! items in order, joined by arrows; a parallel group sets them side by
//! side between two bars; a choice sets its branches side by side under a
//! diamond, each branch labelled with its condition. A discretionary item
//! has a dashed edge and frame and says so in words; its repeat and exit
//! conditions are quiet lines under it. A sub-plan or a hand-off that
//! names another plan draws an arrow from the item to that plan's box.
//!
//! The drawing is two SVG layers of one size, as the flow (B9) draws:
//! under, an image of the frames, the joins and the references, whose
//! description names each reference (WCAG 2.2 SC 1.1.1); over it, the
//! plans' names and the nodes, each a link where it leads somewhere. Each
//! node carries its kind as a word and its state as an F12 mark, a shape,
//! a colour and a word (family rule 12, SC 1.4.1). Its sizes are SVG
//! attributes, and a wide graph scrolls inside its canvas. On a phone the
//! same graph is its list twin, nested lists where each reference is a
//! link to the plan it names. Neither needs a script. No specification
//! governs the drawing: our own design.

mod draw;
mod layout;
mod list;

use std::borrow::Cow;

use crate::html::Html;
use crate::i18n::{Locale, Text, Word, tr, tr_with};
use crate::view::dialog::{Explanation, Width, info_dialog};
use crate::view::flow::sample;
use crate::view::state::{Mark, state};

use draw::{cards, image, references};
use layout::layout;
use list::list;

/// What a node of a plan is, said as a word beside it.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum NodeKind {
    /// A group whose items run in order, top to bottom.
    Sequential,
    /// A group whose items run at the same time, side by side.
    Parallel,
    /// A group that runs one of its branches.
    Choice,
    /// A branch of a choice, named by its condition.
    Branch,
    /// An item a person or a system does.
    Task,
    /// An item that runs another plan, which [`PlanNode::target_plan`]
    /// names.
    SubPlan,
    /// An item that hands the work off to another plan, which
    /// [`PlanNode::target_plan`] names.
    HandOff,
}

impl NodeKind {
    /// The kind's word in the page's locale, such as "Parallel".
    #[must_use]
    pub fn word(self, locale: &Locale) -> Word {
        tr(
            locale,
            match self {
                Self::Sequential => Text::PlanGraphSequential,
                Self::Parallel => Text::PlanGraphParallel,
                Self::Choice => Text::PlanGraphChoice,
                Self::Branch => Text::PlanGraphBranch,
                Self::Task => Text::PlanGraphTask,
                Self::SubPlan => Text::PlanGraphSubPlan,
                Self::HandOff => Text::PlanGraphHandOff,
            },
        )
    }

    /// Whether a node of this kind is a group that holds other nodes.
    #[must_use]
    pub const fn is_group(self) -> bool {
        matches!(
            self,
            Self::Sequential | Self::Parallel | Self::Choice | Self::Branch
        )
    }

    /// Whether a group of this kind sets its children side by side; the
    /// others stack them in order.
    const fn side_by_side(self) -> bool {
        matches!(self, Self::Parallel | Self::Choice)
    }
}

/// A link a node names, such as its definition.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NodeLink {
    /// The words of the link, such as the definition's name.
    pub label: String,
    /// The page it opens.
    pub href: String,
}

/// The state an execution puts a node in: an F12 mark and its word.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NodeState {
    /// The mark, which sets the shape and the colour.
    pub mark: Mark,
    /// The state's word, its first letter a capital, such as "Running".
    pub word: Word,
}

/// One node of a plan: a group, a branch or an item.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlanNode {
    /// Its stable key, derived from its data.
    pub key: String,
    /// Its kind.
    pub kind: NodeKind,
    /// Its name; a branch's name is its condition.
    pub name: String,
    /// The definition it carries out, such as a task's definition. The
    /// node's card is a link to it.
    pub definition: Option<NodeLink>,
    /// Whether it runs only when someone chooses it.
    pub discretionary: bool,
    /// When it runs again, such as "every 4 h, at most 6 times".
    pub repeat: Option<String>,
    /// When it stops, such as "when the patient is discharged".
    pub exit: Option<String>,
    /// Its state in the execution drawn, or `None` for a plan drawn with no
    /// execution.
    pub state: Option<NodeState>,
    /// The id of the plan it runs or hands off to, for a sub-plan or a
    /// hand-off; the drawing draws an arrow to that plan's box.
    pub target_plan: Option<String>,
    /// Its children, for a group or a branch, in order.
    pub children: Vec<PlanNode>,
}

impl PlanNode {
    /// A node `key` of `kind` named `name`, with nothing else.
    #[must_use]
    pub fn new(key: impl Into<String>, kind: NodeKind, name: impl Into<String>) -> Self {
        Self {
            key: key.into(),
            kind,
            name: name.into(),
            definition: None,
            discretionary: false,
            repeat: None,
            exit: None,
            state: None,
            target_plan: None,
            children: Vec::new(),
        }
    }

    /// Whether it is drawn as a group: a group kind, or a node with
    /// children, which the drawing never leaves out.
    fn is_group(&self) -> bool {
        self.kind.is_group() || !self.children.is_empty()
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
    /// and `-desc`, and each plan's place takes it with the plan's id
    /// ([`anchor`]).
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
    let (wide, tall) = (laid.width + 16.0, laid.height + 16.0);
    let view_box = format!("-8 -8 {wide:.0} {tall:.0}");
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

/// The accessible name of `node`: its kind and name, its state, whether it
/// is discretionary, its definition, its conditions and the plan it names,
/// as `target` names it, one sentence each.
fn sentence(locale: &Locale, node: &PlanNode, target: Option<&str>) -> String {
    let mut parts = vec![String::from(tr_with(
        locale,
        Text::PlanGraphNode,
        &[
            ("kind", node.kind.word(locale).into()),
            ("title", node.name.as_str().into()),
        ],
    ))];
    if let Some(shown) = &node.state {
        parts.push(shown.word.text().to_owned());
    }
    parts.extend(lines(locale, node, target));
    format!("{}.", parts.join(". "))
}

/// The quiet lines of `node` in order: discretionary, its definition, its
/// repeat and exit conditions, and the plan it names, as `target` names
/// it.
fn lines(locale: &Locale, node: &PlanNode, target: Option<&str>) -> Vec<String> {
    let mut lines = Vec::new();
    if node.discretionary {
        lines.push(tr(locale, Text::PlanGraphDiscretionary).into());
    }
    if let Some(definition) = &node.definition {
        lines.push(
            tr_with(
                locale,
                Text::PlanGraphDefinition,
                &[("label", definition.label.as_str().into())],
            )
            .into(),
        );
    }
    let condition = |text, condition: &str| {
        String::from(tr_with(locale, text, &[("condition", condition.into())]))
    };
    if let Some(repeat) = &node.repeat {
        lines.push(condition(Text::PlanGraphRepeat, repeat));
    }
    if let Some(exit) = &node.exit {
        lines.push(condition(Text::PlanGraphExit, exit));
    }
    if let (Some(text), Some(target)) = (reference_line(node.kind), target) {
        lines.push(tr_with(locale, text, &[("plan", target.into())]).into());
    }
    lines
}

/// The line a node of `kind` names its target plan with, for a sub-plan
/// or a hand-off.
const fn reference_line(kind: NodeKind) -> Option<Text> {
    match kind {
        NodeKind::SubPlan => Some(Text::PlanGraphRuns),
        NodeKind::HandOff => Some(Text::PlanGraphHandsOffTo),
        _ => None,
    }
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
    /// The state's mark.
    pub mark: Mark,
    /// The state's word, such as "Running".
    pub word: Word,
    /// What it means, such as "a person is doing it now".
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

/// Returns "How the plan is drawn", the short informational dialog that
/// explains the drawing.
///
/// It holds one line per kind of join and edge with its sample, then the
/// console's states each as its F12 mark, then the closing paragraph, and
/// Close as its only action.
#[must_use]
pub fn rule_dialog(locale: &Locale, rule: PlanRule) -> Html {
    let PlanRule { id, states, note } = rule;
    let drawn = [
        (
            NodeKind::Sequential,
            "<path d=\"M1 5 H21\" class=\"fui-plangraph-step\"></path><path d=\"M20 2 L25 5 L20 8 Z\" class=\"fui-plangraph-head\"></path>",
            Text::PlanGraphRuleSequential,
        ),
        (
            NodeKind::Parallel,
            "<path d=\"M1 5 H25\" class=\"fui-plangraph-bar is-parallel\"></path>",
            Text::PlanGraphRuleParallel,
        ),
        (
            NodeKind::Choice,
            "<path d=\"M1 5 H25\" class=\"fui-plangraph-bar\"></path><path d=\"M13 1 L17 5 L13 9 L9 5 Z\" class=\"fui-plangraph-decision\"></path>",
            Text::PlanGraphRuleChoice,
        ),
        (
            NodeKind::Task,
            "<path d=\"M1 5 H25\" class=\"fui-plangraph-step is-discretionary\"></path>",
            Text::PlanGraphRuleDiscretionary,
        ),
        (
            NodeKind::SubPlan,
            "<path d=\"M1 5 H20\" class=\"fui-plangraph-ref\"></path><path d=\"M19 1.5 L25 5 L19 8.5 Z\" class=\"fui-plangraph-ref-head\"></path>",
            Text::PlanGraphRuleSubPlan,
        ),
        (
            NodeKind::HandOff,
            "<path d=\"M1 5 H20\" class=\"fui-plangraph-ref is-hand-off\"></path><path d=\"M19 1.5 L25 5 L19 8.5 Z\" class=\"fui-plangraph-ref-head\"></path>",
            Text::PlanGraphRuleHandOff,
        ),
    ];
    let joins: Html = drawn
        .into_iter()
        .map(|(kind, drawing, meaning)| {
            let word = if kind == NodeKind::Task {
                tr(locale, Text::PlanGraphDiscretionary)
            } else {
                kind.word(locale)
            };
            Html::raw(format!(
                "<li>{}<span><strong>{word}</strong>: {}</span></li>",
                sample(drawing),
                tr(locale, meaning)
            ))
        })
        .collect();
    let marks: Html = states
        .into_iter()
        .map(
            |StateRule {
                 mark,
                 word,
                 meaning,
             }| {
                Html::raw(format!(
                    "<li><span>{}: {}</span></li>",
                    state(mark, word, None),
                    Html::text(meaning)
                ))
            },
        )
        .collect();
    let body = Html::raw(format!(
        "<ul class=\"fui-topology-rule\">{joins}</ul><ul class=\"fui-topology-rule\">{marks}</ul><p class=\"fui-small fui-muted\">{}</p>",
        Html::text(note)
    ));
    info_dialog(
        locale,
        Explanation {
            id,
            title: tr(locale, Text::PlanGraphRuleTitle),
        },
        body,
        Width::Narrow,
    )
}
