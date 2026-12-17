// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The markup of a tree form: the form, the findings at its top, each node
//! with its fields and its sections, and the buttons that change the tree.

use askama::Template;

use crate::html::{Html, Render as _};
use crate::i18n::{Arg, Locale, Text, Word, tr, tr_with};
use crate::icon::{Glyph, icon};
use crate::view::action_menu::{MenuButton, Trigger, menu_button};
use crate::view::code::Gravity;
use crate::view::form::{Field, check, described_by, error_id, hidden_fields, keyed_check_field};
use crate::view::tree_form::control::{Bound, control};
use crate::view::tree_form::place::{Link, Placed, Where, id_of, node_name};
use crate::view::tree_form::pointer::Pointer;
use crate::view::tree_form::{
    ACTION, Action, Admitted, Child, Control, Focus, LIST, NODE, Node, Section, TreeField,
    TreeFinding, TreeForm,
};

/// The words a tree form draws for a finding's gravity and place.
struct Words {
    error: Word,
    warning: Word,
    whole: Word,
}

impl Words {
    fn of(locale: &Locale) -> Self {
        Self {
            error: tr(locale, Text::DiagnosticsError),
            warning: tr(locale, Text::DiagnosticsWarning),
            whole: tr(locale, Text::DiagnosticsWhole),
        }
    }

    /// The tone class, the glyph and the word of `gravity`.
    fn gravity(&self, gravity: Gravity) -> (&'static str, Html, Word) {
        match gravity {
            Gravity::Error => (
                "fui-tone-bad",
                icon(Glyph::CIRCLE_X, "14"),
                self.error.clone(),
            ),
            Gravity::Warning => (
                "fui-tone-warn",
                icon(Glyph::TRIANGLE_ALERT, "14"),
                self.warning.clone(),
            ),
        }
    }
}

/// What one drawing of a form shares: its id, its locale, its words, the
/// place of every finding and the control that takes the focus.
struct Drawing<'a> {
    form: &'a str,
    locale: &'a Locale,
    words: Words,
    placed: Placed<'a>,
    focus: Option<&'a Focus>,
}

/// A finding as a row draws it.
struct Row<'a> {
    tone: &'static str,
    glyph: Html,
    word: Word,
    code: &'a str,
    message: &'a str,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "findings")]
struct FindingsView<'a> {
    id: String,
    rows: Vec<Row<'a>>,
}

/// A finding as the list at the top draws it, with its place.
struct SummaryRow<'a> {
    tone: &'static str,
    glyph: Html,
    word: Word,
    code: &'a str,
    message: &'a str,
    place: Option<Link>,
    pointer: Html,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "summary")]
struct SummaryView<'a> {
    id: String,
    focus: bool,
    title: Word,
    rows: Vec<SummaryRow<'a>>,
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
#[template(path = "tree_form/tree_form.html", block = "marker")]
struct MarkerView<'a> {
    name: &'static str,
    value: &'a str,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "tool")]
struct ToolView {
    name: &'static str,
    value: String,
    words: Word,
    disabled: bool,
    focus: bool,
    glyph: Html,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "add")]
struct AddView {
    name: &'static str,
    value: String,
    words: Word,
    disabled: bool,
    focus: bool,
    glyph: Html,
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
    /// The list of `findings` drawn under a place, with the id `id`;
    /// nothing for none.
    fn findings(&self, id: String, findings: &[&TreeFinding]) -> Html {
        if findings.is_empty() {
            return Html::empty();
        }
        let rows = findings
            .iter()
            .map(|finding| {
                let (tone, glyph, word) = self.words.gravity(finding.gravity);
                Row {
                    tone,
                    glyph,
                    word,
                    code: &finding.code,
                    message: &finding.message,
                }
            })
            .collect();
        FindingsView { id, rows }.html()
    }

    /// Whether the focus goes to the field at `pointer`, the `first` field
    /// of the node at `node`.
    fn field_focus(&self, pointer: &Pointer, node: &Pointer, first: bool) -> bool {
        match self.focus {
            Some(Focus::Field(at)) => at == pointer,
            Some(Focus::Node(at)) => first && at == node,
            Some(Focus::Action(_)) | None => false,
        }
    }

    /// The field `field` of the node at `node`, its `first` field.
    fn field(&self, field: &TreeField, node: &Pointer, first: bool) -> Html {
        let at = node.child(field.key.clone());
        let id = id_of(self.form, Where::Field, &at);
        let findings = self.placed.at(Where::Field, &at);
        let invalid = findings
            .iter()
            .any(|finding| finding.gravity == Gravity::Error);
        let described = described_by(&id, field.help.is_some(), !findings.is_empty());
        let focus = self.field_focus(&at, node, first);
        let name = at.to_string();
        let control = control(
            &field.control,
            Bound {
                id: &id,
                name: &name,
                described,
                invalid,
                focus,
            },
        );
        let lines = self.findings(error_id(&id), findings);
        if matches!(field.control, Control::Check(_)) {
            let checkbox = match &field.help {
                Some(help) => keyed_check_field(id, field.label.clone(), help.clone(), control),
                None => check(&id, field.label.clone(), control),
            };
            return Html::raw(String::from("<div class=\"fui-field\">"))
                .then(checkbox)
                .then(lines)
                .then(Html::raw(String::from("</div>")));
        }
        Field::new(id, field.label.clone())
            .help_if(field.help.clone())
            .after(lines)
            .view(control)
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
            words: tr_with(self.locale, text, &[("label", Arg::from(name.clone()))]),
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
        let name = node_name(self.locale, node);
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
        let id = id_of(self.form, Where::Node, pointer);
        let findings_id = format!("{id}-findings");
        let findings = self.placed.at(Where::Node, pointer);
        NodeView {
            described: (!findings.is_empty()).then(|| findings_id.clone()),
            findings: self.findings(findings_id, findings),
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
                    self.locale,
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
                    self.locale,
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
                    self.locale,
                    MenuButton {
                        id: format!("{}-add", id_of(self.form, Where::Section, at)),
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
        let id = id_of(self.form, Where::Section, &at);
        let findings_id = format!("{id}-findings");
        let findings = self.placed.at(Where::Section, &at);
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
            findings: self.findings(findings_id, findings),
            list_name: LIST,
            marker,
            ordered,
            items,
            empty,
            add,
        }
        .html()
    }

    /// The list of every finding at the top of the form, `focus`ed when
    /// nothing else takes the focus; nothing for none.
    fn summary(&self, focus: bool) -> Html {
        if self.placed.summary.is_empty() {
            return Html::empty();
        }
        let rows = self
            .placed
            .summary
            .iter()
            .map(|(finding, place)| {
                let (tone, glyph, word) = self.words.gravity(finding.gravity);
                SummaryRow {
                    tone,
                    glyph,
                    word,
                    code: &finding.code,
                    message: &finding.message,
                    place: place.clone(),
                    pointer: if finding.pointer.is_empty() {
                        Html::from(self.words.whole.clone())
                    } else {
                        Html::text(&finding.pointer)
                    },
                }
            })
            .collect();
        SummaryView {
            id: format!("{}-findings", self.form),
            focus,
            title: tr_with(
                self.locale,
                Text::TreeFormFindings,
                &[("count", self.placed.summary.len().into())],
            ),
            rows,
        }
        .html()
    }
}

/// Returns the form `form`, drawn in `locale` with its findings where
/// `placed` puts them.
pub(super) fn form<'a>(locale: &'a Locale, form: &'a TreeForm, placed: Placed<'a>) -> Html {
    let drawing = Drawing {
        form: &form.id,
        locale,
        words: Words::of(locale),
        placed,
        focus: form.focus.as_ref(),
    };
    let level = form.heading_level.clamp(2, 6);
    let body = drawing.node(&form.root, &Pointer::root(), Seat::Root, level);
    FormView {
        id: &form.id,
        action: &form.action,
        label: &form.label,
        hidden: hidden_fields(&form.hidden, &[]),
        summary: drawing.summary(form.focus.is_none()),
        body,
        actions: form.actions.clone(),
    }
    .html()
}
