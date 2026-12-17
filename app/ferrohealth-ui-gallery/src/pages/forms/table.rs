// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The decision table page (K3): an invented decision table edited as one
//! plain form.
//!
//! The page keeps no state: each post carries the whole table, which the
//! page reads back, changes by the button pressed and draws again with the
//! findings of its own small check and the focus where the action left it,
//! as a console's editor does with its server's dry run.

use ferrohealth_ui::html::Html;
use ferrohealth_ui::i18n::Arg;
use ferrohealth_ui::tone::Tone;
use ferrohealth_ui::view::action::ActionGroup;
use ferrohealth_ui::view::code::Gravity;
use ferrohealth_ui::view::decision_table::posted::{
    PostedColumn, PostedRow, PostedTable, Submitted,
};
use ferrohealth_ui::view::decision_table::{
    Column, Columns, DecisionTable, Keys, Row, Rows, Side, TableFocus, decision_table,
};
use ferrohealth_ui::view::notice::{Announce, notice_text};
use ferrohealth_ui::view::surface::{card, card_action, page_header};
use ferrohealth_ui::view::tree_form::pointer::Pointer;
use ferrohealth_ui::view::tree_form::{Control, TreeField, TreeFinding};

use crate::locale::Msg;
use crate::page::Page;
use crate::visit::Visit;

use super::tree::check_button;

/// The page's own address, which its form posts to.
fn path(v: &Visit) -> String {
    format!("/{}/forms/table", v.brand.key())
}

/// The table's place in the invented module.
fn at() -> Pointer {
    Pointer::root().child("decision_tables").index(0)
}

/// The members the table's parts fill, as the CDS 3.0.0 draft names them.
fn keys() -> Keys {
    Keys {
        inputs: String::from("inputs"),
        outputs: String::from("outputs"),
        rows: String::from("rows"),
        input_entries: String::from("input_entries"),
        output_entries: String::from("output_entries"),
    }
}

/// `pairs` as a posted part's values.
fn values(pairs: &[(&str, &str)]) -> Vec<(String, String)> {
    pairs
        .iter()
        .map(|(key, value)| ((*key).to_owned(), (*value).to_owned()))
        .collect()
}

/// `entries` as a row's entries.
fn entries(entries: &[&str]) -> Vec<String> {
    entries.iter().map(|each| (*each).to_owned()).collect()
}

/// The invented table the page opens with: three inputs scored by a sum,
/// and a row with an entry left empty, so a finding lands in a cell.
fn first_draft() -> PostedTable {
    let input = |name: &str, expression: &str| PostedColumn {
        values: values(&[("name", name), ("expression", expression)]),
    };
    let row = |name: &str, inputs: &[&str]| PostedRow {
        values: values(&[("name", name)]),
        inputs: entries(inputs),
        outputs: entries(&["1"]),
    };
    PostedTable {
        values: values(&[
            ("name", "round_points"),
            ("hit_policy", "collect"),
            ("aggregation", "sum"),
            ("complete", "false"),
        ]),
        inputs: vec![
            input("rate", "rate_high"),
            input("reading", "reading_low"),
            input("alert", "alert_changed"),
        ],
        outputs: vec![PostedColumn {
            values: values(&[("name", "points"), ("type", "Integer")]),
        }],
        rows: vec![
            row("row_rate", &["True", "-", "-"]),
            row("row_reading", &["-", "True", "-"]),
            row("row_alert", &["-", "", "True"]),
        ],
    }
}

/// The value posted for `key` among `values`, or none.
fn value(values: &[(String, String)], key: &str) -> String {
    values
        .iter()
        .find(|(each, _)| each == key)
        .map_or_else(String::new, |(_, value)| value.clone())
}

/// A choice of `options`, each its value and its message, holding the
/// value of `key` among `values`.
fn choice(v: &Visit, values: &[(String, String)], key: &str, options: &[(&str, Msg)]) -> Control {
    Control::Choice {
        value: value(values, key),
        options: options
            .iter()
            .map(|(each, msg)| ((*each).to_owned(), v.tr(*msg)))
            .collect(),
    }
}

/// The name field of a part holding `values`.
fn name_field(v: &Visit, values: &[(String, String)]) -> TreeField {
    TreeField::new(
        "name",
        v.tr(Msg::DtName),
        Control::Identifier(value(values, "name")),
    )
}

/// The table's own fields: its name, its hit policy, its aggregation and
/// whether it is complete.
fn own_fields(v: &Visit, table: &PostedTable) -> Vec<TreeField> {
    vec![
        name_field(v, &table.values),
        TreeField::new(
            "hit_policy",
            v.tr(Msg::DtHitPolicy),
            choice(
                v,
                &table.values,
                "hit_policy",
                &[
                    ("unique", Msg::DtHitUnique),
                    ("any", Msg::DtHitAny),
                    ("first", Msg::DtHitFirst),
                    ("priority", Msg::DtHitPriority),
                    ("collect", Msg::DtHitCollect),
                ],
            ),
        )
        .help(v.tr(Msg::DtHitPolicyHelp)),
        TreeField::new(
            "aggregation",
            v.tr(Msg::DtAggregation),
            choice(
                v,
                &table.values,
                "aggregation",
                &[
                    ("", Msg::DtAggregationNone),
                    ("sum", Msg::DtAggregationSum),
                    ("min", Msg::DtAggregationMin),
                    ("max", Msg::DtAggregationMax),
                    ("count", Msg::DtAggregationCount),
                ],
            ),
        ),
        TreeField::new(
            "complete",
            v.tr(Msg::DtComplete),
            Control::Check(table.value("complete") == Some("true")),
        )
        .help(v.tr(Msg::DtCompleteHelp)),
    ]
}

/// The description of the table `table` the editor draws.
fn describe(v: &Visit, table: &PostedTable, findings: Vec<TreeFinding>) -> DecisionTable {
    let input = |column: &PostedColumn| Column {
        title: value(&column.values, "name"),
        fields: vec![
            name_field(v, &column.values),
            TreeField::new(
                "expression",
                v.tr(Msg::DtExpression),
                Control::Code(value(&column.values, "expression")),
            ),
        ],
    };
    let output = |column: &PostedColumn| Column {
        title: value(&column.values, "name"),
        fields: vec![
            name_field(v, &column.values),
            TreeField::new(
                "type",
                v.tr(Msg::DtType),
                Control::Identifier(value(&column.values, "type")),
            ),
        ],
    };
    DecisionTable {
        id: String::from("decision-table"),
        action: path(v),
        label: v.tr_with(
            Msg::DtFormLabel,
            &[("name", Arg::from(value(&table.values, "name")))],
        ),
        at: at(),
        keys: keys(),
        hidden: Vec::new(),
        fields: own_fields(v, table),
        inputs: Columns {
            label: v.tr(Msg::DtInputs),
            kind_label: v.tr(Msg::DtInput),
            empty: v.tr(Msg::DtInputsEmpty),
            items: table.inputs.iter().map(input).collect(),
            min: 1,
        },
        outputs: Columns {
            label: v.tr(Msg::DtOutputs),
            kind_label: v.tr(Msg::DtOutput),
            empty: v.tr(Msg::DtOutputsEmpty),
            items: table.outputs.iter().map(output).collect(),
            min: 1,
        },
        rows: Rows {
            label: v.tr(Msg::DtRows),
            kind_label: v.tr(Msg::DtRow),
            empty: v.tr(Msg::DtRowsEmpty),
            items: table
                .rows
                .iter()
                .map(|row| Row {
                    title: value(&row.values, "name"),
                    fields: vec![name_field(v, &row.values)],
                    inputs: row.inputs.clone(),
                    outputs: row.outputs.clone(),
                })
                .collect(),
            min: 1,
        },
        findings,
        focus: None,
        actions: check_button(v.tr(Msg::DtCheck)),
    }
}

/// The page's own small check of `table`: every entry holds a test or
/// `-`, a row name is used once, and an aggregation needs `collect`.
fn check(v: &Visit, table: &PostedTable) -> Vec<TreeFinding> {
    let finding = |pointer: Pointer, gravity, code: &str, message: String| TreeFinding {
        pointer: pointer.to_string(),
        gravity,
        code: code.to_owned(),
        message,
    };
    let keys = keys();
    let rows = at().child(keys.rows.clone());
    let mut out = Vec::new();
    let mut seen: Vec<String> = Vec::new();
    for (index, row) in table.rows.iter().enumerate() {
        let name = row.value("name").unwrap_or_default();
        if !name.is_empty() && seen.iter().any(|each| each == name) {
            out.push(finding(
                rows.index(index).child("name"),
                Gravity::Error,
                "D3",
                v.tr_with(Msg::DtD3, &[("value", Arg::from(name.to_owned()))]),
            ));
        }
        seen.push(name.to_owned());
        for side in [Side::Input, Side::Output] {
            let entries = match side {
                Side::Input => &row.inputs,
                Side::Output => &row.outputs,
            };
            for (column, entry) in entries.iter().enumerate() {
                if entry.trim().is_empty() {
                    out.push(finding(
                        rows.index(index)
                            .child(keys.entries(side).to_owned())
                            .index(column),
                        Gravity::Error,
                        "D1",
                        v.tr(Msg::DtD1),
                    ));
                }
            }
        }
    }
    let aggregated = !table.value("aggregation").unwrap_or_default().is_empty();
    if aggregated && table.value("hit_policy") != Some("collect") {
        out.push(finding(
            at().child("aggregation"),
            Gravity::Error,
            "D7",
            v.tr(Msg::DtD7),
        ));
    }
    if table.value("complete") != Some("true") {
        out.push(finding(at(), Gravity::Warning, "W5", v.tr(Msg::DtW5)));
    }
    out
}

/// The table a post of the editor carries, changed by its action, and
/// where the focus goes; `None` for a post the editor never draws.
pub(super) fn applied(body: &str) -> Option<(PostedTable, Option<TableFocus>)> {
    let Submitted {
        mut table, action, ..
    } = Submitted::read(&at(), &keys(), body).ok()?;
    let focus = match action {
        Some(action) => {
            table.apply(&action).ok()?;
            Some(action.focus_after(&table))
        }
        None => None,
    };
    Some((table, focus))
}

/// The forms page's card that leads to the decision table.
#[must_use]
pub fn lead(v: &Visit) -> Html {
    card(
        v.tr(Msg::DtTitle),
        Html::raw(format!("<p>{}</p>", Html::text(v.tr(Msg::DtCardBody))))
            .then(card_action(path(v), v.tr(Msg::DtOpen))),
    )
}

/// The decision table page, drawn again with the table the form body
/// `body` carries, changed by its button, when the page was posted to.
#[must_use]
pub fn page(v: &Visit, body: Option<&str>) -> Page {
    let read_back = body.and_then(applied);
    let refused = body.is_some() && read_back.is_none();
    let (table, focus) = read_back.unwrap_or_else(|| (first_draft(), None));
    let findings = check(v, &table);
    let mut described = describe(v, &table, findings);
    described.focus = focus;
    // NOTE: no specification governs this: our own design; a row that does not fit
    // its sides draws the refusal in place of the grid, never a part of the table.
    let drawn = decision_table(&v.locale, &described)
        .unwrap_or_else(|_| notice_text(Tone::Bad, Announce::Alert, v.tr(Msg::DtRefused)));
    let header = page_header(
        &v.locale,
        v.tr(Msg::DtTitle),
        Some(v.tr(Msg::DtSubtitle)),
        ActionGroup::default(),
    );
    let warning = if refused {
        notice_text(Tone::Bad, Announce::Alert, v.tr(Msg::DtRefused))
    } else {
        Html::empty()
    };
    let page = Page::shell(
        v.tr(Msg::DtTitle),
        Html::join([header, warning, card(described.label.clone(), drawn)]),
    );
    if refused {
        page.with_status(http::StatusCode::BAD_REQUEST)
    } else {
        page
    }
}
