// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The decision table editor (K3): input and output columns, rows of
//! entries and the table's own fields, such as its hit policy, edited as
//! one plain form.
//!
//! The console describes the table as data: its fields (K2's
//! [`TreeField`]s, so a hit policy is a choice and a completeness flag a
//! checkbox), the input and the output columns, each with its own fields
//! (a name, an expression, a type), and the rows, each with its own fields
//! (a name) and one entry per input and per output. Every field and entry
//! posts its value under its JSON Pointer (RFC 6901) as its `name`, inside
//! the table's pointer in the console's document, and every column and row
//! posts a marker ([`COLUMN`], [`ROW`]), so [`posted::Submitted::read`]
//! rebuilds the table from the post with no other knowledge.
//!
//! Add row, Add on each side, a column's Remove, and a row's Move up, Move
//! down and Remove are submit buttons of the form ([`ACTION`]), so with no
//! script a press posts the whole table and the console answers with it
//! changed ([`posted::PostedTable::apply`]) and drawn again.
//!
//! A finding is drawn by its pointer as the tree form draws it: on the
//! entry or field it names, else on the column or row that holds it, else
//! on the side or the rows, and every finding is listed at the top. No
//! specification governs the editor's layout or its wire: our own design,
//! shaped for the decision tables of FerroHEALTH's CDS 3.0.0 draft.

mod draw;
pub mod posted;

use std::fmt;
use std::str::FromStr;

use crate::html::Html;
use crate::i18n::Locale;
use crate::view::tree_form::pointer::Pointer;
use crate::view::tree_form::{TreeField, TreeFinding};

/// The name every column's marker posts under: its pointer.
pub const COLUMN: &str = "ferroui_table_column";

/// The name every row's marker posts under: its pointer.
pub const ROW: &str = "ferroui_table_row";

/// The name the pressed button of the table's own posts under.
pub const ACTION: &str = "ferroui_table_action";

/// The prefix every name of the table's own starts with; a post that
/// names another one under it is refused.
pub(crate) const RESERVED: &str = "ferroui_table_";

/// A side of the table: its inputs or its outputs.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum Side {
    /// The input columns, read by each row's input entries.
    Input,
    /// The output columns, given by each row's output entries.
    Output,
}

impl Side {
    /// The token an action names the side by.
    const fn token(self) -> &'static str {
        match self {
            Self::Input => "input",
            Self::Output => "output",
        }
    }
}

/// The members a table's parts fill in the console's document, such as
/// `inputs`, `outputs`, `rows`, `input_entries` and `output_entries`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Keys {
    /// The member holding the input columns.
    pub inputs: String,
    /// The member holding the output columns.
    pub outputs: String,
    /// The member holding the rows.
    pub rows: String,
    /// The member of a row holding its input entries.
    pub input_entries: String,
    /// The member of a row holding its output entries.
    pub output_entries: String,
}

impl Keys {
    /// The member holding the columns of `side`.
    #[must_use]
    pub fn columns(&self, side: Side) -> &str {
        match side {
            Side::Input => &self.inputs,
            Side::Output => &self.outputs,
        }
    }

    /// The member of a row holding its entries of `side`.
    #[must_use]
    pub fn entries(&self, side: Side) -> &str {
        match side {
            Side::Input => &self.input_entries,
            Side::Output => &self.output_entries,
        }
    }
}

/// One column: its name and its fields, drawn in its header.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Column {
    /// The column's own name, such as its `name` member; empty for none,
    /// when the column is named by its place.
    pub title: String,
    /// Its fields, such as a name and an expression.
    pub fields: Vec<TreeField>,
}

/// The columns of one side, with the words that name them.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Columns {
    /// The side's name, such as "Inputs".
    pub label: String,
    /// One column's kind, such as "Input", which its Add and its name say.
    pub kind_label: String,
    /// The quiet line the side shows with no column, such as "No inputs
    /// yet."
    pub empty: String,
    /// The columns, in order.
    pub items: Vec<Column>,
    /// The fewest columns the side keeps: at that count Remove is
    /// disabled.
    pub min: usize,
}

/// One row: its name, its fields, and its entries, one per column of
/// each side.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Row {
    /// The row's own name, such as its `name` member; empty for none, when
    /// the row is named by its place.
    pub title: String,
    /// Its fields, drawn in its header cell, such as its name.
    pub fields: Vec<TreeField>,
    /// One input entry per input column, in order.
    pub inputs: Vec<String>,
    /// One output entry per output column, in order.
    pub outputs: Vec<String>,
}

impl Row {
    /// The row's entries of `side`.
    #[must_use]
    pub fn entries(&self, side: Side) -> &[String] {
        match side {
            Side::Input => &self.inputs,
            Side::Output => &self.outputs,
        }
    }
}

/// The rows, with the words that name them.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Rows {
    /// The rows' name, such as "Rows", which heads the first column.
    pub label: String,
    /// One row's kind, such as "Row", which its Add and its name say.
    pub kind_label: String,
    /// The quiet line the table shows with no row, such as "No rows yet."
    pub empty: String,
    /// The rows, in order.
    pub items: Vec<Row>,
    /// The fewest rows the table keeps: at that count Remove is disabled.
    pub min: usize,
}

/// What a button of the table asks for, posted as [`ACTION`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Action {
    /// Adds an empty row at the end.
    AddRow,
    /// Adds an empty column at the end of the side, and an empty entry
    /// for it to every row.
    AddColumn(Side),
    /// Removes the row at the index.
    RemoveRow(usize),
    /// Removes the column of the side at the index, and its entry from
    /// every row.
    RemoveColumn(Side, usize),
    /// Moves the row at the index one place up.
    Up(usize),
    /// Moves the row at the index one place down.
    Down(usize),
}

/// Why a posted action is no [`Action`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ActionError {
    /// The verb or the side is none the table draws, or a part is missing.
    Unknown,
    /// The index is past the largest the platform counts.
    Index(std::num::ParseIntError),
}

impl fmt::Display for ActionError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Unknown => f.write_str("the decision table's action is not one it draws"),
            Self::Index(_) => f.write_str("the decision table's action names an index too large"),
        }
    }
}

impl std::error::Error for ActionError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        if let Self::Index(cause) = self {
            Some(cause)
        } else {
            None
        }
    }
}

impl fmt::Display for Action {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::AddRow => f.write_str("add-row"),
            Self::AddColumn(side) => write!(f, "add-column {}", side.token()),
            Self::RemoveRow(at) => write!(f, "remove-row {at}"),
            Self::RemoveColumn(side, at) => write!(f, "remove-column {} {at}", side.token()),
            Self::Up(at) => write!(f, "up {at}"),
            Self::Down(at) => write!(f, "down {at}"),
        }
    }
}

impl FromStr for Action {
    type Err = ActionError;

    /// Reads the value a button posts: `add-row`, `add-column <side>`,
    /// `remove-row <index>`, `remove-column <side> <index>`, `up <index>`
    /// or `down <index>`, a side being `input` or `output`.
    fn from_str(text: &str) -> Result<Self, Self::Err> {
        let side = |token: &str| match token {
            "input" => Ok(Side::Input),
            "output" => Ok(Side::Output),
            _ => Err(ActionError::Unknown),
        };
        // NOTE: no specification governs this: our own design; an index is
        // decimal digits alone, so `+1` and ` 1` are refused.
        let index = |token: &str| {
            if token.is_empty() || !token.bytes().all(|byte| byte.is_ascii_digit()) {
                return Err(ActionError::Unknown);
            }
            token.parse::<usize>().map_err(ActionError::Index)
        };
        let words: Vec<&str> = text.split(' ').collect();
        Ok(match words.as_slice() {
            ["add-row"] => Self::AddRow,
            ["add-column", which] => Self::AddColumn(side(which)?),
            ["remove-row", at] => Self::RemoveRow(index(at)?),
            ["remove-column", which, at] => Self::RemoveColumn(side(which)?, index(at)?),
            ["up", at] => Self::Up(index(at)?),
            ["down", at] => Self::Down(index(at)?),
            _ => return Err(ActionError::Unknown),
        })
    }
}

/// The control a drawn table gives the focus to (`autofocus`), such as the
/// one the reader pressed before the page was drawn again.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TableFocus {
    /// The control of the field or entry at the pointer.
    Field(Pointer),
    /// The row at the index: its first field, else its first entry, else
    /// its first button that can be pressed.
    Row(usize),
    /// The column of the side at the index: its first field, else its
    /// Remove.
    Column(Side, usize),
    /// The button that asks for the action; a Move that can no longer be
    /// taken passes the focus to the row's other Move, then to its Remove.
    Action(Action),
}

/// What a decision table editor draws.
#[derive(Debug, Clone)]
pub struct DecisionTable {
    /// The form's id, which every id inside it starts with.
    pub id: String,
    /// Where the form posts.
    pub action: String,
    /// The table's accessible name, such as "Decision table qsofa".
    pub label: String,
    /// The table's JSON Pointer in the console's document, such as
    /// `/decision_tables/0`, which every name inside it starts with.
    pub at: Pointer,
    /// The members its parts fill.
    pub keys: Keys,
    /// Hidden fields the console's route needs, each its name and value,
    /// such as a request token.
    pub hidden: Vec<(String, String)>,
    /// The table's own fields, drawn above it, such as its name, its hit
    /// policy and its aggregation.
    pub fields: Vec<TreeField>,
    /// The input columns.
    pub inputs: Columns,
    /// The output columns.
    pub outputs: Columns,
    /// The rows.
    pub rows: Rows,
    /// The findings to draw.
    pub findings: Vec<TreeFinding>,
    /// The control that takes the focus; `None` gives it to the list of
    /// findings when there is one.
    pub focus: Option<TableFocus>,
    /// The console's own buttons at the foot of the form, such as Check
    /// and Save.
    pub actions: Html,
}

impl DecisionTable {
    /// The columns of `side`.
    #[must_use]
    pub const fn columns(&self, side: Side) -> &Columns {
        match side {
            Side::Input => &self.inputs,
            Side::Output => &self.outputs,
        }
    }
}

/// Why a table cannot be drawn.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ShapeError {
    /// The row at the index holds a number of entries of the side other
    /// than the side's number of columns.
    Width {
        /// The row's index.
        row: usize,
        /// The side whose entries do not fit.
        side: Side,
    },
}

impl fmt::Display for ShapeError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Width { row, side } => {
                let side = side.token();
                write!(f, "the table's row {row} does not fit its {side} columns")
            }
        }
    }
}

impl std::error::Error for ShapeError {}

/// Returns the decision table `table` drawn in `locale`: the list of its
/// findings, its own fields, the grid of its columns and rows with each
/// finding on its place, Add row and the console's buttons.
///
/// # Errors
///
/// [`ShapeError::Width`] for a row whose entries of a side are not one per
/// column of that side, which no grid can draw without losing an entry.
///
/// # Examples
///
/// ```
/// use ferrohealth_ui::html::Html;
/// use ferrohealth_ui::i18n::Locale;
/// use ferrohealth_ui::view::decision_table::{
///     Column, Columns, DecisionTable, Keys, Row, Rows, decision_table,
/// };
/// use ferrohealth_ui::view::tree_form::pointer::Pointer;
/// use ferrohealth_ui::view::tree_form::{Control, TreeField};
///
/// let name = |value: &str| TreeField::new("name", "Name", Control::Identifier(value.to_owned()));
/// let columns = |label: &str, kind: &str, column: Column| Columns {
///     label: label.to_owned(), kind_label: kind.to_owned(), empty: String::new(),
///     items: vec![column], min: 1 };
/// let table = DecisionTable {
///     id: String::from("table"), action: String::from("/tables/qsofa"),
///     label: String::from("Decision table qsofa"),
///     at: Pointer::root().child("decision_tables").index(0),
///     keys: Keys { inputs: "inputs".into(), outputs: "outputs".into(), rows: "rows".into(),
///         input_entries: "input_entries".into(), output_entries: "output_entries".into() },
///     hidden: Vec::new(), fields: Vec::new(),
///     inputs: columns("Inputs", "Input", Column { title: "breathing".into(), fields: vec![name("breathing")] }),
///     outputs: columns("Outputs", "Output", Column { title: "points".into(), fields: vec![name("points")] }),
///     rows: Rows { label: "Rows".into(), kind_label: "Row".into(), empty: String::new(),
///         items: vec![Row { title: "fast".into(), fields: vec![name("fast")],
///             inputs: vec!["True".into()], outputs: vec!["1".into()] }], min: 0 },
///     findings: Vec::new(), focus: None, actions: Html::empty() };
/// let html = decision_table(&Locale::default(), &table).expect("a row is as wide as the table");
/// assert!(html.as_str().contains(r#"name="/decision_tables/0/rows/0/input_entries/0""#));
/// ```
pub fn decision_table(locale: &Locale, table: &DecisionTable) -> Result<Html, ShapeError> {
    for (row, item) in table.rows.items.iter().enumerate() {
        for side in [Side::Input, Side::Output] {
            if item.entries(side).len() != table.columns(side).items.len() {
                return Err(ShapeError::Width { row, side });
            }
        }
    }
    Ok(draw::table(locale, table))
}

#[cfg(test)]
mod tests {
    use super::{Action, ActionError, Side};

    #[test]
    fn every_action_reads_back_as_it_is_written() {
        for action in [
            Action::AddRow,
            Action::AddColumn(Side::Input),
            Action::AddColumn(Side::Output),
            Action::RemoveRow(3),
            Action::RemoveColumn(Side::Output, 0),
            Action::Up(1),
            Action::Down(12),
        ] {
            assert_eq!(Ok(action), action.to_string().parse());
        }
    }

    #[test]
    fn an_action_the_table_does_not_draw_is_refused() {
        for text in [
            "",
            "add-row ",
            "add-column",
            "add-column middle",
            "remove-row",
            "remove-row -1",
            "remove-row +1",
            "remove-row 1 2",
            "remove-column input",
            "up x",
            "down  1",
            "drop 1",
        ] {
            assert_eq!(
                Err(ActionError::Unknown),
                text.parse::<Action>(),
                "{text:?}"
            );
        }
    }
}
