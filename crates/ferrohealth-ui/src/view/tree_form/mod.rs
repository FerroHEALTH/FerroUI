// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The tree form (K2): a nested, repeating document edited as one plain
//! form, drawn from the console's description of each node.
//!
//! A [`Node`] is a group of fields (FerroUI's own fields: a text, a
//! number, a prose or code text area, a select, a checkbox) and of child
//! sections: a [`ChildList`] of nodes in order and a [`ChildSlot`] that
//! holds at most one. A section admits the kinds the console names, so a
//! list of plan items takes groups and tasks, and a group holds a list of
//! its own. Every place has its JSON Pointer (RFC 6901), made here from the
//! members' keys: a field posts its value under its pointer as its `name`,
//! and each node and list posts a marker ([`NODE`], [`LIST`]), so
//! [`posted::Submitted::read`] rebuilds the whole tree from the post with
//! no other knowledge.
//!
//! Add, Remove, Move up and Move down are submit buttons of the form
//! ([`ACTION`]), so with no script a press posts the whole document with
//! the action, and the console answers with the document changed
//! ([`posted::PostedNode::apply`]) and drawn again. They skip the form's
//! own checks (`formnovalidate`). A section with several admitted kinds
//! offers them in an F13 menu of submit buttons.
//!
//! A finding the console's check returns is drawn by its pointer: on the
//! field it names or that holds it, else on the nearest node or section
//! that holds it, else at the top of the form, each with its gravity in
//! shape, colour and word (family rule 12) and its code. The top lists
//! every finding, each placed one a link to its place, so a reader who
//! meets the list first reaches every one (WCAG 2.2 SC 3.3.1). No
//! specification governs the form's layout or its wire: our own design.

mod apply;
mod control;
mod draw;
pub(crate) mod marks;
pub(crate) mod place;
pub mod pointer;
pub mod posted;
pub mod shape;

use std::fmt;
use std::str::FromStr;

use serde::{Deserialize, Serialize};

use crate::html::Html;
use crate::i18n::Locale;
use crate::view::code::Gravity;

use pointer::{Pointer, PointerError};

/// The name every node's marker posts under: its kind and its pointer.
pub const NODE: &str = "ferroui_tree_node";

/// The name every list's marker posts under: its pointer.
pub const LIST: &str = "ferroui_tree_list";

/// The name every checkbox's marker posts under: its pointer, so a box
/// left clear reads as `false`.
pub const CHECK: &str = "ferroui_tree_check";

/// The name the pressed Add, Remove, Move up or Move down posts under.
pub const ACTION: &str = "ferroui_tree_action";

/// The prefix every name of the tree form's own starts with; a post that
/// names another one under it is refused.
pub(crate) const RESERVED: &str = "ferroui_tree_";

/// A node's kind as the post names it, such as `TASK_GROUP`: a token of
/// visible characters with no white space.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Kind(String);

/// Why a text is no [`Kind`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct KindError;

impl fmt::Display for KindError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("a node's kind is a token of visible characters with no white space")
    }
}

impl std::error::Error for KindError {}

impl Kind {
    /// The kind `token`.
    ///
    /// # Errors
    ///
    /// [`KindError`] for an empty token or one holding white space or a
    /// control character, which the post's `kind pointer` pair could not
    /// split.
    pub fn new(token: impl Into<String>) -> Result<Self, KindError> {
        let token = token.into();
        if token.is_empty() || token.chars().any(|c| c.is_whitespace() || c.is_control()) {
            return Err(KindError);
        }
        Ok(Self(token))
    }

    /// The token.
    #[must_use]
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl fmt::Display for Kind {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

impl FromStr for Kind {
    type Err = KindError;

    fn from_str(token: &str) -> Result<Self, Self::Err> {
        Self::new(token)
    }
}

/// A kind a section admits, with the words its Add says, such as
/// "Task group".
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Admitted {
    /// The kind a new node takes.
    pub kind: Kind,
    /// The kind's words.
    pub label: String,
}

impl Admitted {
    /// The kind `kind`, said as `label`.
    #[must_use]
    pub fn new(kind: Kind, label: impl Into<String>) -> Self {
        Self {
            kind,
            label: label.into(),
        }
    }
}

/// What a field's control is and holds.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Control {
    /// A line of text.
    Text(String),
    /// A line of text that is a name or a code, with no spelling check and
    /// no capitals, such as an id.
    Identifier(String),
    /// A number, with the decimal keyboard on a phone.
    Number(String),
    /// A text area for prose, such as a description.
    Prose(String),
    /// A text area in the code face, such as an expression.
    Code(String),
    /// A select: the value in force and each option as its value and its
    /// words. An optional member offers an option of its own for none.
    Choice {
        /// The value in force.
        value: String,
        /// The options, each its value and its words.
        options: Vec<(String, String)>,
    },
    /// A checkbox: `true` posts when it is ticked, and its marker
    /// ([`CHECK`]) makes a clear box read as `false`.
    Check(bool),
}

/// One field of a node: a member holding a value.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TreeField {
    /// The member's key, the last token of the field's pointer.
    pub key: String,
    /// The label.
    pub label: String,
    /// The help line under the control, when there is one.
    pub help: Option<String>,
    /// The control and its value.
    pub control: Control,
}

impl TreeField {
    /// The field `key`, labelled `label`, drawn as `control`.
    #[must_use]
    pub fn new(key: impl Into<String>, label: impl Into<String>, control: Control) -> Self {
        Self {
            key: key.into(),
            label: label.into(),
            help: None,
            control,
        }
    }

    /// This field with the help line `help`.
    #[must_use]
    pub fn help(self, help: impl Into<String>) -> Self {
        Self {
            help: Some(help.into()),
            ..self
        }
    }
}

/// What a child section of a node is: the member it fills, its name, the
/// line it shows while empty and the kinds its Add offers.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Section {
    /// The member's key, the last token of the section's pointer.
    pub key: String,
    /// The section's name, such as "Members".
    pub label: String,
    /// The quiet line the section shows with no child, such as "No members
    /// yet."
    pub empty: String,
    /// The kinds Add offers; none draws no Add.
    pub admits: Vec<Admitted>,
}

impl Section {
    /// The section filling the member `key`, named `label`, saying `empty`
    /// while it holds no child, with no kind to add.
    #[must_use]
    pub fn new(key: impl Into<String>, label: impl Into<String>, empty: impl Into<String>) -> Self {
        Self {
            key: key.into(),
            label: label.into(),
            empty: empty.into(),
            admits: Vec::new(),
        }
    }

    /// This section, whose Add offers `admits`.
    #[must_use]
    pub fn admits(self, admits: Vec<Admitted>) -> Self {
        Self { admits, ..self }
    }
}

/// A list of child nodes in order; each child's pointer is the list's and
/// its index.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ChildList {
    /// The member the list fills, its name and its Add.
    pub section: Section,
    /// The children, in order.
    pub items: Vec<Node>,
    /// The fewest children the list keeps: at that count Remove is
    /// disabled.
    pub min: usize,
    /// The most children the list takes: at that count Add is disabled.
    pub max: Option<usize>,
}

impl ChildList {
    /// The empty list of `section`, with no bound.
    #[must_use]
    pub const fn new(section: Section) -> Self {
        Self {
            section,
            items: Vec::new(),
            min: 0,
            max: None,
        }
    }

    /// This list holding `items`.
    #[must_use]
    pub fn items(self, items: Vec<Node>) -> Self {
        Self { items, ..self }
    }

    /// This list, keeping at least `min` children and taking at most
    /// `max`.
    #[must_use]
    pub fn bounds(self, min: usize, max: Option<usize>) -> Self {
        Self { min, max, ..self }
    }
}

/// A member that holds at most one child node, such as a plan's body; the
/// child's pointer is the member's.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ChildSlot {
    /// The member, its name and its Add while it is empty.
    pub section: Section,
    /// The child, when the member holds one.
    pub node: Option<Box<Node>>,
    /// Whether the member must hold a child: then its child has no Remove.
    pub required: bool,
}

impl ChildSlot {
    /// The empty, optional member of `section`.
    #[must_use]
    pub const fn new(section: Section) -> Self {
        Self {
            section,
            node: None,
            required: false,
        }
    }

    /// This member holding `node`.
    #[must_use]
    pub fn node(self, node: Node) -> Self {
        Self {
            node: Some(Box::new(node)),
            ..self
        }
    }

    /// This member, which must hold a child.
    #[must_use]
    pub fn required(self) -> Self {
        Self {
            required: true,
            ..self
        }
    }
}

/// A child section of a node.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Child {
    /// Children in order.
    List(ChildList),
    /// At most one child.
    Slot(ChildSlot),
}

impl Child {
    /// The section's member, name and Add.
    #[must_use]
    pub const fn section(&self) -> &Section {
        match self {
            Self::List(list) => &list.section,
            Self::Slot(slot) => &slot.section,
        }
    }
}

/// One node of the document: its kind, its fields and its child sections.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Node {
    /// The kind, posted with the node's marker.
    pub kind: Kind,
    /// The kind's words, which open the node's heading.
    pub kind_label: String,
    /// The node's own name, such as its id; empty for none.
    pub title: String,
    /// The fields, in order.
    pub fields: Vec<TreeField>,
    /// Members the form carries and draws no control for, each its key and
    /// value.
    pub hidden: Vec<(String, String)>,
    /// The child sections, in order, after the fields.
    pub children: Vec<Child>,
}

impl Node {
    /// The node of `kind`, said as `kind_label`, with nothing in it.
    #[must_use]
    pub fn new(kind: Kind, kind_label: impl Into<String>) -> Self {
        Self {
            kind,
            kind_label: kind_label.into(),
            title: String::new(),
            fields: Vec::new(),
            hidden: Vec::new(),
            children: Vec::new(),
        }
    }

    /// This node, named `title`.
    #[must_use]
    pub fn title(self, title: impl Into<String>) -> Self {
        Self {
            title: title.into(),
            ..self
        }
    }

    /// This node with `field` after its fields.
    #[must_use]
    pub fn field(mut self, field: TreeField) -> Self {
        self.fields.push(field);
        self
    }

    /// This node carrying the member `key` with `value`, drawn as no
    /// control.
    #[must_use]
    pub fn hidden(mut self, key: impl Into<String>, value: impl Into<String>) -> Self {
        self.hidden.push((key.into(), value.into()));
        self
    }

    /// This node with `child` after its child sections.
    #[must_use]
    pub fn child(mut self, child: Child) -> Self {
        self.children.push(child);
        self
    }
}

/// One finding of the console's check, keyed by the JSON Pointer of the
/// place it is about.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TreeFinding {
    /// The pointer as the check wrote it; one that is not a JSON Pointer
    /// is drawn at the top.
    pub pointer: String,
    /// How grave it is.
    pub gravity: Gravity,
    /// Its code, such as `D3`, drawn in the code face.
    pub code: String,
    /// What it says, a sentence.
    pub message: String,
}

/// What a button of the form asks for, posted as [`ACTION`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Action {
    /// Adds a node of `kind` at the end of the list, or into the empty
    /// member, `at`.
    Add {
        /// The list's or the member's pointer.
        at: Pointer,
        /// The new node's kind.
        kind: Kind,
    },
    /// Removes the node at the pointer.
    Remove(Pointer),
    /// Moves the node at the pointer one place up its list.
    Up(Pointer),
    /// Moves the node at the pointer one place down its list.
    Down(Pointer),
}

/// Why a posted action is no [`Action`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ActionError {
    /// The verb is none the form draws, or a part is missing.
    Unknown,
    /// The pointer does not read.
    Pointer(PointerError),
    /// The kind does not read.
    Kind(KindError),
}

impl fmt::Display for ActionError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Unknown => f.write_str("the tree form's action is not one it draws"),
            Self::Pointer(_) => f.write_str("the tree form's action names no JSON Pointer"),
            Self::Kind(_) => f.write_str("the tree form's action names no kind"),
        }
    }
}

impl std::error::Error for ActionError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Unknown => None,
            Self::Pointer(cause) => Some(cause),
            Self::Kind(cause) => Some(cause),
        }
    }
}

impl fmt::Display for Action {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Add { at, kind } => write!(f, "add {kind} {at}"),
            Self::Remove(at) => write!(f, "remove {at}"),
            Self::Up(at) => write!(f, "up {at}"),
            Self::Down(at) => write!(f, "down {at}"),
        }
    }
}

impl FromStr for Action {
    type Err = ActionError;

    /// Reads the value a button posts: `add <kind> <pointer>`,
    /// `remove <pointer>`, `up <pointer>` or `down <pointer>`.
    fn from_str(text: &str) -> Result<Self, Self::Err> {
        let (verb, rest) = text.split_once(' ').ok_or(ActionError::Unknown)?;
        let at = |text: &str| Pointer::parse(text).map_err(ActionError::Pointer);
        Ok(match verb {
            "add" => {
                let (kind, pointer) = rest.split_once(' ').ok_or(ActionError::Unknown)?;
                Self::Add {
                    at: at(pointer)?,
                    kind: Kind::new(kind).map_err(ActionError::Kind)?,
                }
            }
            "remove" => Self::Remove(at(rest)?),
            "up" => Self::Up(at(rest)?),
            "down" => Self::Down(at(rest)?),
            _ => return Err(ActionError::Unknown),
        })
    }
}

/// The control a drawn form gives the focus to (`autofocus`), such as the
/// one the reader pressed before the page was drawn again.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Focus {
    /// The control of the field at the pointer.
    Field(Pointer),
    /// The node at the pointer: its first field, else its first button
    /// that can be pressed.
    Node(Pointer),
    /// The button that asks for the action; a Move that can no longer be
    /// taken passes the focus to the node's other Move, then to its
    /// Remove.
    Action(Action),
}

/// What a tree form draws.
#[derive(Debug, Clone)]
pub struct TreeForm {
    /// The form's id, which every id inside it starts with.
    pub id: String,
    /// Where the form posts.
    pub action: String,
    /// The form's accessible name, such as "Work plan admission".
    pub label: String,
    /// The heading level of the root's child nodes, 2 to 6; each level of
    /// nesting goes one down, to 6 at most.
    pub heading_level: u8,
    /// Hidden fields the console's route needs, each its name and value,
    /// such as a request token.
    pub hidden: Vec<(String, String)>,
    /// The document's root node, drawn with no heading of its own.
    pub root: Node,
    /// The findings to draw.
    pub findings: Vec<TreeFinding>,
    /// The control that takes the focus; `None` gives it to the list of
    /// findings when there is one.
    pub focus: Option<Focus>,
    /// The console's own buttons at the foot of the form, such as Check
    /// and Save.
    pub actions: Html,
}

/// Returns the tree form `form` drawn in `locale`: the list of its
/// findings, its root's fields and sections with every node inside them,
/// each finding on its place, and the console's buttons.
///
/// # Examples
///
/// ```
/// use ferrohealth_ui::html::Html;
/// use ferrohealth_ui::i18n::Locale;
/// use ferrohealth_ui::view::tree_form::{
///     Admitted, Child, ChildList, Control, Kind, Node, Section, TreeField, TreeForm, tree_form,
/// };
///
/// let kind = |token: &str| Kind::new(token).expect("a kind");
/// let task = Node::new(kind("TASK"), "Task")
///     .title("check-pulse")
///     .field(TreeField::new("id", "Id", Control::Identifier(String::from("check-pulse"))));
/// let members = Section::new("members", "Members", "No members yet.")
///     .admits(vec![Admitted::new(kind("TASK"), "Task")]);
/// let members = ChildList::new(members).items(vec![task]);
/// let root = Node::new(kind("PLAN"), "Plan").child(Child::List(members));
/// let form = TreeForm { id: String::from("plan"), action: String::from("/plans/draft"),
///     label: String::from("Plan"), heading_level: 2, hidden: Vec::new(), root,
///     findings: Vec::new(), focus: None, actions: Html::empty() };
/// let html = tree_form(&Locale::default(), &form);
/// assert!(html.as_str().contains(r#"name="/members/0/id""#));
/// ```
#[must_use]
pub fn tree_form(locale: &Locale, form: &TreeForm) -> Html {
    let placed = place::placed(locale, form);
    draw::form(locale, form, placed)
}

#[cfg(test)]
mod tests {
    use super::{Action, Kind, KindError};
    use crate::view::tree_form::pointer::Pointer;

    #[test]
    fn a_kind_is_a_token_with_no_white_space() {
        assert_eq!(
            "TASK_GROUP",
            Kind::new("TASK_GROUP").expect("a kind").as_str()
        );
        assert_eq!(Err(KindError), Kind::new(""));
        assert_eq!(Err(KindError), Kind::new("TASK GROUP"));
        assert_eq!(Err(KindError), Kind::new("TASK\tGROUP"));
        assert_eq!(Err(KindError), Kind::new("A\u{7}"));
    }

    #[test]
    fn every_action_reads_back_as_it_is_written() {
        let at = Pointer::root().child("plans").index(0).child("a b");
        for action in [
            Action::Add {
                at: at.clone(),
                kind: Kind::new("TASK").expect("a kind"),
            },
            Action::Remove(at.clone()),
            Action::Up(at.clone()),
            Action::Down(at),
            Action::Remove(Pointer::root()),
        ] {
            assert_eq!(Ok(action.clone()), action.to_string().parse());
        }
    }

    #[test]
    fn an_action_the_form_does_not_draw_is_refused() {
        for text in [
            "",
            "add",
            "add TASK",
            "add TASK plans",
            "drop /plans/0",
            "up plans/0",
            "remove /a~2",
            "remove",
        ] {
            assert!(text.parse::<Action>().is_err(), "{text:?}");
        }
    }
}
