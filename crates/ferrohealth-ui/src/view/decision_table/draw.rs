// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The markup of a decision table: the form, the findings at its top, its
//! own fields, the grid of its sides, columns and rows, and the buttons
//! that change it.

use askama::Template;

use crate::html::{Html, Render as _};
use crate::i18n::{Arg, Locale, Text, Word, tr_with};
use crate::icon::{Glyph, icon};
use crate::view::code::Gravity;
use crate::view::decision_table::{
    ACTION, Action, COLUMN, Column, Columns, DecisionTable, ROW, Row, Side, TableFocus,
};
use crate::view::form::{error_id, hidden_fields};
use crate::view::tree_form::TreeField;
use crate::view::tree_form::marks::{AddView, MarkerView, Marks, ToolView};
use crate::view::tree_form::place::{Place, Where, id_of, placed_among};
use crate::view::tree_form::pointer::Pointer;

#[derive(Template)]
#[template(path = "decision_table/decision_table.html", block = "form")]
struct FormView<'a> {
    id: &'a str,
    action: &'a str,
    label: &'a str,
    hidden: Html,
    summary: Html,
    fields: Html,
    rows_id: String,
    rows_described: Option<String>,
    rows_label: &'a str,
    rows_findings: Html,
    inputs: Html,
    outputs: Html,
    input_columns: Html,
    output_columns: Html,
    rows: Vec<Html>,
    span: usize,
    rows_empty: &'a str,
    add_row: Html,
    actions: Html,
}

#[derive(Template)]
#[template(path = "decision_table/decision_table.html", block = "side")]
struct SideView<'a> {
    id: String,
    described: Option<String>,
    span: usize,
    class: &'static str,
    label: &'a str,
    add: Html,
    findings: Html,
}

#[derive(Template)]
#[template(path = "decision_table/decision_table.html", block = "column")]
struct ColumnView {
    id: String,
    described: Option<String>,
    class: &'static str,
    name: Word,
    remove: Html,
    marker: Html,
    fields: Html,
    findings: Html,
}

#[derive(Template)]
#[template(path = "decision_table/decision_table.html", block = "none")]
struct NoneView<'a> {
    class: &'static str,
    words: &'a str,
}

#[derive(Template)]
#[template(path = "decision_table/decision_table.html", block = "row")]
struct RowView {
    id: String,
    described: Option<String>,
    name: Word,
    marker: Html,
    fields: Html,
    findings: Html,
    cells: Vec<Html>,
    tools: Html,
}

#[derive(Template)]
#[template(path = "decision_table/decision_table.html", block = "cell")]
struct CellView<'a> {
    class: &'static str,
    id: String,
    name: String,
    value: &'a str,
    labelled: String,
    described: Option<String>,
    invalid: bool,
    focus: bool,
    findings: Html,
}

/// The class a side's cells carry, so the stylesheet rules a line between
/// the inputs and the outputs.
const fn side_class(side: Side) -> &'static str {
    match side {
        Side::Input => "is-input",
        Side::Output => "is-output",
    }
}

/// The name of a column or row: its kind's words and its title, or its
/// place counted from one when it has no title.
fn name_of(locale: &Locale, kind: &str, title: &str, index: usize) -> Word {
    let title = if title.is_empty() {
        Arg::from(index.saturating_add(1))
    } else {
        Arg::from(title.to_owned())
    };
    tr_with(
        locale,
        Text::TreeFormNode,
        &[("kind", Arg::from(kind.to_owned())), ("title", title)],
    )
}

/// The pointers and names of one drawing of a table.
struct Grid<'a> {
    table: &'a DecisionTable,
    marks: Marks<'a>,
}

impl Grid<'_> {
    fn side_at(&self, side: Side) -> Pointer {
        self.table
            .at
            .child(self.table.keys.columns(side).to_owned())
    }

    fn rows_at(&self) -> Pointer {
        self.table.at.child(self.table.keys.rows.clone())
    }

    fn entry_at(&self, row: usize, side: Side, column: usize) -> Pointer {
        self.rows_at()
            .index(row)
            .child(self.table.keys.entries(side).to_owned())
            .index(column)
    }

    /// The findings drawn on the place `what` at `at` and the id of their
    /// list, which describes the place; nothing for none.
    fn findings(&self, what: Where, at: &Pointer, id: String) -> (Html, Option<String>) {
        let findings = self.marks.placed.at(what, at);
        if findings.is_empty() {
            return (Html::empty(), None);
        }
        (self.marks.findings(id.clone(), findings), Some(id))
    }

    /// The button posting `action`, an icon named `words`.
    fn tool(action: Action, words: Word, glyph: Glyph, disabled: bool, focus: bool) -> Html {
        ToolView {
            name: ACTION,
            value: action.to_string(),
            words,
            disabled,
            focus,
            glyph: icon(glyph, "16"),
        }
        .html()
    }

    /// The Add posting `action`, saying "Add" and `kind`.
    fn add(&self, action: Action, kind: &str) -> Html {
        AddView {
            name: ACTION,
            value: action.to_string(),
            words: tr_with(
                self.marks.locale,
                Text::TreeFormAdd,
                &[("kind", Arg::from(kind.to_owned()))],
            ),
            disabled: false,
            focus: self.table.focus == Some(TableFocus::Action(action)),
            glyph: icon(Glyph::PLUS, "16"),
        }
        .html()
    }

    /// The fields `fields` of the place at `at`, the first taking the
    /// focus when `first` holds.
    fn fields(&self, fields: &[TreeField], at: &Pointer, first: bool) -> Html {
        fields
            .iter()
            .enumerate()
            .map(|(index, field)| {
                let there = at.child(field.key.clone());
                let focus = (first && index == 0)
                    || self.table.focus == Some(TableFocus::Field(there.clone()));
                self.marks.field(field, &there, focus)
            })
            .collect()
    }

    /// The head cell over the columns of `side`.
    fn side(&self, side: Side) -> Html {
        let columns = self.table.columns(side);
        let at = self.side_at(side);
        let id = id_of(self.marks.form, Where::Section, &at);
        let (findings, described) = self.findings(Where::Section, &at, format!("{id}-findings"));
        SideView {
            id,
            described,
            span: columns.items.len().max(1),
            class: side_class(side),
            label: &columns.label,
            add: self.add(Action::AddColumn(side), &columns.kind_label),
            findings,
        }
        .html()
    }

    /// The head cell of the column of `side` at `index`.
    fn column(&self, side: Side, columns: &Columns, index: usize, column: &Column) -> Html {
        let at = self.side_at(side).index(index);
        let id = id_of(self.marks.form, Where::Node, &at);
        let name = name_of(self.marks.locale, &columns.kind_label, &column.title, index);
        let focused = self.table.focus == Some(TableFocus::Column(side, index));
        let removable = columns.items.len() > columns.min;
        let remove = Self::tool(
            Action::RemoveColumn(side, index),
            tr_with(
                self.marks.locale,
                Text::TreeFormRemove,
                &[("label", Arg::from(name.clone()))],
            ),
            Glyph::X,
            !removable,
            removable
                && ((focused && column.fields.is_empty())
                    || self.table.focus
                        == Some(TableFocus::Action(Action::RemoveColumn(side, index)))),
        );
        let (findings, described) = self.findings(Where::Node, &at, format!("{id}-findings"));
        let pointer = at.to_string();
        ColumnView {
            id,
            described,
            class: side_class(side),
            name,
            remove,
            marker: MarkerView {
                name: COLUMN,
                value: &pointer,
            }
            .html(),
            fields: self.fields(&column.fields, &at, focused),
            findings,
        }
        .html()
    }

    /// The head cells of the columns of `side`, or one quiet cell saying
    /// the side holds none.
    fn columns(&self, side: Side) -> Html {
        let columns = self.table.columns(side);
        if columns.items.is_empty() {
            return NoneView {
                class: side_class(side),
                words: &columns.empty,
            }
            .html();
        }
        columns
            .items
            .iter()
            .enumerate()
            .map(|(index, column)| self.column(side, columns, index, column))
            .collect()
    }

    /// The Move up, Move down and Remove of the row at `index`, named
    /// `name`.
    fn tools(&self, index: usize, name: &Word) -> Html {
        let count = self.table.rows.items.len();
        let open = [
            index > 0,
            index.saturating_add(1) < count,
            count > self.table.rows.min,
        ];
        let actions = [
            Action::Up(index),
            Action::Down(index),
            Action::RemoveRow(index),
        ];
        let first_open = |order: [usize; 3]| {
            order
                .into_iter()
                .find(|at| open.get(*at).copied().unwrap_or(false))
        };
        let focused = match self.table.focus {
            Some(TableFocus::Action(Action::Up(at))) if at == index => first_open([0, 1, 2]),
            Some(TableFocus::Action(Action::Down(at))) if at == index => first_open([1, 0, 2]),
            Some(TableFocus::Action(Action::RemoveRow(at))) if at == index => first_open([2, 0, 1]),
            Some(TableFocus::Row(at))
                if at == index
                    && self.table.rows.items.get(index).is_some_and(|row| {
                        row.fields.is_empty() && row.inputs.is_empty() && row.outputs.is_empty()
                    }) =>
            {
                first_open([0, 1, 2])
            }
            _ => None,
        };
        let parts = [
            (Text::TreeFormUp, Glyph::ARROW_UP),
            (Text::TreeFormDown, Glyph::ARROW_DOWN),
            (Text::TreeFormRemove, Glyph::X),
        ];
        parts
            .into_iter()
            .zip(actions)
            .enumerate()
            .map(|(at, ((text, glyph), action))| {
                Self::tool(
                    action,
                    tr_with(
                        self.marks.locale,
                        text,
                        &[("label", Arg::from(name.clone()))],
                    ),
                    glyph,
                    !open.get(at).copied().unwrap_or(false),
                    focused == Some(at),
                )
            })
            .collect()
    }

    /// The entry of the row at `index` named `row_id`, of `side` and the
    /// column at `column`, holding `value`; it takes the focus when
    /// `first` holds.
    fn cell(
        &self,
        (index, row_id): (usize, &str),
        (side, column): (Side, usize),
        value: &str,
        first: bool,
    ) -> Html {
        let at = self.entry_at(index, side, column);
        let id = id_of(self.marks.form, Where::Field, &at);
        let findings = self.marks.placed.at(Where::Field, &at);
        let column_id = id_of(
            self.marks.form,
            Where::Node,
            &self.side_at(side).index(column),
        );
        CellView {
            class: side_class(side),
            labelled: [format!("{row_id}-name"), format!("{column_id}-name")].join(" "),
            described: (!findings.is_empty()).then(|| error_id(&id)),
            invalid: findings
                .iter()
                .any(|finding| finding.gravity == Gravity::Error),
            focus: first || self.table.focus == Some(TableFocus::Field(at.clone())),
            findings: self.marks.findings(error_id(&id), findings),
            name: at.to_string(),
            id,
            value,
        }
        .html()
    }

    /// The row at `index`.
    fn row(&self, index: usize, row: &Row) -> Html {
        let rows = &self.table.rows;
        let at = self.rows_at().index(index);
        let id = id_of(self.marks.form, Where::Node, &at);
        let name = name_of(self.marks.locale, &rows.kind_label, &row.title, index);
        let focused = self.table.focus == Some(TableFocus::Row(index));
        let mut first_entry = focused && row.fields.is_empty();
        let mut cells = Vec::new();
        for side in [Side::Input, Side::Output] {
            let entries = row.entries(side);
            if entries.is_empty() {
                cells.push(
                    NoneView {
                        class: side_class(side),
                        words: "",
                    }
                    .html(),
                );
            }
            for (column, value) in entries.iter().enumerate() {
                cells.push(self.cell((index, &id), (side, column), value, first_entry));
                first_entry = false;
            }
        }
        let (findings, described) = self.findings(Where::Node, &at, format!("{id}-findings"));
        let pointer = at.to_string();
        RowView {
            described,
            marker: MarkerView {
                name: ROW,
                value: &pointer,
            }
            .html(),
            fields: self.fields(&row.fields, &at, focused),
            findings,
            cells,
            tools: self.tools(index, &name),
            name,
            id,
        }
        .html()
    }
}

/// Every place of `table` a finding can be drawn on, named in `locale`.
fn places(locale: &Locale, table: &DecisionTable) -> Vec<Place> {
    let form = table.id.as_str();
    let mut out = Vec::new();
    let field_places = |at: &Pointer, fields: &[TreeField], out: &mut Vec<Place>| {
        for field in fields {
            out.push(Place::new(
                form,
                Where::Field,
                at.child(field.key.clone()),
                Word::new(field.label.clone()),
            ));
        }
    };
    field_places(&table.at, &table.fields, &mut out);
    let mut column_names = Vec::new();
    for side in [Side::Input, Side::Output] {
        let columns = table.columns(side);
        let at = table.at.child(table.keys.columns(side).to_owned());
        out.push(Place::new(
            form,
            Where::Section,
            at.clone(),
            Word::new(columns.label.clone()),
        ));
        let mut names = Vec::new();
        for (index, column) in columns.items.iter().enumerate() {
            let there = at.index(index);
            let name = name_of(locale, &columns.kind_label, &column.title, index);
            out.push(Place::new(form, Where::Node, there.clone(), name.clone()));
            field_places(&there, &column.fields, &mut out);
            names.push(name);
        }
        column_names.push((side, names));
    }
    let rows = table.at.child(table.keys.rows.clone());
    out.push(Place::new(
        form,
        Where::Section,
        rows.clone(),
        Word::new(table.rows.label.clone()),
    ));
    for (index, row) in table.rows.items.iter().enumerate() {
        let there = rows.index(index);
        let name = name_of(locale, &table.rows.kind_label, &row.title, index);
        out.push(Place::new(form, Where::Node, there.clone(), name.clone()));
        field_places(&there, &row.fields, &mut out);
        for (side, names) in &column_names {
            let entries = there.child(table.keys.entries(*side).to_owned());
            for (column, column_name) in names.iter().enumerate() {
                out.push(Place::new(
                    form,
                    Where::Field,
                    entries.index(column),
                    tr_with(
                        locale,
                        Text::DecisionTableEntry,
                        &[
                            ("row", Arg::from(name.clone())),
                            ("column", Arg::from(column_name.clone())),
                        ],
                    ),
                ));
            }
        }
    }
    out
}

/// Returns the table `table` drawn in `locale`, each row as wide as its
/// sides.
pub(super) fn table(locale: &Locale, table: &DecisionTable) -> Html {
    let places = places(locale, table);
    let grid = Grid {
        table,
        marks: Marks::new(&table.id, locale, placed_among(&places, &table.findings)),
    };
    let rows_at = grid.rows_at();
    let rows_id = id_of(&table.id, Where::Section, &rows_at);
    let (rows_findings, rows_described) =
        grid.findings(Where::Section, &rows_at, format!("{rows_id}-findings"));
    let span = [Side::Input, Side::Output]
        .into_iter()
        .map(|side| table.columns(side).items.len().max(1))
        .sum::<usize>()
        .saturating_add(2);
    FormView {
        id: &table.id,
        action: &table.action,
        label: &table.label,
        hidden: hidden_fields(&table.hidden, &[]),
        summary: grid.marks.summary(table.focus.is_none()),
        fields: grid.fields(&table.fields, &table.at, false),
        rows_id,
        rows_described,
        rows_label: &table.rows.label,
        rows_findings,
        inputs: grid.side(Side::Input),
        outputs: grid.side(Side::Output),
        input_columns: grid.columns(Side::Input),
        output_columns: grid.columns(Side::Output),
        rows: table
            .rows
            .items
            .iter()
            .enumerate()
            .map(|(index, row)| grid.row(index, row))
            .collect(),
        span,
        rows_empty: &table.rows.empty,
        add_row: grid.add(Action::AddRow, &table.rows.kind_label),
        actions: table.actions.clone(),
    }
    .html()
}
