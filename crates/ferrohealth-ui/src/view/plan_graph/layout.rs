// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The plan graph's layout: each node's size from its lines and children,
//! its place inside its plan's box, the joins between nodes, and the
//! plans side by side.

use crate::view::flow::layout::{Place, fit, units};

use crate::i18n::Locale;

use super::{PlanBox, PlanGraph, PlanNode};

/// A leaf card's width.
pub(super) const CARD: f64 = 216.0;
/// The padding inside a group's frame.
const PAD: f64 = 12.0;
/// The gap between two stacked nodes, which the arrow joining them spans.
const STEP: f64 = 28.0;
/// The gap between two nodes side by side.
const SIDE: f64 = 20.0;
/// The room a bar takes above and below the nodes it joins.
const FORK: f64 = 20.0;
/// The height of a plan's head, which holds its name.
pub(super) const PLAN_HEAD: f64 = 40.0;
/// The padding inside a plan's box.
const PLAN_PAD: f64 = 16.0;
/// The gap between two plans, which their references cross.
const PLAN_GAP: f64 = 120.0;
/// The baseline of a node's kind line.
pub(super) const KIND_Y: f64 = 18.0;
/// The baseline of a node's name.
pub(super) const NAME_Y: f64 = 36.0;
/// The height of each line under the name.
pub(super) const LINE: f64 = 17.0;
/// The room under a node's last line.
const FOOT: f64 = 12.0;

/// One node of the drawing in its place.
#[derive(Debug)]
pub(super) struct Placed<'g> {
    /// The node.
    pub(super) node: &'g PlanNode,
    /// The plan it belongs to.
    pub(super) plan: &'g PlanBox,
    /// Where it sits.
    pub(super) place: Place,
    /// The height of its head, its rows; a leaf's whole height.
    pub(super) head: f64,
    /// What its head says, row by row.
    pub(super) face: Face,
    /// Whether it is drawn as a group.
    pub(super) group: bool,
}

/// A join between nodes, drawn in the image.
#[derive(Debug, Clone, Copy)]
pub(super) enum Join {
    /// An arrow down from one stacked node to the next, dashed into a
    /// discretionary node.
    Step {
        /// The arrow's column.
        x: f64,
        /// Where it leaves the node above.
        from: f64,
        /// Where it enters the node below.
        to: f64,
        /// Whether the node below is discretionary.
        discretionary: bool,
    },
    /// A line down between a bar and a node side by side.
    Stub {
        /// The line's column.
        x: f64,
        /// Its top.
        from: f64,
        /// Its foot.
        to: f64,
        /// Whether the node it reaches is discretionary.
        discretionary: bool,
    },
    /// A bar across the nodes side by side, thick for a parallel group.
    Bar {
        /// The bar's height.
        y: f64,
        /// Its left end.
        from: f64,
        /// Its right end.
        to: f64,
        /// Whether the group is parallel.
        parallel: bool,
    },
    /// The diamond of a choice, on its first bar.
    Decision {
        /// Its centre's left.
        x: f64,
        /// Its centre's top.
        y: f64,
    },
}

/// One plan in its place, with its nodes and joins.
#[derive(Debug)]
pub(super) struct PlacedPlan<'g> {
    /// The plan.
    pub(super) plan: &'g PlanBox,
    /// Where its box sits.
    pub(super) place: Place,
}

/// The whole drawing laid out.
#[derive(Debug)]
pub(super) struct Laid<'g> {
    /// The plans, left to right.
    pub(super) plans: Vec<PlacedPlan<'g>>,
    /// Every node, each before its children.
    pub(super) nodes: Vec<Placed<'g>>,
    /// The joins between nodes.
    pub(super) joins: Vec<Join>,
    /// The drawing's width.
    pub(super) width: f64,
    /// The drawing's height.
    pub(super) height: f64,
}

/// A node with its size, and its children's.
struct Sized<'g> {
    node: &'g PlanNode,
    width: f64,
    height: f64,
    face: Face,
    children: Vec<Self>,
}

/// The width a character of a node's name takes, and of its quiet lines,
/// in the drawing's units.
pub(super) const NAME_CHAR: f64 = 7.2;
const LINE_CHAR: f64 = 6.4;
/// The most rows a node's name takes, and each of its quiet lines.
const NAME_ROWS: usize = 2;
const LINE_ROWS: usize = 3;

/// How many characters fit in `width` at `per` units a character, inside
/// a node's padding.
pub(super) fn most(width: f64, per: f64) -> usize {
    let mut count = 0_usize;
    let mut used = per;
    while used <= width - 24.0 {
        count += 1;
        used += per;
    }
    count
}

/// `text` broken between words into rows of at most `most` characters, at
/// most `rows` of them; a word longer than a row, and the last row of a
/// text longer than `rows`, end in an ellipsis.
fn wrap(text: &str, most: usize, rows: usize) -> Vec<String> {
    let mut wrapped: Vec<String> = Vec::new();
    for word in text.split_whitespace() {
        match wrapped.last_mut() {
            Some(row) if row.chars().count() + 1 + word.chars().count() <= most => {
                row.push(' ');
                row.push_str(word);
            }
            _ => wrapped.push(word.to_owned()),
        }
    }
    if wrapped.len() > rows {
        let rest = wrapped.split_off(rows).join(" ");
        if let Some(last) = wrapped.last_mut() {
            *last = format!("{last} {rest}");
        }
    }
    wrapped.into_iter().map(|row| fit(&row, most)).collect()
}

/// What a node's head says, row by row, broken to its width.
#[derive(Debug)]
pub(super) struct Face {
    /// Its kind's word.
    pub(super) kind: String,
    /// Its name's rows.
    pub(super) name: Vec<String>,
    /// Its state's word.
    pub(super) state: Option<String>,
    /// The rows of its quiet lines, one after the other.
    pub(super) lines: Vec<String>,
}

impl Face {
    /// The face of `node` of `graph` in a head `width` wide.
    fn of(locale: &Locale, graph: &PlanGraph, node: &PlanNode, width: f64) -> Self {
        let (name_most, line_most) = (most(width, NAME_CHAR), most(width, LINE_CHAR));
        Self {
            kind: fit(node.kind.word(locale).text(), line_most),
            name: wrap(&node.name, name_most, NAME_ROWS),
            state: node
                .state
                .as_ref()
                .map(|shown| fit(shown.word.text(), line_most.saturating_sub(2))),
            lines: super::lines(locale, node, super::target_name(graph, node))
                .iter()
                .flat_map(|line| wrap(line, line_most, LINE_ROWS))
                .collect(),
        }
    }

    /// The height of the head that holds it.
    pub(super) fn height(&self) -> f64 {
        let rows = self.name.len().saturating_sub(1)
            + usize::from(self.state.is_some())
            + self.lines.len();
        NAME_Y + LINE * units(rows) + FOOT
    }
}

/// The size of `node` and of every node under it.
fn size<'g>(locale: &Locale, graph: &PlanGraph, node: &'g PlanNode) -> Sized<'g> {
    let children: Vec<Sized<'g>> = node
        .children
        .iter()
        .map(|child| size(locale, graph, child))
        .collect();
    if !node.is_group() {
        let face = Face::of(locale, graph, node, CARD);
        return Sized {
            node,
            width: CARD,
            height: face.height(),
            face,
            children,
        };
    }
    let count = units(children.len());
    let (inner_width, inner_height) = if children.is_empty() {
        (0.0, 0.0)
    } else if node.kind.side_by_side() {
        (
            children.iter().map(|child| child.width).sum::<f64>() + (count - 1.0) * SIDE,
            children
                .iter()
                .map(|child| child.height)
                .fold(0.0, f64::max)
                + 2.0 * FORK,
        )
    } else {
        (
            children.iter().map(|child| child.width).fold(0.0, f64::max),
            children.iter().map(|child| child.height).sum::<f64>() + (count - 1.0) * STEP,
        )
    };
    let below = if children.is_empty() { 0.0 } else { PAD };
    let width = CARD.max(inner_width + 2.0 * PAD);
    let face = Face::of(locale, graph, node, width);
    Sized {
        node,
        width,
        height: face.height() + inner_height + below,
        face,
        children,
    }
}

/// What placing a plan's nodes writes to.
struct Placing<'l, 'g> {
    plan: &'g PlanBox,
    nodes: &'l mut Vec<Placed<'g>>,
    joins: &'l mut Vec<Join>,
}

/// Places `sized` with its top left at `(x, y)`, then its children and
/// the joins between them.
fn place<'g>(sized: Sized<'g>, x: f64, y: f64, out: &mut Placing<'_, 'g>) {
    let Sized {
        node,
        width,
        height,
        face,
        children,
    } = sized;
    let head = face.height();
    let group = node.is_group();
    out.nodes.push(Placed {
        node,
        plan: out.plan,
        place: Place {
            x,
            y,
            width,
            height,
        },
        head,
        face,
        group,
    });
    if !group || children.is_empty() {
        return;
    }
    let middle = x + width / 2.0;
    let top = y + head;
    if node.kind.side_by_side() {
        place_side_by_side(node, children, (middle, top), out);
    } else {
        let mut at = top;
        for (index, child) in children.into_iter().enumerate() {
            if index > 0 {
                out.joins.push(Join::Step {
                    x: middle,
                    from: at - STEP,
                    to: at,
                    discretionary: child.node.discretionary,
                });
            }
            let (left, tall) = (middle - child.width / 2.0, child.height);
            place(child, left, at, out);
            at += tall + STEP;
        }
    }
}

/// Places `children` of the group `node` side by side under the head
/// whose foot's middle is `(middle, top)`, between two bars.
fn place_side_by_side<'g>(
    node: &PlanNode,
    children: Vec<Sized<'g>>,
    (middle, top): (f64, f64),
    out: &mut Placing<'_, 'g>,
) {
    let count = units(children.len());
    let total = children.iter().map(|child| child.width).sum::<f64>() + (count - 1.0) * SIDE;
    let tallest = children
        .iter()
        .map(|child| child.height)
        .fold(0.0, f64::max);
    let fork = top + FORK / 2.0;
    let join = top + FORK + tallest + FORK / 2.0;
    let mut left = middle - total / 2.0;
    let mut centres = Vec::with_capacity(children.len());
    for child in children {
        let (wide, tall) = (child.width, child.height);
        let centre = left + wide / 2.0;
        let discretionary = child.node.discretionary;
        out.joins.push(Join::Stub {
            x: centre,
            from: fork,
            to: top + FORK,
            discretionary,
        });
        out.joins.push(Join::Stub {
            x: centre,
            from: top + FORK + tall,
            to: join,
            discretionary,
        });
        place(child, left, top + FORK, out);
        centres.push(centre);
        left += wide + SIDE;
    }
    out.joins.push(Join::Stub {
        x: middle,
        from: top,
        to: fork,
        discretionary: false,
    });
    let parallel = node.kind == super::NodeKind::Parallel;
    if let (Some(first), Some(last)) = (centres.first(), centres.last()) {
        for y in [fork, join] {
            out.joins.push(Join::Bar {
                y,
                from: first.min(middle),
                to: last.max(middle),
                parallel,
            });
        }
    }
    if !parallel {
        out.joins.push(Join::Decision { x: middle, y: fork });
    }
}

/// Lays `graph` out: its plans side by side, top aligned, each with its
/// tree inside.
pub(super) fn layout<'g>(locale: &Locale, graph: &'g PlanGraph) -> Laid<'g> {
    let mut plans = Vec::with_capacity(graph.plans.len());
    let mut nodes = Vec::new();
    let mut joins = Vec::new();
    let mut left = 0.0;
    let mut height: f64 = PLAN_HEAD;
    for plan in &graph.plans {
        let sized = size(locale, graph, &plan.root);
        let width = sized.width + 2.0 * PLAN_PAD;
        let tall = PLAN_HEAD + sized.height + PLAN_PAD;
        place(
            sized,
            left + PLAN_PAD,
            PLAN_HEAD,
            &mut Placing {
                plan,
                nodes: &mut nodes,
                joins: &mut joins,
            },
        );
        plans.push(PlacedPlan {
            plan,
            place: Place {
                x: left,
                y: 0.0,
                width,
                height: tall,
            },
        });
        height = height.max(tall);
        left += width + PLAN_GAP;
    }
    let width = (left - PLAN_GAP).max(CARD);
    Laid {
        plans,
        nodes,
        joins,
        width,
        height,
    }
}

#[cfg(test)]
mod tests {
    use super::{CARD, Join, layout};
    use crate::i18n::Locale;
    use crate::view::plan_graph::{NodeKind, PlanBox, PlanGraph, PlanNode};

    fn graph(root: PlanNode) -> PlanGraph {
        PlanGraph {
            id: String::from("g"),
            label: String::new(),
            list_label: String::new(),
            plans: vec![PlanBox {
                id: String::from("a"),
                name: String::from("A"),
                href: String::from("/a"),
                root,
            }],
        }
    }

    fn task(key: &str) -> PlanNode {
        PlanNode::new(key, NodeKind::Task, key)
    }

    #[test]
    fn a_sequence_stacks_its_items_on_one_column_joined_by_one_arrow_each() {
        let mut root = PlanNode::new("s", NodeKind::Sequential, "Steps");
        root.children = vec![task("one"), task("two"), task("three")];
        let shown = graph(root);
        let laid = layout(&Locale::default(), &shown);
        let lefts: Vec<f64> = laid.nodes.iter().skip(1).map(|n| n.place.x).collect();
        assert_eq!(vec![lefts[0]; 3], lefts, "one column");
        let tops: Vec<f64> = laid.nodes.iter().skip(1).map(|n| n.place.y).collect();
        assert!(tops.windows(2).all(|pair| pair[0] < pair[1]), "{tops:?}");
        let steps = laid
            .joins
            .iter()
            .filter(|join| matches!(join, Join::Step { .. }))
            .count();
        assert_eq!(2, steps);
    }

    #[test]
    fn a_parallel_group_sets_its_items_side_by_side_between_two_thick_bars() {
        let mut root = PlanNode::new("p", NodeKind::Parallel, "Together");
        root.children = vec![task("one"), task("two")];
        let shown = graph(root);
        let laid = layout(&Locale::default(), &shown);
        let tops: Vec<f64> = laid.nodes.iter().skip(1).map(|n| n.place.y).collect();
        assert_eq!(tops[0], tops[1], "one row");
        assert!(
            laid.nodes[0].place.width >= 2.0 * CARD,
            "the group holds both"
        );
        let bars: Vec<bool> = laid
            .joins
            .iter()
            .filter_map(|join| match join {
                Join::Bar { parallel, .. } => Some(*parallel),
                _ => None,
            })
            .collect();
        assert_eq!(vec![true, true], bars);
        assert!(
            !laid
                .joins
                .iter()
                .any(|join| matches!(join, Join::Decision { .. })),
            "a parallel group has no diamond"
        );
    }

    #[test]
    fn a_choice_draws_its_diamond_and_plans_sit_side_by_side_top_aligned() {
        let mut root = PlanNode::new("c", NodeKind::Choice, "Which");
        root.children = vec![
            PlanNode::new("b1", NodeKind::Branch, "x > 1"),
            PlanNode::new("b2", NodeKind::Branch, "x <= 1"),
        ];
        let mut shown = graph(root);
        shown.plans.push(PlanBox {
            id: String::from("b"),
            name: String::from("B"),
            href: String::from("/b"),
            root: task("lone"),
        });
        let laid = layout(&Locale::default(), &shown);
        assert_eq!(
            1,
            laid.joins
                .iter()
                .filter(|join| matches!(join, Join::Decision { .. }))
                .count()
        );
        let (first, second) = (&laid.plans[0].place, &laid.plans[1].place);
        assert_eq!(first.y, second.y);
        assert!(second.x > first.x + first.width, "the plans never overlap");
        let again = layout(&Locale::default(), &shown);
        let places = |laid: &super::Laid<'_>| {
            laid.nodes
                .iter()
                .map(|n| (n.place.x, n.place.y))
                .collect::<Vec<_>>()
        };
        assert_eq!(places(&laid), places(&again), "a layout is deterministic");
    }

    #[test]
    fn a_long_line_breaks_between_words_and_its_last_row_ends_in_an_ellipsis() {
        assert_eq!(
            vec!["every 3 h,", "at most 4"],
            super::wrap("every 3 h, at most 4", 10, 3)
        );
        assert_eq!(
            vec!["one two", "three fo\u{2026}"],
            super::wrap("one two three four five", 9, 2)
        );
        assert_eq!(vec!["abcdefgh\u{2026}"], super::wrap("abcdefghijkl", 9, 2));
        assert_eq!(Vec::<String>::new(), super::wrap("", 9, 2));
    }
}
