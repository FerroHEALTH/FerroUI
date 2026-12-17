// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The plan graph's list twin: each plan a list entry holding its tree as
//! nested lists in plan order, ordered where the items run in order, each
//! item with the drawing's icons, tags, state and lines.

use crate::html::Html;
use crate::i18n::{Locale, Phrase, Text, tr_with};
use crate::icon::icon;

use super::notation::{mark_classes, notes, run_mark, tags};
use super::{PlanGraph, PlanNode, RunState, anchor, reference_text, target};

/// The message `text` with its placeable `name` filled with `link`, so the
/// sentence keeps its own word order around the link.
fn linked(locale: &Locale, text: Text, name: &'static str, link: &Html) -> Html {
    let phrase = tr_with(locale, text, &[(name, Phrase::open(name))]);
    Html::raw(
        phrase
            .to_string()
            .replace(&Phrase::open_mark(name), link.as_str()),
    )
}

/// One line of an item, with the class `class` beside its own.
fn line(class: &str, body: impl std::fmt::Display) -> String {
    format!("<p class=\"fui-plangraph-line{class}\">{body}</p>")
}

/// The lines of `node` of the plan `plan`: its marks, its definition as a
/// link, and the plan it names as a link to that plan's entry.
fn lines(locale: &Locale, graph: &PlanGraph, plan: &str, node: &PlanNode) -> String {
    let mut lines: String = notes(locale, node)
        .into_iter()
        .map(|note| {
            line(
                note.emphasis.class(),
                format!(
                    "{}{}",
                    note.glyph
                        .map(|glyph| icon(glyph, "14"))
                        .unwrap_or_default(),
                    Html::text(&note.text)
                ),
            )
        })
        .collect();
    if let Some(definition) = &node.definition {
        let link = Html::raw(format!(
            "<a href=\"{}\">{}</a>",
            Html::text(&definition.href),
            Html::text(&definition.label)
        ));
        lines.push_str(&line(
            "",
            linked(locale, Text::PlanGraphDefinition, "label", &link),
        ));
    }
    if let (Some(text), Some(id)) = (reference_text(node.kind), node.target_plan.as_deref()) {
        let shown = match target(graph, node) {
            Some(to) if to.id != plan => Html::raw(format!(
                "<a href=\"#{}\">{}</a>",
                Html::text(anchor(&graph.id, &to.id)),
                Html::text(&to.name)
            )),
            Some(to) => Html::text(&to.name),
            None => Html::text(id),
        };
        lines.push_str(&line("", linked(locale, text, "plan", &shown)));
    }
    lines
}

/// The list entry of `node` of the plan `plan` under a parent drawn in
/// `parent`, with its children.
fn item(
    locale: &Locale,
    graph: &PlanGraph,
    plan: &str,
    node: &PlanNode,
    parent: Option<RunState>,
) -> Html {
    let state = node.drawn_state(parent);
    let shown_state = state.map_or_else(Html::empty, |state| run_mark(locale, state));
    let tags: Html = tags(locale, node)
        .into_iter()
        .map(|tag| Html::raw(format!("<span class=\"fui-plangraph-tag\">{tag}</span>")))
        .collect();
    let glyph = node
        .kind
        .glyph()
        .map(|glyph| icon(glyph, "14"))
        .unwrap_or_default();
    Html::raw(format!(
        "<li data-key=\"{}\" class=\"{}\"><div class=\"fui-plangraph-row\">{glyph}<span class=\"fui-plangraph-kind\">{}</span><span class=\"fui-plangraph-name\">{}</span>{shown_state}{tags}</div>{}{}</li>",
        Html::text(&node.key),
        std::iter::once("fui-plangraph-item")
            .chain(mark_classes(node, state))
            .collect::<Vec<_>>()
            .join(" "),
        node.kind.word(locale),
        Html::text(&node.name),
        lines(locale, graph, plan, node),
        children(locale, graph, plan, node, state)
    ))
}

/// The nested list of the children of `node` drawn in `state`: ordered
/// for a group whose items run in order, unordered for one whose items
/// run side by side.
fn children(
    locale: &Locale,
    graph: &PlanGraph,
    plan: &str,
    node: &PlanNode,
    state: Option<RunState>,
) -> String {
    if node.children.is_empty() {
        return String::new();
    }
    let items: Html = node
        .children
        .iter()
        .map(|child| item(locale, graph, plan, child, state))
        .collect();
    let tag = if node.kind.side_by_side() { "ul" } else { "ol" };
    format!("<{tag} class=\"fui-plangraph-items\">{items}</{tag}>")
}

/// The list twin of `graph`: each plan an entry with its name, a link to
/// its page, over its tree.
pub(super) fn list(locale: &Locale, graph: &PlanGraph) -> Html {
    let plans: Html = graph
        .plans
        .iter()
        .map(|plan| {
            Html::raw(format!(
                "<li id=\"{}\" class=\"fui-plangraph-entry\"><p class=\"fui-plangraph-plan-name\"><a href=\"{}\">{}</a></p><ul class=\"fui-plangraph-items\">{}</ul></li>",
                Html::text(anchor(&graph.id, &plan.id)),
                Html::text(&plan.href),
                Html::text(&plan.name),
                item(locale, graph, &plan.id, &plan.root, None)
            ))
        })
        .collect();
    Html::raw(format!(
        "<ol aria-label=\"{}\" class=\"fui-plangraph-list\">{plans}</ol>",
        Html::text(&graph.list_label)
    ))
}
