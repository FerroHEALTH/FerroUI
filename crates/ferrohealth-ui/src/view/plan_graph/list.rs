// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The plan graph's list twin: each plan a list entry holding its tree as
//! nested lists, ordered where the items run in order.

use crate::html::Html;
use crate::i18n::{Locale, Phrase, Text, tr, tr_with};
use crate::view::state::state;

use super::{PlanGraph, PlanNode, anchor, reference_line, target};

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

/// One quiet line of an item.
fn quiet(line: impl std::fmt::Display) -> String {
    format!("<p class=\"fui-plangraph-line\">{line}</p>")
}

/// The list entry of `node` of the plan `plan`, with its children.
fn item(locale: &Locale, graph: &PlanGraph, plan: &str, node: &PlanNode) -> Html {
    let mut lines = String::new();
    if let Some(definition) = &node.definition {
        let link = Html::raw(format!(
            "<a href=\"{}\">{}</a>",
            Html::text(&definition.href),
            Html::text(&definition.label)
        ));
        lines.push_str(&quiet(linked(
            locale,
            Text::PlanGraphDefinition,
            "label",
            &link,
        )));
    }
    let condition =
        |text, condition: &str| quiet(tr_with(locale, text, &[("condition", condition.into())]));
    if let Some(repeat) = &node.repeat {
        lines.push_str(&condition(Text::PlanGraphRepeat, repeat));
    }
    if let Some(exit) = &node.exit {
        lines.push_str(&condition(Text::PlanGraphExit, exit));
    }
    if let (Some(text), Some(id)) = (reference_line(node.kind), node.target_plan.as_deref()) {
        let shown = match target(graph, node) {
            Some(to) if to.id != plan => Html::raw(format!(
                "<a href=\"#{}\">{}</a>",
                Html::text(anchor(&graph.id, &to.id)),
                Html::text(&to.name)
            )),
            Some(to) => Html::text(&to.name),
            None => Html::text(id),
        };
        lines.push_str(&quiet(linked(locale, text, "plan", &shown)));
    }
    let shown_state = node.state.as_ref().map_or_else(Html::empty, |shown| {
        state(shown.mark, shown.word.clone(), None)
    });
    let marked = if node.discretionary {
        format!(
            "<span class=\"fui-plangraph-tag\">{}</span>",
            tr(locale, Text::PlanGraphDiscretionary)
        )
    } else {
        String::new()
    };
    let children = children(locale, graph, plan, node);
    let class = if node.discretionary {
        "fui-plangraph-item is-discretionary"
    } else {
        "fui-plangraph-item"
    };
    Html::raw(format!(
        "<li data-key=\"{}\" class=\"{class}\"><div class=\"fui-plangraph-row\"><span class=\"fui-plangraph-kind\">{}</span><span class=\"fui-plangraph-name\">{}</span>{shown_state}{marked}</div>{lines}{children}</li>",
        Html::text(&node.key),
        node.kind.word(locale),
        Html::text(&node.name)
    ))
}

/// The nested list of the children of `node`: ordered for a group whose
/// items run in order, unordered for one whose items run side by side.
fn children(locale: &Locale, graph: &PlanGraph, plan: &str, node: &PlanNode) -> String {
    if node.children.is_empty() {
        return String::new();
    }
    let items: Html = node
        .children
        .iter()
        .map(|child| item(locale, graph, plan, child))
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
                item(locale, graph, &plan.id, &plan.root)
            ))
        })
        .collect();
    Html::raw(format!(
        "<ol aria-label=\"{}\" class=\"fui-plangraph-list\">{plans}</ol>",
        Html::text(&graph.list_label)
    ))
}
