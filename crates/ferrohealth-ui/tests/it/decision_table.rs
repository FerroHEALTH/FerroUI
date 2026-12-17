// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The decision table editor (K3) as the server draws it: inputs and
//! outputs as columns and rows as rows, every field and entry named by its
//! JSON Pointer (RFC 6901) inside the table's, the buttons that change it
//! as plain submit buttons, each finding on its entry, field, column, row
//! or side or at the top, the escaping of what a console hands it, and a
//! post of what it draws read back as the table it drew, changed by each
//! action.

use ferrohealth_ui::html::Html;
use ferrohealth_ui::view::code::Gravity;
use ferrohealth_ui::view::decision_table::posted::{
    ApplyError, PostedColumn, PostedRow, PostedTable, SubmitError, Submitted,
};
use ferrohealth_ui::view::decision_table::{
    ACTION, Action, COLUMN, Column, Columns, DecisionTable, Keys, ROW, Row, Rows, ShapeError, Side,
    TableFocus, decision_table,
};
use ferrohealth_ui::view::tree_form::pointer::Pointer;
use ferrohealth_ui::view::tree_form::{CHECK, Control, TreeField, TreeFinding};

use crate::markup::{Attributes, form_body, has, named, tags};
use crate::render::en;

const AT: &str = "/decision_tables/0";

fn at(text: &str) -> Pointer {
    Pointer::parse(text).expect("a test pointer")
}

fn keys() -> Keys {
    Keys {
        inputs: String::from("inputs"),
        outputs: String::from("outputs"),
        rows: String::from("rows"),
        input_entries: String::from("input_entries"),
        output_entries: String::from("output_entries"),
    }
}

fn name(value: &str) -> TreeField {
    TreeField::new("name", "Name", Control::Identifier(value.to_owned()))
}

/// An input column named `id` reading `expression`.
fn input(id: &str, expression: &str) -> Column {
    Column {
        title: id.to_owned(),
        fields: vec![
            name(id),
            TreeField::new(
                "expression",
                "Expression",
                Control::Code(expression.to_owned()),
            ),
        ],
    }
}

/// A row named `id` with `inputs` and `outputs`.
fn row(id: &str, inputs: &[&str], outputs: &[&str]) -> Row {
    Row {
        title: id.to_owned(),
        fields: vec![name(id)],
        inputs: inputs.iter().map(|each| (*each).to_owned()).collect(),
        outputs: outputs.iter().map(|each| (*each).to_owned()).collect(),
    }
}

/// An invented screen: two inputs, one output, three rows.
fn table(findings: Vec<TreeFinding>, focus: Option<TableFocus>) -> DecisionTable {
    DecisionTable {
        id: String::from("dt"),
        action: String::from("/modules/draft/tables/0"),
        label: String::from("Decision table synthetic_screen"),
        at: at(AT),
        keys: keys(),
        hidden: vec![(String::from("token"), String::from("synthetic-token-1"))],
        fields: vec![
            TreeField::new(
                "hit_policy",
                "Hit policy",
                Control::Choice {
                    value: String::from("collect"),
                    options: vec![
                        (String::from("unique"), String::from("Unique")),
                        (String::from("first"), String::from("First")),
                        (String::from("collect"), String::from("Collect")),
                    ],
                },
            ),
            TreeField::new(
                "aggregation",
                "Aggregation",
                Control::Choice {
                    value: String::from("sum"),
                    options: vec![
                        (String::new(), String::from("Not set")),
                        (String::from("sum"), String::from("Sum")),
                        (String::from("count"), String::from("Count")),
                    ],
                },
            ),
            TreeField::new("complete", "Complete", Control::Check(false)),
        ],
        inputs: Columns {
            label: String::from("Inputs"),
            kind_label: String::from("Input"),
            empty: String::from("No inputs yet."),
            items: vec![
                input("fast_rate", "rate_high"),
                input("low_reading", "reading_low"),
            ],
            min: 1,
        },
        outputs: Columns {
            label: String::from("Outputs"),
            kind_label: String::from("Output"),
            empty: String::from("No outputs yet."),
            items: vec![Column {
                title: String::from("points"),
                fields: vec![
                    name("points"),
                    TreeField::new("type", "Type", Control::Identifier(String::from("Integer"))),
                ],
            }],
            min: 1,
        },
        rows: Rows {
            label: String::from("Rows"),
            kind_label: String::from("Row"),
            empty: String::from("No rows yet."),
            items: vec![
                row("row_rate", &["True", "-"], &["1"]),
                row("row_reading", &["-", "True"], &["1"]),
                row("row_both", &["True", "True"], &["0"]),
            ],
            min: 1,
        },
        findings,
        focus,
        actions: Html::raw(String::from(
            "<button type=\"submit\" name=\"save\" class=\"fui-button\">Save</button>",
        )),
    }
}

fn drawn(findings: Vec<TreeFinding>, focus: Option<TableFocus>) -> String {
    String::from(decision_table(&en(), &table(findings, focus)).expect("the rows fit"))
}

fn finding(pointer: &str, gravity: Gravity, code: &str) -> TreeFinding {
    TreeFinding {
        pointer: pointer.to_owned(),
        gravity,
        code: code.to_owned(),
        message: format!("Synthetic finding {code}."),
    }
}

/// The start tag of the button posting `action`.
fn button(html: &str, action: Action) -> Attributes {
    tags(html, "button")
        .into_iter()
        .find(|each| each.get("value") == Some(&action.to_string()))
        .unwrap_or_else(|| panic!("no button posts {action}"))
}

fn read(body: &str) -> Result<Submitted, SubmitError> {
    Submitted::read(&at(AT), &keys(), body)
}

#[test]
fn inputs_and_outputs_are_columns_under_their_side_and_rows_are_rows() {
    let html = drawn(Vec::new(), None);
    assert!(has(
        &html,
        "th",
        &[
            ("scope", "colgroup"),
            ("colspan", "2"),
            ("id", "dt-c.decision_5ftables.0.inputs")
        ]
    ));
    assert!(has(
        &html,
        "th",
        &[
            ("scope", "colgroup"),
            ("colspan", "1"),
            ("id", "dt-c.decision_5ftables.0.outputs")
        ]
    ));
    let columns: Vec<_> = tags(&html, "th")
        .into_iter()
        .filter(|th| th.get("scope").map(String::as_str) == Some("col"))
        .collect();
    assert_eq!(4, columns.len(), "the rows' head and three columns");
    assert_eq!(
        3,
        tags(&html, "th")
            .iter()
            .filter(|th| th.get("scope").map(String::as_str) == Some("row"))
            .count(),
        "one row head per row"
    );
    assert_eq!(1, html.matches("<tbody>").count(), "one explicit body");
}

#[test]
fn every_field_and_entry_posts_under_its_pointer_inside_the_table_s() {
    let html = drawn(Vec::new(), None);
    for (pointer, value) in [
        ("/decision_tables/0/inputs/0/name", "fast_rate"),
        ("/decision_tables/0/outputs/0/type", "Integer"),
        ("/decision_tables/0/rows/1/name", "row_reading"),
        ("/decision_tables/0/rows/1/input_entries/1", "True"),
        ("/decision_tables/0/rows/2/output_entries/0", "0"),
    ] {
        assert_eq!(
            Some(value),
            named(&html, "input", pointer)
                .get("value")
                .map(String::as_str),
            "{pointer}"
        );
    }
    assert!(has(
        &html,
        "select",
        &[("name", "/decision_tables/0/hit_policy")]
    ));
    assert!(has(
        &html,
        "textarea",
        &[("name", "/decision_tables/0/inputs/1/expression")]
    ));
    for (marker, pointer) in [
        (COLUMN, "/decision_tables/0/inputs/1"),
        (COLUMN, "/decision_tables/0/outputs/0"),
        (ROW, "/decision_tables/0/rows/2"),
    ] {
        assert!(
            has(
                &html,
                "input",
                &[("type", "hidden"), ("name", marker), ("value", pointer)]
            ),
            "{marker} {pointer}"
        );
    }
}

#[test]
fn an_entry_is_named_by_its_row_and_its_column() {
    let html = drawn(Vec::new(), None);
    let entry = named(&html, "input", "/decision_tables/0/rows/0/input_entries/1");
    assert_eq!(
        "dt-n.decision_5ftables.0.rows.0-name dt-n.decision_5ftables.0.inputs.1-name",
        entry["aria-labelledby"]
    );
    assert!(html.contains(
        "id=\"dt-n.decision_5ftables.0.rows.0-name\" class=\"fui-dtable-name\">Row row_rate</span>"
    ));
    assert!(html.contains("id=\"dt-n.decision_5ftables.0.inputs.1-name\" class=\"fui-dtable-name\">Input low_reading</span>"));
    assert_eq!("off", entry["autocomplete"]);
    assert_eq!("false", entry["spellcheck"]);
}

#[test]
fn a_column_or_row_with_no_title_is_named_by_its_place() {
    let mut drawn_table = table(Vec::new(), None);
    drawn_table.inputs.items[1].title = String::new();
    drawn_table.rows.items[2].title = String::new();
    let html = String::from(decision_table(&en(), &drawn_table).expect("the rows fit"));
    assert!(html.contains(">Input 2</span>"), "{html}");
    assert!(html.contains(">Row 3</span>"), "{html}");
}

#[test]
fn the_table_s_own_fields_draw_the_hit_policy_and_aggregation_above_it() {
    let html = drawn(Vec::new(), None);
    let fields = html
        .find("fui-dtable-fields")
        .expect("the fields are drawn");
    let grid = html.find("<table").expect("the grid is drawn");
    assert!(fields < grid, "the fields come before the grid");
    assert!(html.contains("<option value=\"collect\" selected>Collect</option>"));
    assert!(html.contains("<option value=\"sum\" selected>Sum</option>"));
    assert!(has(
        &html,
        "input",
        &[
            ("type", "hidden"),
            ("name", CHECK),
            ("value", "/decision_tables/0/complete")
        ]
    ));
}

#[test]
fn add_row_and_each_side_s_add_are_plain_submit_buttons() {
    let html = drawn(Vec::new(), None);
    for (action, words) in [
        (Action::AddRow, "Add Row"),
        (Action::AddColumn(Side::Input), "Add Input"),
        (Action::AddColumn(Side::Output), "Add Output"),
    ] {
        let add = button(&html, action);
        assert_eq!("submit", add["type"]);
        assert_eq!(ACTION, add["name"]);
        assert!(
            add.contains_key("formnovalidate"),
            "{action} skips the checks"
        );
        assert!(html.contains(words), "{words}");
    }
}

#[test]
fn a_row_has_move_up_move_down_and_remove_disabled_at_its_edges() {
    let html = drawn(Vec::new(), None);
    assert!(button(&html, Action::Up(0)).contains_key("disabled"));
    assert!(!button(&html, Action::Down(0)).contains_key("disabled"));
    assert!(!button(&html, Action::Up(2)).contains_key("disabled"));
    assert!(button(&html, Action::Down(2)).contains_key("disabled"));
    let remove = button(&html, Action::RemoveRow(1));
    assert!(!remove.contains_key("disabled"));
    assert_eq!("Remove Row row_reading", remove["aria-label"]);
    assert_eq!(
        "Move Row row_rate down",
        button(&html, Action::Down(0))["aria-label"]
    );
}

#[test]
fn a_side_at_its_fewest_columns_draws_its_remove_disabled() {
    let html = drawn(Vec::new(), None);
    let output = button(&html, Action::RemoveColumn(Side::Output, 0));
    assert!(
        output.contains_key("disabled"),
        "one output and a minimum of one"
    );
    assert_eq!("Remove Output points", output["aria-label"]);
    assert!(!button(&html, Action::RemoveColumn(Side::Input, 1)).contains_key("disabled"));
}

#[test]
fn a_table_at_its_fewest_rows_draws_every_remove_row_disabled() {
    let mut one = table(Vec::new(), None);
    one.rows.items.truncate(1);
    let html = String::from(decision_table(&en(), &one).expect("the rows fit"));
    assert!(button(&html, Action::RemoveRow(0)).contains_key("disabled"));
}

#[test]
fn an_empty_side_and_an_empty_table_say_so_in_one_quiet_line() {
    let mut empty = table(Vec::new(), None);
    empty.outputs.items.clear();
    empty.rows.items.clear();
    let html = String::from(decision_table(&en(), &empty).expect("no row to fit"));
    assert!(html.contains(">No outputs yet.</td>"), "{html}");
    assert!(
        html.contains("class=\"fui-dtable-empty\">No rows yet.</td>"),
        "{html}"
    );
    assert!(
        has(&html, "td", &[("colspan", "5")]),
        "the empty line spans the grid"
    );
}

#[test]
fn a_row_whose_entries_do_not_fit_its_sides_is_refused() {
    let mut wide = table(Vec::new(), None);
    wide.rows.items[1].inputs.push(String::from("-"));
    assert_eq!(
        Some(ShapeError::Width {
            row: 1,
            side: Side::Input
        }),
        decision_table(&en(), &wide).err()
    );
    let mut short = table(Vec::new(), None);
    short.rows.items[2].outputs.clear();
    assert_eq!(
        Some(ShapeError::Width {
            row: 2,
            side: Side::Output
        }),
        decision_table(&en(), &short).err()
    );
}

#[test]
fn a_finding_on_an_entry_is_drawn_in_its_cell_and_refuses_it() {
    let html = drawn(
        vec![finding(
            "/decision_tables/0/rows/1/input_entries/0",
            Gravity::Error,
            "L-T3",
        )],
        None,
    );
    let entry = named(&html, "input", "/decision_tables/0/rows/1/input_entries/0");
    assert_eq!(Some("true"), entry.get("aria-invalid").map(String::as_str));
    let error = entry["aria-describedby"].clone();
    let cell = html
        .split(&format!("<ul id=\"{error}\""))
        .nth(1)
        .and_then(|rest| rest.split("</ul>").next())
        .expect("the cell's findings are drawn");
    assert!(cell.contains("fui-tone-bad"));
    assert!(cell.contains(">Error</span>"));
    assert!(cell.contains("<code class=\"fui-treeform-finding-code\">L-T3</code>"));
    assert!(cell.contains("Synthetic finding L-T3."));
}

#[test]
fn a_warning_on_an_entry_describes_it_and_does_not_refuse_it() {
    let html = drawn(
        vec![finding(
            "/decision_tables/0/rows/0/output_entries/0",
            Gravity::Warning,
            "W1",
        )],
        None,
    );
    let entry = named(&html, "input", "/decision_tables/0/rows/0/output_entries/0");
    assert!(!entry.contains_key("aria-invalid"));
    assert!(entry.contains_key("aria-describedby"));
}

#[test]
fn a_finding_on_a_row_s_entries_is_drawn_on_the_row() {
    let html = drawn(
        vec![finding(
            "/decision_tables/0/rows/2/input_entries",
            Gravity::Error,
            "L-T1",
        )],
        None,
    );
    assert!(
        has(
            &html,
            "tr",
            &[
                ("id", "dt-n.decision_5ftables.0.rows.2"),
                (
                    "aria-describedby",
                    "dt-n.decision_5ftables.0.rows.2-findings"
                )
            ]
        ),
        "{html}"
    );
}

#[test]
fn a_finding_on_a_column_s_field_and_on_a_side_land_on_their_places() {
    let html = drawn(
        vec![
            finding(
                "/decision_tables/0/inputs/1/expression",
                Gravity::Error,
                "L-E1",
            ),
            finding("/decision_tables/0/outputs", Gravity::Warning, "W4"),
        ],
        None,
    );
    let expression = tags(&html, "textarea")
        .into_iter()
        .find(|each| each["name"] == "/decision_tables/0/inputs/1/expression")
        .expect("the expression is drawn");
    assert_eq!(
        Some("true"),
        expression.get("aria-invalid").map(String::as_str)
    );
    assert!(has(
        &html,
        "th",
        &[
            ("id", "dt-c.decision_5ftables.0.outputs"),
            (
                "aria-describedby",
                "dt-c.decision_5ftables.0.outputs-findings"
            )
        ]
    ));
}

#[test]
fn the_top_lists_every_finding_links_each_to_its_place_and_takes_the_focus() {
    let html = drawn(
        vec![
            finding(
                "/decision_tables/0/rows/1/input_entries/0",
                Gravity::Warning,
                "W2",
            ),
            finding("/decision_tables/0", Gravity::Error, "L-T9"),
        ],
        None,
    );
    let summary = html
        .split("<section id=\"dt-findings\"")
        .nth(1)
        .and_then(|rest| rest.split("</section>").next())
        .expect("the list at the top is drawn");
    assert!(
        summary.starts_with(" tabindex=\"-1\" autofocus"),
        "{summary}"
    );
    assert!(summary.contains("2 findings"));
    let error = summary.find("L-T9").expect("the error is listed");
    let warning = summary.find("W2").expect("the warning is listed");
    assert!(error < warning, "errors first");
    assert!(summary.contains(
        "<a href=\"#dt-f.decision_5ftables.0.rows.1.input_5fentries.0\" class=\"fui-diag-where\">Row row_reading, Input fast_rate</a>"
    ), "{summary}");
    assert!(summary.contains("<span class=\"fui-diag-where\">/decision_tables/0</span>"));
    assert!(html.contains("id=\"dt-f.decision_5ftables.0.rows.1.input_5fentries.0\""));
}

#[test]
fn a_focus_the_console_names_goes_to_its_control_and_not_to_the_findings() {
    let html = drawn(
        vec![finding(
            "/decision_tables/0/rows/0/name",
            Gravity::Error,
            "D1",
        )],
        Some(TableFocus::Field(at(
            "/decision_tables/0/rows/0/output_entries/0",
        ))),
    );
    assert!(
        named(&html, "input", "/decision_tables/0/rows/0/output_entries/0")
            .contains_key("autofocus")
    );
    assert_eq!(1, html.matches(" autofocus").count(), "{html}");
}

#[test]
fn a_row_focus_goes_to_its_first_field_and_a_column_focus_to_its_first() {
    let html = drawn(Vec::new(), Some(TableFocus::Row(2)));
    assert!(named(&html, "input", "/decision_tables/0/rows/2/name").contains_key("autofocus"));
    assert_eq!(1, html.matches(" autofocus").count());
    let html = drawn(Vec::new(), Some(TableFocus::Column(Side::Output, 0)));
    assert!(named(&html, "input", "/decision_tables/0/outputs/0/name").contains_key("autofocus"));
    assert_eq!(1, html.matches(" autofocus").count());
}

#[test]
fn a_row_focus_with_no_field_goes_to_its_first_entry() {
    let mut bare = table(Vec::new(), Some(TableFocus::Row(1)));
    for each in &mut bare.rows.items {
        each.fields.clear();
    }
    let html = String::from(decision_table(&en(), &bare).expect("the rows fit"));
    assert!(
        named(&html, "input", "/decision_tables/0/rows/1/input_entries/0")
            .contains_key("autofocus")
    );
    assert_eq!(1, html.matches(" autofocus").count());
}

#[test]
fn a_move_that_can_no_longer_be_taken_passes_the_focus_to_the_other_move() {
    let html = drawn(Vec::new(), Some(TableFocus::Action(Action::Up(0))));
    assert!(button(&html, Action::Down(0)).contains_key("autofocus"));
    let html = drawn(Vec::new(), Some(TableFocus::Action(Action::Down(1))));
    assert!(button(&html, Action::Down(1)).contains_key("autofocus"));
    assert_eq!(1, html.matches(" autofocus").count());
}

#[test]
fn the_grid_is_a_named_scroll_box_the_keyboard_reaches() {
    let html = drawn(Vec::new(), None);
    assert!(has(
        &html,
        "section",
        &[
            ("id", "dt-box"),
            ("aria-label", "Decision table synthetic_screen"),
            ("tabindex", "0"),
            ("class", "fui-dtable-box")
        ]
    ));
}

#[test]
fn the_form_is_a_named_post_with_the_console_s_fields_and_buttons_and_no_inline_style() {
    let html = drawn(Vec::new(), None);
    assert!(has(
        &html,
        "form",
        &[
            ("id", "dt"),
            ("method", "post"),
            ("action", "/modules/draft/tables/0"),
            ("aria-label", "Decision table synthetic_screen")
        ]
    ));
    assert!(has(
        &html,
        "input",
        &[
            ("type", "hidden"),
            ("name", "token"),
            ("value", "synthetic-token-1")
        ]
    ));
    assert!(html.contains("name=\"save\""));
    assert!(!html.contains("style="), "{html}");
    assert!(!html.contains("<script"));
}

#[test]
fn every_string_a_console_hands_the_table_is_escaped() {
    let evil = "<b>\"x\"&'y'</b>";
    let mut hostile = table(Vec::new(), None);
    hostile.label = evil.to_owned();
    hostile.inputs.label = evil.to_owned();
    hostile.inputs.items[0].title = evil.to_owned();
    hostile.rows.items[0].title = evil.to_owned();
    hostile.rows.items[0].inputs[0] = evil.to_owned();
    hostile.rows.empty = evil.to_owned();
    hostile.findings = vec![TreeFinding {
        pointer: String::from("/x\"><b>"),
        gravity: Gravity::Error,
        code: evil.to_owned(),
        message: evil.to_owned(),
    }];
    let html = String::from(decision_table(&en(), &hostile).expect("the rows fit"));
    assert!(!html.contains("<b>"), "{html}");
}

#[test]
fn a_post_of_what_the_table_draws_reads_back_as_the_table_it_drew() {
    let html = drawn(Vec::new(), None);
    let posted = read(&form_body(&html)).expect("the table's own post reads");
    let table = posted.table;
    assert_eq!(Some("collect"), table.value("hit_policy"));
    assert_eq!(Some("sum"), table.value("aggregation"));
    assert_eq!(
        Some("false"),
        table.value("complete"),
        "a clear box reads as false"
    );
    assert_eq!(2, table.inputs.len());
    assert_eq!(Some("reading_low"), table.inputs[1].value("expression"));
    assert_eq!(Some("Integer"), table.outputs[0].value("type"));
    assert_eq!(3, table.rows.len());
    assert_eq!(Some("row_both"), table.rows[2].value("name"));
    assert_eq!(vec!["-", "True"], table.rows[1].inputs);
    assert_eq!(vec!["0"], table.rows[2].outputs);
    assert_eq!(None, posted.action);
    assert_eq!(
        vec![(String::from("token"), String::from("synthetic-token-1"))],
        posted.other
    );
}

#[test]
fn a_pressed_button_posts_its_action() {
    let html = drawn(Vec::new(), None);
    let body = format!(
        "{}&{ACTION}={}",
        form_body(&html),
        form_urlencoded::byte_serialize(
            Action::RemoveColumn(Side::Input, 1).to_string().as_bytes()
        )
        .collect::<String>()
    );
    assert_eq!(
        Some(Action::RemoveColumn(Side::Input, 1)),
        read(&body).expect("the post reads").action
    );
}

/// A body of `pairs`.
fn body(pairs: &[(&str, &str)]) -> String {
    form_urlencoded::Serializer::new(String::new())
        .extend_pairs(pairs)
        .finish()
}

/// The markers and entries of a table of one input, one output and one
/// row, with `extra` after them.
fn minimal(extra: &[(&str, &str)]) -> String {
    let mut pairs = vec![
        (COLUMN, "/decision_tables/0/inputs/0"),
        (COLUMN, "/decision_tables/0/outputs/0"),
        (ROW, "/decision_tables/0/rows/0"),
        ("/decision_tables/0/rows/0/input_entries/0", "-"),
        ("/decision_tables/0/rows/0/output_entries/0", "1"),
    ];
    pairs.extend_from_slice(extra);
    body(&pairs)
}

#[test]
fn a_minimal_post_reads_back() {
    let posted = read(&minimal(&[])).expect("a minimal post reads");
    assert_eq!(
        PostedTable {
            values: Vec::new(),
            inputs: vec![PostedColumn::default()],
            outputs: vec![PostedColumn::default()],
            rows: vec![PostedRow {
                values: Vec::new(),
                inputs: vec![String::from("-")],
                outputs: vec![String::from("1")],
            }],
        },
        posted.table
    );
}

#[test]
fn a_post_the_table_never_draws_is_refused_by_name() {
    let cases: Vec<(String, SubmitError)> = vec![
        (
            minimal(&[("ferroui_table_other", "x")]),
            SubmitError::UnknownName,
        ),
        (
            minimal(&[("ferroui_tree_node", "x /")]),
            SubmitError::UnknownName,
        ),
        (
            minimal(&[("/elsewhere/name", "x")]),
            SubmitError::Stray(at("/elsewhere/name")),
        ),
        (
            minimal(&[("/decision_tables/0/rows/0/x/y", "x")]),
            SubmitError::Stray(at("/decision_tables/0/rows/0/x/y")),
        ),
        (
            minimal(&[("/decision_tables/0/rows/01/name", "x")]),
            SubmitError::Stray(at("/decision_tables/0/rows/01/name")),
        ),
        (
            minimal(&[(COLUMN, "/decision_tables/0/elsewhere/0")]),
            SubmitError::Stray(at("/decision_tables/0/elsewhere/0")),
        ),
        (
            minimal(&[("/decision_tables/0/rows/0/output_entries/0", "2")]),
            SubmitError::Twice,
        ),
        (
            minimal(&[(ROW, "/decision_tables/0/rows/0")]),
            SubmitError::Twice,
        ),
        (
            minimal(&[(ACTION, "add-row"), (ACTION, "add-row")]),
            SubmitError::Twice,
        ),
        (
            minimal(&[("/decision_tables/0/rows/3/name", "x")]),
            SubmitError::Orphan(at("/decision_tables/0/rows/3/name")),
        ),
        (
            minimal(&[(ROW, "/decision_tables/0/rows/2")]),
            SubmitError::Gap(at("/decision_tables/0/rows")),
        ),
        (
            minimal(&[(COLUMN, "/decision_tables/0/inputs/1")]),
            SubmitError::Width(at("/decision_tables/0/rows/0")),
        ),
        (
            minimal(&[("/decision_tables/0/rows/0/input_entries/1", "x")]),
            SubmitError::Width(at("/decision_tables/0/rows/0/input_entries/1")),
        ),
        (
            minimal(&[
                (CHECK, "/decision_tables/0/complete"),
                ("/decision_tables/0/complete", "yes"),
            ]),
            SubmitError::CheckValue,
        ),
    ];
    for (body, refusal) in cases {
        assert_eq!(Err(refusal), read(&body).map(|_| ()), "{body}");
    }
    assert!(matches!(
        read(&minimal(&[(ACTION, "explode")])),
        Err(SubmitError::Action(_))
    ));
    assert!(matches!(
        read(&minimal(&[("/decision_tables/0/~2", "x")])),
        Err(SubmitError::Pointer(_))
    ));
}

/// The table the drawn page posts.
fn posted() -> PostedTable {
    read(&form_body(&drawn(Vec::new(), None)))
        .expect("the table's own post reads")
        .table
}

#[test]
fn add_row_adds_an_empty_row_as_wide_as_the_sides_and_focuses_it() {
    let mut table = posted();
    table.apply(&Action::AddRow).expect("a row is added");
    assert_eq!(4, table.rows.len());
    assert_eq!(vec![String::new(), String::new()], table.rows[3].inputs);
    assert_eq!(vec![String::new()], table.rows[3].outputs);
    assert_eq!(TableFocus::Row(3), Action::AddRow.focus_after(&table));
}

#[test]
fn add_column_adds_an_entry_to_every_row_and_focuses_the_column() {
    let mut table = posted();
    let action = Action::AddColumn(Side::Output);
    table.apply(&action).expect("a column is added");
    assert_eq!(2, table.outputs.len());
    assert!(table.rows.iter().all(|row| row.outputs.len() == 2));
    assert_eq!(
        TableFocus::Column(Side::Output, 1),
        action.focus_after(&table)
    );
}

#[test]
fn remove_column_takes_its_entry_from_every_row() {
    let mut table = posted();
    let action = Action::RemoveColumn(Side::Input, 0);
    table.apply(&action).expect("a column is removed");
    assert_eq!(1, table.inputs.len());
    assert_eq!(Some("reading_low"), table.inputs[0].value("expression"));
    assert_eq!(vec!["-"], table.rows[0].inputs);
    assert_eq!(vec!["True"], table.rows[1].inputs);
    assert_eq!(
        TableFocus::Column(Side::Input, 0),
        action.focus_after(&table)
    );
}

#[test]
fn removing_a_side_s_last_column_focuses_its_add() {
    let mut table = posted();
    let action = Action::RemoveColumn(Side::Output, 0);
    table.apply(&action).expect("a column is removed");
    assert_eq!(
        TableFocus::Action(Action::AddColumn(Side::Output)),
        action.focus_after(&table)
    );
}

#[test]
fn remove_row_focuses_the_next_row_else_the_one_before_else_add_row() {
    let mut table = posted();
    table
        .apply(&Action::RemoveRow(1))
        .expect("a row is removed");
    assert_eq!(Some("row_both"), table.rows[1].value("name"));
    assert_eq!(TableFocus::Row(1), Action::RemoveRow(1).focus_after(&table));
    table
        .apply(&Action::RemoveRow(1))
        .expect("a row is removed");
    assert_eq!(TableFocus::Row(0), Action::RemoveRow(1).focus_after(&table));
    table
        .apply(&Action::RemoveRow(0))
        .expect("a row is removed");
    assert_eq!(
        TableFocus::Action(Action::AddRow),
        Action::RemoveRow(0).focus_after(&table)
    );
}

#[test]
fn up_and_down_move_a_row_and_keep_the_focus_on_its_move() {
    let mut table = posted();
    table.apply(&Action::Up(2)).expect("the row moves up");
    assert_eq!(Some("row_both"), table.rows[1].value("name"));
    assert_eq!(
        TableFocus::Action(Action::Up(1)),
        Action::Up(2).focus_after(&table)
    );
    table.apply(&Action::Down(0)).expect("the row moves down");
    assert_eq!(Some("row_rate"), table.rows[1].value("name"));
    assert_eq!(
        TableFocus::Action(Action::Down(1)),
        Action::Down(0).focus_after(&table)
    );
}

#[test]
fn an_action_past_the_table_is_refused() {
    let mut table = posted();
    for (action, refusal) in [
        (Action::RemoveRow(3), ApplyError::NoSuchRow(3)),
        (Action::Up(3), ApplyError::NoSuchRow(3)),
        (Action::Down(3), ApplyError::NoSuchRow(3)),
        (Action::Up(0), ApplyError::AtTheEdge(0)),
        (Action::Down(2), ApplyError::AtTheEdge(2)),
        (
            Action::RemoveColumn(Side::Output, 1),
            ApplyError::NoSuchColumn(Side::Output, 1),
        ),
    ] {
        assert_eq!(Err(refusal), table.apply(&action), "{action}");
    }
    assert_eq!(posted(), table, "a refused action changes nothing");
}
