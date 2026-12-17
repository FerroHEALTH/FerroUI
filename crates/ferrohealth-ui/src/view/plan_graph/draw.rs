// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The SVG drawing of a plan graph: the image of frames, stacked edges,
//! joins and references, and the layer of plan names and nodes over it,
//! each node with its rows and the badges on its edge.

use crate::html::Html;
use crate::i18n::{Locale, Text, tr_with};
use crate::icon::icon_at;
use crate::view::flow::layout::{Place, curve, ends, fit};

use super::layout::{INDENT, Join, KIND_Y, LINE, Laid, NAME_CHAR, NAME_Y, PLAN_HEAD, Placed, most};
use super::notation::{Edge, mark_classes};
use super::{NodeKind, PlanGraph, RunState, anchor, sentence, target, target_name};

/// The radius of a badge on a box's edge.
const BADGE: f64 = 10.0;
/// The distance between the centres of two badges on one edge.
const BADGE_STEP: f64 = 26.0;
/// The size of an icon in a node's rows, and in a badge.
const GLYPH: f64 = 13.0;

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

/// The classes a drawn node takes: `class` and its marks.
fn classes(class: &'static str, placed: &Placed<'_>) -> String {
    std::iter::once(class)
        .chain(mark_classes(placed.node, placed.state))
        .collect::<Vec<_>>()
        .join(" ")
}

/// The image layer: the plans' frames, then each node's stacked edges
/// with a group's frame over them, each parent before its children, then
/// the joins and the references, so a reference crosses every frame.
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
    let frames = laid.nodes.iter().map(|placed| {
        if !placed.group {
            return stacked(placed);
        }
        let Place {
            x,
            y,
            width,
            height,
        } = placed.place;
        format!(
            "{}<rect x=\"{x:.1}\" y=\"{y:.1}\" width=\"{width:.1}\" height=\"{height:.1}\" rx=\"8\" class=\"{}\"></rect>",
            stacked(placed),
            classes("fui-plangraph-group", placed)
        )
    });
    plans
        .chain(frames)
        .chain(laid.joins.iter().map(|join| join_view(*join)))
        .chain(laid.nodes.iter().map(|placed| reference_view(laid, placed)))
        .collect()
}

/// The stacked edges behind a repeated node, the farthest first: one for
/// a repeat in passes, two for instances at once.
fn stacked(placed: &Placed<'_>) -> String {
    let Place {
        x,
        y,
        width,
        height,
    } = placed.place;
    let mut edges = Vec::new();
    let mut offset = placed.stack;
    while offset > 0.0 {
        edges.push(format!(
            "<rect x=\"{:.1}\" y=\"{:.1}\" width=\"{width:.1}\" height=\"{height:.1}\" rx=\"8\" class=\"fui-plangraph-stack\"></rect>",
            x + offset,
            y + offset
        ));
        offset -= super::layout::STACK;
    }
    edges.concat()
}

/// `class`, with `is-discretionary` after it when `discretionary` and
/// `is-muted` when `muted`.
fn line_class(class: &str, discretionary: bool, muted: bool) -> String {
    let mut class = class.to_owned();
    if discretionary {
        class.push_str(" is-discretionary");
    }
    if muted {
        class.push_str(" is-muted");
    }
    class
}

/// The drawing of one join.
fn join_view(join: Join) -> String {
    match join {
        Join::Step {
            x,
            from,
            to,
            discretionary,
            muted,
        } => format!(
            "<path d=\"M{x:.1} {from:.1} V{:.1}\" class=\"{}\"></path>{}",
            to - 6.0,
            line_class("fui-plangraph-step", discretionary, muted),
            head(
                x,
                to,
                None,
                if muted {
                    "fui-plangraph-head is-muted"
                } else {
                    "fui-plangraph-head"
                }
            )
        ),
        Join::Stub {
            x,
            from,
            to,
            discretionary,
            muted,
        } => format!(
            "<path d=\"M{x:.1} {from:.1} V{to:.1}\" class=\"{}\"></path>",
            line_class("fui-plangraph-step", discretionary, muted)
        ),
        Join::Bar {
            y,
            from,
            to,
            parallel: true,
        } => format!(
            "<path d=\"M{from:.1} {:.1} H{to:.1}\" class=\"fui-plangraph-bar is-parallel\"></path><path d=\"M{from:.1} {:.1} H{to:.1}\" class=\"fui-plangraph-bar is-parallel\"></path>",
            y - 2.5,
            y + 2.5
        ),
        Join::Bar {
            y,
            from,
            to,
            parallel: false,
        } => format!("<path d=\"M{from:.1} {y:.1} H{to:.1}\" class=\"fui-plangraph-bar\"></path>"),
        Join::Decision { x, y } => format!(
            "<path d=\"M{x:.1} {:.1} L{:.1} {y:.1} L{x:.1} {:.1} L{:.1} {y:.1} Z\" class=\"fui-plangraph-decision\"></path>",
            y - 9.0,
            x + 9.0,
            y + 9.0,
            x - 9.0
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

/// The layer over the image: the stripes a hold fills with, each plan's
/// name, a link to its page, and each node.
pub(super) fn cards(locale: &Locale, graph: &PlanGraph, laid: &Laid<'_>) -> String {
    let stripes = if laid.nodes.iter().any(|placed| placed.node.hold.is_some()) {
        format!(
            "<defs><pattern id=\"{}-held\" width=\"8\" height=\"8\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"2.5\" height=\"8\" class=\"fui-plangraph-stripe\"></rect></pattern></defs>",
            Html::text(&graph.id)
        )
    } else {
        String::new()
    };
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
    std::iter::once(stripes)
        .chain(plans)
        .chain(
            laid.nodes
                .iter()
                .map(|placed| node_view(locale, graph, placed)),
        )
        .collect()
}

/// The rows of a node's head: its kind with its icon, its name, its tags,
/// its state with its icon, and its lines, each line's icon on its first
/// row.
fn rows(placed: &Placed<'_>) -> String {
    let face = &placed.face;
    let mut texts = Vec::new();
    let kind_x = match placed.node.kind.glyph() {
        Some(glyph) => {
            texts.push(
                icon_at(
                    glyph,
                    (12.0, KIND_Y - 11.0),
                    GLYPH,
                    "fui-plangraph-glyph is-kind",
                )
                .to_string(),
            );
            12.0 + INDENT
        }
        None => 12.0,
    };
    texts.push(format!(
        "<text x=\"{kind_x:.1}\" y=\"{KIND_Y}\" class=\"fui-plangraph-kind\">{}</text>",
        Html::text(&face.kind)
    ));
    let struck = if placed.state == Some(RunState::EnteredInError) {
        " is-struck"
    } else {
        ""
    };
    let mut row = NAME_Y - LINE;
    for name in &face.name {
        row += LINE;
        texts.push(format!(
            "<text x=\"12\" y=\"{row:.1}\" class=\"fui-plangraph-name{struck}\">{}</text>",
            Html::text(name)
        ));
    }
    for tags in &face.tags {
        row += LINE;
        texts.push(format!(
            "<text x=\"12\" y=\"{row:.1}\" class=\"fui-plangraph-tags\">{}</text>",
            Html::text(tags)
        ));
    }
    if let (Some(state), Some(word)) = (placed.state, &face.state) {
        row += LINE;
        if let Some(glyph) = state.glyph() {
            texts.push(
                icon_at(
                    glyph,
                    (12.0, row - 11.0),
                    GLYPH,
                    "fui-plangraph-glyph is-state",
                )
                .to_string(),
            );
        }
        texts.push(format!(
            "<text x=\"{:.1}\" y=\"{row:.1}\" class=\"fui-plangraph-state\">{}</text>",
            12.0 + INDENT,
            Html::text(word)
        ));
    }
    for line in &face.rows {
        row += LINE;
        if let Some(glyph) = line.glyph {
            texts
                .push(icon_at(glyph, (12.0, row - 11.0), GLYPH, "fui-plangraph-glyph").to_string());
        }
        let x = if line.indented { 12.0 + INDENT } else { 12.0 };
        texts.push(format!(
            "<text x=\"{x:.1}\" y=\"{row:.1}\" class=\"fui-plangraph-quiet{}\">{}</text>",
            line.emphasis.class(),
            Html::text(&line.text)
        ));
    }
    texts.concat()
}

/// The badges on a node's edges, each a circle with its icon: the starts
/// from the top left, the confirmations at the top middle, the due times
/// from the top right, and the ends from the bottom left.
fn badges(placed: &Placed<'_>, width: f64, height: f64) -> String {
    let mut counts = [0.0_f64; 4];
    placed
        .node
        .badges
        .iter()
        .map(|badge| {
            let edge = badge.role.edge();
            let slot = match edge {
                Edge::TopLeft => 0,
                Edge::TopMiddle => 1,
                Edge::TopRight => 2,
                Edge::Bottom => 3,
            };
            let index = counts.get(slot).copied().unwrap_or_default();
            if let Some(count) = counts.get_mut(slot) {
                *count += 1.0;
            }
            let (x, y) = match edge {
                Edge::TopLeft => (22.0 + index * BADGE_STEP, 0.0),
                Edge::TopMiddle => (width / 2.0 + index * BADGE_STEP, 0.0),
                Edge::TopRight => (width - 22.0 - index * BADGE_STEP, 0.0),
                Edge::Bottom => (22.0 + index * BADGE_STEP, height),
            };
            Html::raw(format!(
                "<g class=\"fui-plangraph-badge {}\"><circle cx=\"{x:.1}\" cy=\"{y:.1}\" r=\"{BADGE}\"></circle>{}</g>",
                badge.role.class(),
                icon_at(
                    badge.glyph(),
                    (x - GLYPH / 2.0, y - GLYPH / 2.0),
                    GLYPH,
                    "fui-plangraph-glyph"
                )
            ))
        })
        .collect::<Html>()
        .to_string()
}

/// The drawing of one node: a leaf's card, or a group's head inside the
/// frame the image draws, with its rows and its badges. It is a link to
/// its definition, or to the box of the plan it names, and otherwise an
/// image named by its sentence.
fn node_view(locale: &Locale, graph: &PlanGraph, placed: &Placed<'_>) -> String {
    let node = placed.node;
    let Place {
        x,
        y,
        width,
        height,
    } = placed.place;
    let named = target(graph, node);
    let label = Html::text(sentence(
        locale,
        node,
        placed.state,
        target_name(graph, node),
    ));
    let held = if node.hold.is_some() {
        format!(
            "<rect width=\"{width:.1}\" height=\"{:.1}\" rx=\"8\" fill=\"url(#{}-held)\" class=\"fui-plangraph-held\"></rect>",
            placed.head,
            Html::text(&graph.id)
        )
    } else {
        String::new()
    };
    let frame = if placed.group {
        format!(
            "<rect width=\"{width:.1}\" height=\"{:.1}\" rx=\"8\" class=\"fui-plangraph-hit\"></rect>{held}",
            placed.head
        )
    } else {
        let inner = if placed.state == Some(RunState::Failed) {
            format!(
                "<rect x=\"3.5\" y=\"3.5\" width=\"{:.1}\" height=\"{:.1}\" rx=\"5\" class=\"fui-plangraph-inner\"></rect>",
                width - 7.0,
                placed.head - 7.0
            )
        } else {
            String::new()
        };
        format!(
            "<rect width=\"{width:.1}\" height=\"{:.1}\" rx=\"8\" class=\"fui-plangraph-box\"></rect>{held}{inner}",
            placed.head
        )
    };
    let edge_height = if placed.group { height } else { placed.head };
    let texts = format!("{}{}", rows(placed), badges(placed, width, edge_height));
    let href = node
        .definition
        .as_ref()
        .map(|definition| definition.href.clone())
        .or_else(|| {
            named
                .filter(|plan| plan.id != placed.plan.id)
                .map(|plan| format!("#{}-box", anchor(&graph.id, &plan.id)))
        });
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
        "<g transform=\"translate({x:.1} {y:.1})\" data-key=\"{}\" class=\"{}\">{inner}</g>",
        Html::text(&node.key),
        classes("fui-plangraph-node", placed)
    )
}
