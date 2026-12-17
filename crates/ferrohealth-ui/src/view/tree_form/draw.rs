// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The markup of a tree form: the form, the findings at its top, each node
//! with its fields and its sections, and the buttons that change the tree.

use askama::Template;

use crate::html::{Html, Render as _};
use crate::i18n::{Arg, Locale, Text, Word, tr_with};
use crate::icon::{Glyph, icon};
use crate::view::action_menu::{MenuButton, Trigger, menu_button};
use crate::view::form::hidden_fields;
use crate::view::tree_form::marks::{AddView, MarkerView, Marks, ToolView};
use crate::view::tree_form::place::{Placed, Where, id_of, node_name};
use crate::view::tree_form::pointer::Pointer;
use crate::view::tree_form::{
    ACTION, Action, Admitted, Child, Focus, LIST, NODE, Node, Section, TreeField, TreeForm,
};

/// What one drawing of a form shares: its marks and the control that takes
/// the focus.
struct Drawing<'a> {
    marks: Marks<'a>,
    focus: Option<&'a Focus>,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "form")]
struct FormView<'a> {
    id: &'a str,
    action: &'a str,
    label: &'a str,
    hidden: Html,
    summary: Html,
    body: Html,
    actions: Html,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "node")]
struct NodeView<'a> {
    id: String,
    described: Option<String>,
    pointer: String,
    level: u8,
    kind: &'a str,
    title: &'a str,
    tools: Html,
    findings: Html,
    body: Html,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "section")]
struct SectionView<'a> {
    id: String,
    described: Option<String>,
    pointer: String,
    label: &'a str,
    findings: Html,
    list_name: &'static str,
    marker: Option<String>,
    ordered: bool,
    items: Vec<Html>,
    empty: &'a str,
    add: Html,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "add_item")]
struct AddItemView<'a> {
    name: &'static str,
    value: String,
    words: &'a str,
}

/// Where a node sits: the root, an item of a list, or a member's child.
#[derive(Clone, Copy)]
enum Seat {
    Root,
    Item {
        index: usize,
        count: usize,
        removable: bool,
    },
    Member {
        removable: bool,
    },
}

/// A button in a node's head.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Tool {
    Up,
    Down,
    Remove,
}

impl Drawing<'_> {
    /// The field `field` of the node at `node`, its `first` field, which
    /// takes the focus when the form names it or, as its first, its node.
    fn field(&self, field: &TreeField, node: &Pointer, first: bool) -> Html {
        let at = node.child(field.key.clone());
        let focus = match self.focus {
            Some(Focus::Field(there)) => *there == at,
            Some(Focus::Node(there)) => first && there == node,
            Some(Focus::Action(_)) | None => false,
        };
        self.marks.field(field, &at, focus)
    }

    /// The button of `tool` for the node `name` at `pointer`.
    fn tool(
        &self,
        tool: Tool,
        name: &Word,
        pointer: &Pointer,
        disabled: bool,
        focus: bool,
    ) -> Html {
        let (action, text, glyph) = match tool {
            Tool::Up => (
                Action::Up(pointer.clone()),
                Text::TreeFormUp,
                Glyph::ARROW_UP,
            ),
            Tool::Down => (
                Action::Down(pointer.clone()),
                Text::TreeFormDown,
                Glyph::ARROW_DOWN,
            ),
            Tool::Remove => (
                Action::Remove(pointer.clone()),
                Text::TreeFormRemove,
                Glyph::X,
            ),
        };
        ToolView {
            name: ACTION,
            value: action.to_string(),
            words: tr_with(
                self.marks.locale,
                text,
                &[("label", Arg::from(name.clone()))],
            ),
            disabled,
            focus,
            glyph: icon(glyph, "16"),
        }
        .html()
    }

    /// The buttons in the head of the node `node` at `pointer`, sitting at
    /// `seat`.
    fn tools(&self, node: &Node, pointer: &Pointer, seat: Seat) -> Html {
        let (up, down, remove) = match seat {
            Seat::Root => return Html::empty(),
            Seat::Item {
                index,
                count,
                removable,
            } => (
                Some(index > 0),
                Some(index.saturating_add(1) < count),
                removable,
            ),
            Seat::Member { removable } => (None, None, removable),
        };
        let open = |tool: Tool| match tool {
            Tool::Up => up == Some(true),
            Tool::Down => down == Some(true),
            Tool::Remove => remove,
        };
        let order: &[Tool] = match self.focus {
            Some(Focus::Action(Action::Up(at))) if at == pointer => {
                &[Tool::Up, Tool::Down, Tool::Remove]
            }
            Some(Focus::Action(Action::Down(at))) if at == pointer => {
                &[Tool::Down, Tool::Up, Tool::Remove]
            }
            Some(Focus::Action(Action::Remove(at))) if at == pointer => {
                &[Tool::Remove, Tool::Up, Tool::Down]
            }
            Some(Focus::Node(at)) if at == pointer && node.fields.is_empty() => {
                &[Tool::Up, Tool::Down, Tool::Remove]
            }
            _ => &[],
        };
        let focused = order.iter().copied().find(|tool| open(*tool));
        let name = node_name(self.marks.locale, node);
        let mut out = Html::empty();
        if up.is_some() {
            out = out
                .then(self.tool(
                    Tool::Up,
                    &name,
                    pointer,
                    !open(Tool::Up),
                    focused == Some(Tool::Up),
                ))
                .then(self.tool(
                    Tool::Down,
                    &name,
                    pointer,
                    !open(Tool::Down),
                    focused == Some(Tool::Down),
                ));
        }
        if up.is_some() || remove {
            out = out.then(self.tool(
                Tool::Remove,
                &name,
                pointer,
                !remove,
                focused == Some(Tool::Remove),
            ));
        }
        out
    }

    /// The node `node` at `pointer`, sitting at `seat`, its heading at
    /// `level`.
    fn node(&self, node: &Node, pointer: &Pointer, seat: Seat, level: u8) -> Html {
        let marker = format!("{} {pointer}", node.kind);
        let hidden = hidden_fields(
            &node
                .hidden
                .iter()
                .map(|(key, value)| (pointer.child(key.clone()).to_string(), value.clone()))
                .collect::<Vec<_>>(),
            &[],
        );
        let fields: Html = node
            .fields
            .iter()
            .enumerate()
            .map(|(at, field)| self.field(field, pointer, at == 0))
            .collect();
        let inner = level.saturating_add(1).min(6);
        let children: Html = node
            .children
            .iter()
            .map(|child| {
                self.section(
                    child,
                    pointer,
                    if matches!(seat, Seat::Root) {
                        level
                    } else {
                        inner
                    },
                )
            })
            .collect();
        let body = MarkerView {
            name: NODE,
            value: &marker,
        }
        .html()
        .then(hidden)
        .then(fields)
        .then(children);
        if matches!(seat, Seat::Root) {
            return body;
        }
        let id = id_of(self.marks.form, Where::Node, pointer);
        let findings_id = format!("{id}-findings");
        let findings = self.marks.placed.at(Where::Node, pointer);
        NodeView {
            described: (!findings.is_empty()).then(|| findings_id.clone()),
            findings: self.marks.findings(findings_id, findings),
            id,
            pointer: pointer.to_string(),
            level,
            kind: &node.kind_label,
            title: &node.title,
            tools: self.tools(node, pointer, seat),
            body,
        }
        .html()
    }

    /// The Add of the section at `at`, named `label`, offering `admits`;
    /// disabled when `full`.
    fn add(&self, at: &Pointer, label: &str, admits: &[Admitted], full: bool) -> Html {
        let focus = |admitted: &Admitted| match self.focus {
            Some(Focus::Action(Action::Add { at: there, kind })) => {
                there == at && *kind == admitted.kind
            }
            _ => false,
        };
        match admits {
            [] => Html::empty(),
            [one] => AddView {
                name: ACTION,
                value: Action::Add {
                    at: at.clone(),
                    kind: one.kind.clone(),
                }
                .to_string(),
                words: tr_with(
                    self.marks.locale,
                    Text::TreeFormAdd,
                    &[("kind", Arg::from(one.label.clone()))],
                ),
                disabled: full,
                focus: !full && focus(one),
                glyph: icon(Glyph::PLUS, "16"),
            }
            .html(),
            many => {
                let words = tr_with(
                    self.marks.locale,
                    Text::TreeFormAddTo,
                    &[("label", Arg::from(label.to_owned()))],
                );
                if full {
                    return AddView {
                        name: ACTION,
                        value: String::new(),
                        words,
                        disabled: true,
                        focus: false,
                        glyph: icon(Glyph::PLUS, "16"),
                    }
                    .html();
                }
                let entries: Html = many
                    .iter()
                    .map(|admitted| {
                        AddItemView {
                            name: ACTION,
                            value: Action::Add {
                                at: at.clone(),
                                kind: admitted.kind.clone(),
                            }
                            .to_string(),
                            words: &admitted.label,
                        }
                        .html()
                    })
                    .collect();
                menu_button(
                    self.marks.locale,
                    MenuButton {
                        id: format!("{}-add", id_of(self.marks.form, Where::Section, at)),
                        label: words.text().to_owned(),
                        name: words.text().to_owned(),
                        trigger: Trigger::Labelled {
                            glyph: Glyph::PLUS,
                            words,
                        },
                        copies: false,
                    },
                    entries,
                )
            }
        }
    }

    /// The child section `child` of the node at `node`, its nodes' headings
    /// at `level`.
    fn section(&self, child: &Child, node: &Pointer, level: u8) -> Html {
        let Section {
            key,
            label,
            empty,
            admits,
        } = child.section();
        let at = node.child(key.clone());
        let id = id_of(self.marks.form, Where::Section, &at);
        let findings_id = format!("{id}-findings");
        let findings = self.marks.placed.at(Where::Section, &at);
        let (marker, ordered, items, add) = match child {
            Child::List(list) => {
                let count = list.items.len();
                let removable = count > list.min;
                let items = list
                    .items
                    .iter()
                    .enumerate()
                    .map(|(index, item)| {
                        self.node(
                            item,
                            &at.index(index),
                            Seat::Item {
                                index,
                                count,
                                removable,
                            },
                            level,
                        )
                    })
                    .collect();
                let full = list.max.is_some_and(|max| count >= max);
                (
                    Some(at.to_string()),
                    true,
                    items,
                    self.add(&at, label, admits, full),
                )
            }
            Child::Slot(slot) => match &slot.node {
                Some(item) => (
                    None,
                    false,
                    vec![self.node(
                        item,
                        &at,
                        Seat::Member {
                            removable: !slot.required,
                        },
                        level,
                    )],
                    Html::empty(),
                ),
                None => (None, false, Vec::new(), self.add(&at, label, admits, false)),
            },
        };
        SectionView {
            id,
            described: (!findings.is_empty()).then(|| findings_id.clone()),
            pointer: at.to_string(),
            label,
            findings: self.marks.findings(findings_id, findings),
            list_name: LIST,
            marker,
            ordered,
            items,
            empty,
            add,
        }
        .html()
    }
}

/// Returns the form `form`, drawn in `locale` with its findings where
/// `placed` puts them.
pub(super) fn form<'a>(locale: &'a Locale, form: &'a TreeForm, placed: Placed<'a>) -> Html {
    let drawing = Drawing {
        marks: Marks::new(&form.id, locale, placed),
        focus: form.focus.as_ref(),
    };
    let level = form.heading_level.clamp(2, 6);
    let body = drawing.node(&form.root, &Pointer::root(), Seat::Root, level);
    FormView {
        id: &form.id,
        action: &form.action,
        label: &form.label,
        hidden: hidden_fields(&form.hidden, &[]),
        summary: drawing.marks.summary(form.focus.is_none()),
        body,
        actions: form.actions.clone(),
    }
    .html()
}
