// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The SVG drawing of a plan graph: the image of frames, joins and
//! references, and the layer of plan names and nodes over it.

use crate::html::Html;
use crate::i18n::{Locale, Text, tr_with};
use crate::view::flow::layout::{Place, curve, ends, fit};
use crate::view::state::{Mark, drawn_mark};

use super::layout::{Join, KIND_Y, LINE, Laid, NAME_CHAR, NAME_Y, PLAN_HEAD, Placed, most};
use super::{NodeKind, PlanGraph, anchor, sentence, target, target_name};

/// The arrowhead of a line that ends at `(x, y)` heading `toward`: down
/// for `None`, right for `Some(1.0)` and left for `Some(-1.0)`.
fn head(x: f64, y: f64, toward: Option<f64>, class: &str) -> String {
    let d = match toward {
        None => format!(
            "M{:.1} {:.1} L{x:.1} {y:.1} L{:.1} {:.1} Z",
            x - 4.5,
            y - 7.0,
            x + 4.5,
            y - 7.0
        ),
        Some(side) => format!(
            "M{:.1} {:.1} L{x:.1} {y:.1} L{:.1} {:.1} Z",
            x - side * 8.0,
            y - 4.5,
            x - side * 8.0,
            y + 4.5
        ),
    };
    format!("<path d=\"{d}\" class=\"{class}\"></path>")
}

/// The image layer: the plans' frames, the groups' frames, the joins and
/// the references, in that order, so a reference crosses every frame.
pub(super) fn image(laid: &Laid<'_>) -> String {
    let plans = laid.plans.iter().map(|plan| {
        let Place {
            x,
            y,
            width,
            height,
        } = plan.place;
        format!(
            "<rect x=\"{x:.1}\" y=\"{y:.1}\" width=\"{width:.1}\" height=\"{height:.1}\" rx=\"10\" class=\"fui-plangraph-plan\"></rect><path d=\"M{x:.1} {:.1} H{:.1}\" class=\"fui-plangraph-rule\"></path>",
            y + PLAN_HEAD,
            x + width
        )
    });
    let groups = laid.nodes.iter().filter(|placed| placed.group).map(|placed| {
        let Place {
            x,
            y,
            width,
            height,
        } = placed.place;
        format!(
            "<rect x=\"{x:.1}\" y=\"{y:.1}\" width=\"{width:.1}\" height=\"{height:.1}\" rx=\"8\" class=\"{}\"></rect>",
            discretionary("fui-plangraph-group", placed.node.discretionary)
        )
    });
    plans
        .chain(groups)
        .chain(laid.joins.iter().map(|join| join_view(*join)))
        .chain(laid.nodes.iter().map(|placed| reference_view(laid, placed)))
        .collect()
}

/// `class`, with `is-discretionary` after it when `discretionary`.
fn discretionary(class: &str, discretionary: bool) -> String {
    if discretionary {
        format!("{class} is-discretionary")
    } else {
        class.to_owned()
    }
}

/// The drawing of one join.
fn join_view(join: Join) -> String {
    match join {
        Join::Step {
            x,
            from,
            to,
            discretionary: dashed,
        } => format!(
            "<path d=\"M{x:.1} {from:.1} V{:.1}\" class=\"{}\"></path>{}",
            to - 6.0,
            discretionary("fui-plangraph-step", dashed),
            head(x, to, None, "fui-plangraph-head")
        ),
        Join::Stub {
            x,
            from,
            to,
            discretionary: dashed,
        } => format!(
            "<path d=\"M{x:.1} {from:.1} V{to:.1}\" class=\"{}\"></path>",
            discretionary("fui-plangraph-step", dashed)
        ),
        Join::Bar {
            y,
            from,
            to,
            parallel,
        } => format!(
            "<path d=\"M{from:.1} {y:.1} H{to:.1}\" class=\"{}\"></path>",
            if parallel {
                "fui-plangraph-bar is-parallel"
            } else {
                "fui-plangraph-bar"
            }
        ),
        Join::Decision { x, y } => format!(
            "<path d=\"M{x:.1} {:.1} L{:.1} {y:.1} L{x:.1} {:.1} L{:.1} {y:.1} Z\" class=\"fui-plangraph-decision\"></path>",
            y - 7.0,
            x + 7.0,
            y + 7.0,
            x - 7.0
        ),
    }
}

/// The arrow from `placed` to the box of the plan it names, when the
/// graph holds that plan and it is another plan than its own. It leaves
/// the card's side that faces the target, runs level to its own plan's
/// edge, and curves from there across the gap to the target's head.
fn reference_view(laid: &Laid<'_>, placed: &Placed<'_>) -> String {
    let Some(id) = placed.node.target_plan.as_deref() else {
        return String::new();
    };
    let plan_of = |id: &str| laid.plans.iter().find(|plan| plan.plan.id == id);
    let (Some(to), Some(from)) = (plan_of(id), plan_of(&placed.plan.id)) else {
        return String::new();
    };
    if to.plan.id == from.plan.id {
        return String::new();
    }
    let card = Place {
        height: placed.head,
        ..placed.place
    };
    let edge = Place {
        y: card.y,
        height: card.height,
        ..from.place
    };
    let head_place = Place {
        height: PLAN_HEAD,
        ..to.place
    };
    let ((x1, y1), _) = ends(card, head_place);
    let ((_, _), (x2, y2)) = ends(edge, head_place);
    let toward = if x2 >= x1 { 1.0 } else { -1.0 };
    let channel = if toward > 0.0 {
        from.place.x + from.place.width
    } else {
        from.place.x
    };
    let class = if placed.node.kind == NodeKind::HandOff {
        "fui-plangraph-ref is-hand-off"
    } else {
        "fui-plangraph-ref"
    };
    let bend = curve(((channel, y1), (x2 - toward * 7.0, y2)));
    format!(
        "<path d=\"M{x1:.1} {y1:.1} H{channel:.1} {}\" class=\"{class}\"></path>{}",
        bend.trim_start_matches(|c: char| c != 'C'),
        head(x2, y2, Some(toward), "fui-plangraph-ref-head")
    )
}

/// The description of the drawing: each reference between two plans, or
/// that there is none.
pub(super) fn references(locale: &Locale, graph: &PlanGraph) -> String {
    let mut sentences = Vec::new();
    for plan in &graph.plans {
        let mut stack = vec![&plan.root];
        while let Some(node) = stack.pop() {
            stack.extend(node.children.iter().rev());
            let Some(to) = target(graph, node).filter(|to| to.id != plan.id) else {
                continue;
            };
            let text = if node.kind == NodeKind::HandOff {
                Text::PlanGraphReferenceHandOff
            } else {
                Text::PlanGraphReferenceSubPlan
            };
            sentences.push(String::from(tr_with(
                locale,
                text,
                &[
                    ("item", node.name.as_str().into()),
                    ("plan", plan.name.as_str().into()),
                    ("target", to.name.as_str().into()),
                ],
            )));
        }
    }
    if sentences.is_empty() {
        tr_with(locale, Text::PlanGraphNoReference, &[]).into()
    } else {
        format!("{}.", sentences.join(". "))
    }
}

/// The layer over the image: each plan's name, a link to its page, and
/// each node.
pub(super) fn cards(locale: &Locale, graph: &PlanGraph, laid: &Laid<'_>) -> String {
    let plans = laid.plans.iter().map(|plan| {
        let Place { x, y, width, .. } = plan.place;
        let name = Html::text(&plan.plan.name);
        format!(
            "<g id=\"{}-box\" transform=\"translate({x:.1} {y:.1})\"><a href=\"{}\" aria-label=\"{name}\" class=\"fui-plangraph-link\"><title>{name}</title><rect width=\"{width:.1}\" height=\"{PLAN_HEAD}\" rx=\"10\" class=\"fui-plangraph-hit\"></rect><text x=\"16\" y=\"25\" class=\"fui-plangraph-plan-name\">{}</text></a></g>",
            Html::text(anchor(&graph.id, &plan.plan.id)),
            Html::text(&plan.plan.href),
            Html::text(fit(&plan.plan.name, most(width, NAME_CHAR)))
        )
    });
    plans
        .chain(
            laid.nodes
                .iter()
                .map(|placed| node_view(locale, graph, placed)),
        )
        .collect()
}

/// The drawing of one node: a leaf's card, or a group's head inside the
/// frame the image draws. It is a link to its definition, or to the box of
/// the plan it names, and otherwise an image named by its sentence.
fn node_view(locale: &Locale, graph: &PlanGraph, placed: &Placed<'_>) -> String {
    let node = placed.node;
    let face = &placed.face;
    let Place { x, y, width, .. } = placed.place;
    let named = target(graph, node);
    let label = Html::text(sentence(locale, node, target_name(graph, node)));
    let mut row = NAME_Y - LINE;
    let mut texts = vec![format!(
        "<text x=\"12\" y=\"{KIND_Y}\" class=\"fui-plangraph-kind\">{}</text>",
        Html::text(&face.kind)
    )];
    texts.extend(face.name.iter().map(|name| {
        row += LINE;
        format!(
            "<text x=\"12\" y=\"{row:.1}\" class=\"fui-plangraph-name\">{}</text>",
            Html::text(name)
        )
    }));
    if let (Some(shown), Some(word)) = (&node.state, &face.state) {
        row += LINE;
        let muted = if shown.mark == Mark::Off {
            " is-muted"
        } else {
            ""
        };
        texts.push(format!(
            "{}<text x=\"24\" y=\"{row:.1}\" class=\"fui-plangraph-state{muted}\">{}</text>",
            drawn_mark(shown.mark, 15.0, row - 4.0),
            Html::text(word)
        ));
    }
    texts.extend(face.lines.iter().map(|line| {
        row += LINE;
        format!(
            "<text x=\"12\" y=\"{row:.1}\" class=\"fui-plangraph-quiet\">{}</text>",
            Html::text(line)
        )
    }));
    let texts = texts.concat();
    let frame = if placed.group {
        format!(
            "<rect width=\"{width:.1}\" height=\"{:.1}\" rx=\"8\" class=\"fui-plangraph-hit\"></rect>",
            placed.head
        )
    } else {
        let bar = node.state.as_ref().map_or_else(String::new, |_| {
            format!(
                "<rect width=\"4\" height=\"{:.1}\" x=\"0\" y=\"8\" rx=\"2\" class=\"fui-tnode-bar\"></rect>",
                placed.head - 16.0
            )
        });
        format!(
            "<rect width=\"{width:.1}\" height=\"{:.1}\" rx=\"8\" class=\"{}\"></rect>{bar}",
            placed.head,
            discretionary("fui-plangraph-box", node.discretionary)
        )
    };
    let href = node
        .definition
        .as_ref()
        .map(|definition| definition.href.clone())
        .or_else(|| {
            named
                .filter(|plan| plan.id != placed.plan.id)
                .map(|plan| format!("#{}-box", anchor(&graph.id, &plan.id)))
        });
    let tone = node
        .state
        .as_ref()
        .map_or("", |shown| shown.mark.tone().class());
    let inner = match href {
        Some(href) => format!(
            "<a href=\"{}\" aria-label=\"{label}\" class=\"fui-plangraph-link\"><title>{label}</title>{frame}{texts}</a>",
            Html::text(href)
        ),
        None => format!(
            "<g role=\"img\" aria-label=\"{label}\"><title>{label}</title>{frame}{texts}</g>"
        ),
    };
    format!(
        "<g transform=\"translate({x:.1} {y:.1})\" data-key=\"{}\" class=\"fui-plangraph-node {tone}\">{inner}</g>",
        Html::text(&node.key)
    )
}
