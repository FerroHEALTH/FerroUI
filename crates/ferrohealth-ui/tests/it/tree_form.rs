// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The tree form (K2) as the server draws it: every field, node and list
//! named by its JSON Pointer (RFC 6901), the buttons that change the tree
//! as plain submit buttons, each finding on its field, its nearest node or
//! section, or at the top, the escaping of everything a console hands it,
//! and a post of what it draws read back as the tree it drew.

use ferrohealth_ui::html::Html;
use ferrohealth_ui::view::code::Gravity;
use ferrohealth_ui::view::tree_form::pointer::Pointer;
use ferrohealth_ui::view::tree_form::posted::{PostedChild, Submitted};
use ferrohealth_ui::view::tree_form::{
    ACTION, Action, Admitted, CHECK, Child, ChildList, ChildSlot, Control, Focus, Kind, LIST, NODE,
    Node, Section, TreeField, TreeFinding, TreeForm, tree_form,
};

use crate::markup::{Attributes, has, tags};
use crate::render::en;

fn kind(token: &str) -> Kind {
    Kind::new(token).expect("a test kind")
}

fn at(text: &str) -> Pointer {
    Pointer::parse(text).expect("a test pointer")
}

/// A task named `id`.
fn task(id: &str, required: bool) -> Node {
    Node::new(kind("TASK"), "Task")
        .title(id)
        .field(TreeField::new(
            "id",
            "Id",
            Control::Identifier(id.to_owned()),
        ))
        .field(
            TreeField::new("required", "Required", Control::Check(required))
                .help("The group fails without it."),
        )
        .field(TreeField::new(
            "condition",
            "Condition",
            Control::Code(String::from("pulse > 40")),
        ))
        .field(TreeField::new(
            "duration",
            "Minutes",
            Control::Number(String::from("15")),
        ))
}

/// A group named `id` holding `members`.
fn group(id: &str, members: Vec<Node>) -> Node {
    Node::new(kind("GROUP"), "Task group")
        .title(id)
        .field(TreeField::new(
            "id",
            "Id",
            Control::Identifier(id.to_owned()),
        ))
        .child(Child::List(
            ChildList::new(
                Section::new("members", "Members", "No members yet.").admits(vec![
                    Admitted::new(kind("GROUP"), "Task group"),
                    Admitted::new(kind("TASK"), "Task"),
                ]),
            )
            .items(members)
            .bounds(1, None),
        ))
}

/// An invented work plan: a name, a description, two task plans, the
/// first with a body of a group holding a task and a nested group.
fn plan() -> Node {
    let first = Node::new(kind("TASK_PLAN"), "Task plan")
        .title("ward-round")
        .field(TreeField::new(
            "id",
            "Id",
            Control::Identifier(String::from("ward-round")),
        ))
        .field(TreeField::new(
            "ordering",
            "Ordering",
            Control::Choice {
                value: String::from("sequential"),
                options: vec![
                    (String::from("sequential"), String::from("In order")),
                    (String::from("parallel"), String::from("At once")),
                ],
            },
        ))
        .child(Child::Slot(
            ChildSlot::new(Section::new("body", "Body", "No body yet."))
                .node(group(
                    "rounds",
                    vec![
                        task("check-pulse", true),
                        group("night", vec![task("note-sleep", false)]),
                    ],
                ))
                .required(),
        ))
        .child(Child::Slot(ChildSlot::new(
            Section::new("start", "Start", "Starts when the plan starts.")
                .admits(vec![Admitted::new(kind("START"), "Start condition")]),
        )));
    let second = Node::new(kind("TASK_PLAN"), "Task plan")
        .title("discharge")
        .field(TreeField::new(
            "id",
            "Id",
            Control::Identifier(String::from("discharge")),
        ));
    Node::new(kind("WORK_PLAN"), "Work plan")
        .field(TreeField::new(
            "name",
            "Name",
            Control::Text(String::from("Synthetic ward plan")),
        ))
        .field(TreeField::new(
            "description",
            "Description",
            Control::Prose(String::from("Invented for the tests.")),
        ))
        .hidden("_type", "WORK_PLAN")
        .child(Child::List(
            ChildList::new(
                Section::new("plans", "Task plans", "No task plans yet.")
                    .admits(vec![Admitted::new(kind("TASK_PLAN"), "Task plan")]),
            )
            .items(vec![first, second])
            .bounds(1, Some(2)),
        ))
}

fn form(findings: Vec<TreeFinding>, focus: Option<Focus>) -> TreeForm {
    TreeForm {
        id: String::from("wp"),
        action: String::from("/plans/draft"),
        label: String::from("Work plan"),
        heading_level: 2,
        hidden: vec![(String::from("token"), String::from("synthetic-token-1"))],
        root: plan(),
        findings,
        focus,
        actions: Html::raw(String::from(
            "<button type=\"submit\" name=\"save\" value=\"1\" class=\"fui-button fui-button-primary\">Save</button>",
        )),
    }
}

fn drawn(findings: Vec<TreeFinding>, focus: Option<Focus>) -> String {
    tree_form(&en(), &form(findings, focus)).as_str().to_owned()
}

fn finding(pointer: &str, gravity: Gravity, code: &str) -> TreeFinding {
    TreeFinding {
        pointer: pointer.to_owned(),
        gravity,
        code: code.to_owned(),
        message: format!("Message of {code}."),
    }
}

/// The start tag of the `tag` whose `name` attribute is `name`.
fn named(html: &str, tag: &str, name: &str) -> Attributes {
    tags(html, tag)
        .into_iter()
        .find(|attributes| attributes.get("name").map(String::as_str) == Some(name))
        .unwrap_or_else(|| panic!("no <{tag} name={name:?}> in {html}"))
}

/// The text inside the element whose start tag carries `marker`, up to
/// the first `</` after it.
fn inside<'a>(html: &'a str, marker: &str) -> &'a str {
    let start = html.find(marker).expect("the marker is drawn");
    let after = &html[start..];
    let open = after.find('>').expect("the start tag ends") + 1;
    let close = after[open..].find("</").expect("the element closes");
    &after[open..open + close]
}

#[test]
fn every_field_posts_under_its_pointer_and_carries_it_as_its_name() {
    let html = drawn(Vec::new(), None);
    for name in [
        "/name",
        "/plans/0/id",
        "/plans/0/body/id",
        "/plans/0/body/members/0/id",
        "/plans/0/body/members/1/members/0/id",
        "/plans/1/id",
    ] {
        assert!(has(&html, "input", &[("name", name)]), "{name}: {html}");
    }
    assert!(has(&html, "textarea", &[("name", "/description")]));
    assert!(has(
        &html,
        "textarea",
        &[("name", "/plans/0/body/members/0/condition")]
    ));
    assert!(has(&html, "select", &[("name", "/plans/0/ordering")]));
    assert!(has(
        &html,
        "input",
        &[
            ("name", "/plans/0/body/members/0/duration"),
            ("inputmode", "decimal")
        ]
    ));
    assert!(has(
        &html,
        "input",
        &[
            ("type", "hidden"),
            ("name", "/_type"),
            ("value", "WORK_PLAN")
        ]
    ));
}

#[test]
fn every_node_and_list_carries_its_pointer_and_posts_its_marker() {
    let html = drawn(Vec::new(), None);
    for (kind, pointer) in [
        ("WORK_PLAN", ""),
        ("TASK_PLAN", "/plans/0"),
        ("GROUP", "/plans/0/body"),
        ("TASK", "/plans/0/body/members/0"),
        ("GROUP", "/plans/0/body/members/1"),
        ("TASK_PLAN", "/plans/1"),
    ] {
        assert!(
            has(
                &html,
                "input",
                &[("name", NODE), ("value", &format!("{kind} {pointer}"))]
            ),
            "{kind} {pointer}"
        );
        if !pointer.is_empty() {
            assert!(
                has(
                    &html,
                    "div",
                    &[("class", "fui-treeform-node"), ("data-pointer", pointer)]
                ),
                "{pointer}"
            );
        }
    }
    for list in [
        "/plans",
        "/plans/0/body/members",
        "/plans/0/body/members/1/members",
    ] {
        assert!(
            has(&html, "input", &[("name", LIST), ("value", list)]),
            "{list}"
        );
        assert!(has(
            &html,
            "div",
            &[("class", "fui-treeform-section"), ("data-pointer", list)]
        ));
    }
    assert!(
        !has(
            &html,
            "input",
            &[("name", LIST), ("value", "/plans/0/body")]
        ),
        "a member posts no list marker"
    );
}

#[test]
fn a_post_of_what_the_form_draws_reads_back_as_the_tree_it_drew() {
    let html = drawn(Vec::new(), None);
    let decode = |value: &str| {
        value
            .replace("&#34;", "\"")
            .replace("&#39;", "'")
            .replace("&#60;", "<")
            .replace("&#62;", ">")
            .replace("&#38;", "&")
    };
    let mut pairs: Vec<(String, String)> = Vec::new();
    for input in tags(&html, "input") {
        let (Some(name), Some(value)) = (input.get("name"), input.get("value")) else {
            continue;
        };
        if input.get("type").map(String::as_str) == Some("checkbox")
            && !input.contains_key("checked")
        {
            continue;
        }
        pairs.push((decode(name), decode(value)));
    }
    for select in tags(&html, "select") {
        let name = select.get("name").expect("a select's name");
        let drawn = inside(&html, &format!("name=\"{name}\""));
        let chosen = drawn
            .split("<option ")
            .find(|option| option.contains(" selected"))
            .and_then(|option| option.split('"').nth(1))
            .expect("one option is chosen");
        pairs.push((decode(name), decode(chosen)));
    }
    for textarea in tags(&html, "textarea") {
        let name = textarea.get("name").expect("a text area's name");
        let text = inside(&html, &format!("<textarea id=\"{}\"", textarea["id"]));
        pairs.push((decode(name), decode(text.trim_start_matches('\n'))));
    }
    let body: String = form_urlencoded::Serializer::new(String::new())
        .extend_pairs(pairs)
        .finish();
    let posted = Submitted::read(&body).expect("the form's own post reads");
    assert_eq!(kind("WORK_PLAN"), posted.root.kind);
    assert_eq!(Some("Synthetic ward plan"), posted.root.value("name"));
    assert_eq!(Some("WORK_PLAN"), posted.root.value("_type"));
    assert_eq!(None, posted.action, "no button was pressed");
    assert_eq!(
        vec![(String::from("token"), String::from("synthetic-token-1"))],
        posted.other
    );
    let Some(PostedChild::List(plans)) = posted.root.child("plans") else {
        panic!("the plans read as a list");
    };
    assert_eq!(2, plans.len());
    assert_eq!(Some("sequential"), plans[0].value("ordering"));
    let Some(PostedChild::One(body)) = plans[0].child("body") else {
        panic!("the body reads as a member");
    };
    let Some(PostedChild::List(members)) = body.child("members") else {
        panic!("the members read as a list");
    };
    assert_eq!(Some("true"), members[0].value("required"));
    assert_eq!(Some("pulse > 40"), members[0].value("condition"));
    let Some(PostedChild::List(night)) = members[1].child("members") else {
        panic!("the nested members read as a list");
    };
    assert_eq!(
        Some("false"),
        night[0].value("required"),
        "a clear box reads as false"
    );
    assert_eq!(
        None,
        plans[0].child("start"),
        "an empty member posts nothing"
    );
}

#[test]
fn a_checkbox_posts_true_and_its_marker_names_its_pointer() {
    let html = drawn(Vec::new(), None);
    let pointer = "/plans/0/body/members/0/required";
    let checkbox = named(&html, "input", pointer);
    assert_eq!(Some("checkbox"), checkbox.get("type").map(String::as_str));
    assert_eq!(Some("true"), checkbox.get("value").map(String::as_str));
    assert!(checkbox.contains_key("checked"));
    assert!(has(&html, "input", &[("name", CHECK), ("value", pointer)]));
    assert_eq!(
        Some(format!("{}-help", checkbox["id"])),
        checkbox.get("aria-describedby").cloned(),
        "the box names its help line"
    );
}

#[test]
fn a_choice_keeps_a_value_no_option_holds_chosen() {
    let mut drawn_form = form(Vec::new(), None);
    drawn_form.root = Node::new(kind("ROOT"), "Root").field(TreeField::new(
        "ordering",
        "Ordering",
        Control::Choice {
            value: String::from("unknown"),
            options: vec![(String::from("sequential"), String::from("In order"))],
        },
    ));
    let html = tree_form(&en(), &drawn_form).as_str().to_owned();
    assert!(
        has(&html, "option", &[("value", "unknown"), ("selected", "")]),
        "the value in force stays chosen: {html}"
    );
}

#[test]
fn a_list_item_has_move_up_move_down_and_remove_as_plain_submit_buttons() {
    let html = drawn(Vec::new(), None);
    let named_button = |value: &str| {
        tags(&html, "button")
            .into_iter()
            .find(|button| button.get("value").map(String::as_str) == Some(value))
            .unwrap_or_else(|| panic!("no button posts {value:?}"))
    };
    let up = named_button("up /plans/0/body/members/1");
    assert_eq!(Some(ACTION), up.get("name").map(String::as_str));
    assert_eq!(Some("submit"), up.get("type").map(String::as_str));
    assert!(
        up.contains_key("formnovalidate"),
        "a move skips the form's checks"
    );
    assert!(!up.contains_key("disabled"));
    assert_eq!(
        Some("Move Task group night up"),
        up.get("aria-label").map(String::as_str)
    );
    assert!(
        named_button("up /plans/0/body/members/0").contains_key("disabled"),
        "the first item cannot move up"
    );
    assert!(
        named_button("down /plans/0/body/members/1").contains_key("disabled"),
        "the last item cannot move down"
    );
    assert!(!named_button("down /plans/0/body/members/0").contains_key("disabled"));
    assert_eq!(
        Some("Remove Task check-pulse"),
        named_button("remove /plans/0/body/members/0")
            .get("aria-label")
            .map(String::as_str)
    );
    assert!(
        named_button("remove /plans/0/body/members/1/members/0").contains_key("disabled"),
        "a list at its fewest keeps its last child"
    );
}

#[test]
fn a_required_member_has_no_remove_and_an_empty_member_offers_its_add() {
    let html = drawn(Vec::new(), None);
    assert!(
        !html.contains("value=\"remove /plans/0/body\""),
        "a required member's child stays"
    );
    assert!(
        !html.contains("value=\"up /plans/0/body\""),
        "a member's child does not move"
    );
    let add = tags(&html, "button")
        .into_iter()
        .find(|button| button.get("value").map(String::as_str) == Some("add START /plans/0/start"))
        .expect("the empty member's Add");
    assert_eq!(Some(ACTION), add.get("name").map(String::as_str));
    assert!(add.contains_key("formnovalidate"));
    assert!(html.contains("Add Start condition"), "{html}");
    assert!(html.contains("Starts when the plan starts."));
}

#[test]
fn a_section_admitting_several_kinds_offers_them_in_a_menu_of_submit_buttons() {
    let html = drawn(Vec::new(), None);
    for kind in ["GROUP", "TASK"] {
        assert!(
            has(
                &html,
                "button",
                &[
                    ("role", "menuitem"),
                    ("type", "submit"),
                    ("name", ACTION),
                    ("value", &format!("add {kind} /plans/0/body/members"))
                ]
            ),
            "{kind}: {html}"
        );
    }
    assert!(has(
        &html,
        "summary",
        &[("aria-label", "Add to Members"), ("aria-haspopup", "menu")]
    ));
}

#[test]
fn a_full_list_draws_its_add_disabled() {
    let html = drawn(Vec::new(), None);
    let add = tags(&html, "button")
        .into_iter()
        .find(|button| button.get("value").map(String::as_str) == Some("add TASK_PLAN /plans"))
        .expect("the plans' Add");
    assert!(add.contains_key("disabled"), "two task plans fill the list");
}

#[test]
fn a_finding_on_a_field_is_drawn_under_it_with_its_code_and_refuses_the_control() {
    let html = drawn(
        vec![finding("/plans/0/body/members/0/id", Gravity::Error, "D3")],
        None,
    );
    let input = named(&html, "input", "/plans/0/body/members/0/id");
    let error = format!("{}-error", input["id"]);
    assert_eq!(Some("true"), input.get("aria-invalid").map(String::as_str));
    assert_eq!(Some(&error), input.get("aria-describedby"));
    assert!(has(
        &html,
        "ul",
        &[("id", &error), ("class", "fui-treeform-findings")]
    ));
    let line = inside(&html, &format!("<ul id=\"{error}\""));
    assert!(line.contains("fui-tone-bad"), "{line}");
    let drawn_line = &html[html.find(&format!("<ul id=\"{error}\"")).expect("the line")..];
    assert!(drawn_line.contains("<code class=\"fui-treeform-finding-code\">D3</code>"));
    assert!(drawn_line.contains("Message of D3."));
    assert!(
        drawn_line.contains(">Error</span>"),
        "the gravity is a word too"
    );
}

#[test]
fn a_finding_below_a_field_is_drawn_on_that_field() {
    let html = drawn(
        vec![finding(
            "/plans/0/body/members/0/condition/expression",
            Gravity::Error,
            "L-9",
        )],
        None,
    );
    let area = named(&html, "textarea", "/plans/0/body/members/0/condition");
    assert_eq!(Some("true"), area.get("aria-invalid").map(String::as_str));
}

#[test]
fn a_warning_on_a_field_describes_it_and_does_not_refuse_it() {
    let html = drawn(vec![finding("/name", Gravity::Warning, "W1")], None);
    let input = named(&html, "input", "/name");
    assert!(!input.contains_key("aria-invalid"));
    assert_eq!(
        Some(format!("{}-error", input["id"])),
        input.get("aria-describedby").cloned()
    );
    assert!(html.contains("fui-treeform-finding fui-tone-warn"));
}

#[test]
fn a_finding_that_names_no_field_is_drawn_on_its_nearest_node() {
    let html = drawn(
        vec![finding(
            "/plans/0/body/members/1/join",
            Gravity::Error,
            "D7",
        )],
        None,
    );
    let id = "wp-n.plans.0.body.members.1";
    assert!(
        has(
            &html,
            "div",
            &[
                ("id", id),
                ("data-pointer", "/plans/0/body/members/1"),
                ("aria-describedby", &format!("{id}-findings"))
            ]
        ),
        "{html}"
    );
    assert!(has(&html, "ul", &[("id", &format!("{id}-findings"))]));
}

#[test]
fn a_finding_past_a_list_s_last_item_is_drawn_on_the_list() {
    let html = drawn(
        vec![finding("/plans/0/body/members/9/id", Gravity::Error, "D2")],
        None,
    );
    let id = "wp-c.plans.0.body.members";
    assert!(has(
        &html,
        "div",
        &[("id", id), ("aria-describedby", &format!("{id}-findings"))]
    ));
}

#[test]
fn a_finding_on_an_empty_member_is_drawn_on_the_member() {
    let html = drawn(vec![finding("/plans/0/start", Gravity::Error, "D5")], None);
    assert!(has(
        &html,
        "div",
        &[
            ("id", "wp-c.plans.0.start"),
            ("aria-describedby", "wp-c.plans.0.start-findings")
        ]
    ));
}

#[test]
fn a_finding_that_names_nothing_on_the_page_is_drawn_at_the_top_with_its_code() {
    let html = drawn(
        vec![
            finding("/timeline_origin", Gravity::Error, "D9"),
            finding("", Gravity::Warning, "W0"),
            finding("plans/0", Gravity::Error, "X1"),
        ],
        None,
    );
    let top = inside(&html, "class=\"fui-treeform-summary-title\"");
    assert_eq!("3 findings", top);
    for code in ["D9", "W0", "X1"] {
        assert!(
            html.contains(&format!("<code class=\"fui-diag-code\">{code}</code>")),
            "{code}"
        );
    }
    assert!(html.contains("<span class=\"fui-diag-where\">/timeline_origin</span>"));
    assert!(html.contains("<span class=\"fui-diag-where\">plans/0</span>"));
    assert!(
        !html.contains("class=\"fui-treeform-findings\""),
        "nothing is drawn on a place: {html}"
    );
    assert!(
        html.find("fui-diag-code\">D9").expect("D9") < html.find("fui-diag-code\">W0").expect("W0"),
        "errors come first"
    );
}

#[test]
fn the_top_links_each_placed_finding_to_its_place_and_takes_the_focus() {
    let html = drawn(
        vec![finding("/plans/0/body/members/0/id", Gravity::Error, "D3")],
        None,
    );
    let input = named(&html, "input", "/plans/0/body/members/0/id");
    assert!(has(
        &html,
        "a",
        &[
            ("href", &format!("#{}", input["id"])),
            ("class", "fui-diag-where")
        ]
    ));
    assert!(has(
        &html,
        "section",
        &[
            ("id", "wp-findings"),
            ("tabindex", "-1"),
            ("autofocus", ""),
            ("aria-labelledby", "wp-findings-title")
        ]
    ));
    let clean = drawn(Vec::new(), None);
    assert!(
        !clean.contains("fui-treeform-summary"),
        "no findings, no list"
    );
}

#[test]
fn a_focus_the_console_names_goes_to_its_control_and_not_to_the_findings() {
    let html = drawn(
        vec![finding("/name", Gravity::Error, "D1")],
        Some(Focus::Field(at("/plans/1/id"))),
    );
    assert!(named(&html, "input", "/plans/1/id").contains_key("autofocus"));
    assert!(!has(&html, "section", &[("autofocus", "")]));
    assert_eq!(1, html.matches(" autofocus").count());
}

#[test]
fn a_move_that_can_no_longer_be_taken_passes_the_focus_to_the_other_move() {
    let html = drawn(
        Vec::new(),
        Some(Focus::Action(Action::Up(at("/plans/0/body/members/0")))),
    );
    let focused: Vec<Attributes> = tags(&html, "button")
        .into_iter()
        .filter(|button| button.contains_key("autofocus"))
        .collect();
    assert_eq!(1, focused.len(), "{focused:?}");
    assert_eq!(
        Some("down /plans/0/body/members/0"),
        focused[0].get("value").map(String::as_str)
    );
}

#[test]
fn a_node_focus_goes_to_its_first_field() {
    let html = drawn(Vec::new(), Some(Focus::Node(at("/plans/1"))));
    assert!(named(&html, "input", "/plans/1/id").contains_key("autofocus"));
    assert_eq!(1, html.matches(" autofocus").count());
}

#[test]
fn the_nodes_headings_go_one_level_down_per_level_of_nesting() {
    let html = drawn(Vec::new(), None);
    assert!(has(&html, "h2", &[("id", "wp-n.plans.0-head")]));
    assert!(has(&html, "h3", &[("id", "wp-n.plans.0.body-head")]));
    assert!(has(
        &html,
        "h4",
        &[("id", "wp-n.plans.0.body.members.1-head")]
    ));
    assert!(has(
        &html,
        "h5",
        &[("id", "wp-n.plans.0.body.members.1.members.0-head")]
    ));
    assert!(has(
        &html,
        "div",
        &[("role", "group"), ("aria-labelledby", "wp-n.plans.0-head")]
    ));
}

#[test]
fn the_form_is_a_named_post_with_the_console_s_fields_and_buttons_and_no_inline_style() {
    let html = drawn(Vec::new(), None);
    assert!(has(
        &html,
        "form",
        &[
            ("id", "wp"),
            ("method", "post"),
            ("action", "/plans/draft"),
            ("aria-label", "Work plan")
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
fn every_string_a_console_hands_the_form_is_escaped() {
    let evil = "<b>\"x\"&'y'</b>";
    let escaped = "&#60;b&#62;&#34;x&#34;&#38;&#39;y&#39;&#60;/b&#62;";
    let node = Node::new(kind("EVIL"), evil)
        .title(evil)
        .field(TreeField::new(evil, evil, Control::Text(evil.to_owned())).help(evil))
        .field(TreeField::new("p", evil, Control::Prose(evil.to_owned())))
        .field(TreeField::new(
            "c",
            evil,
            Control::Choice {
                value: evil.to_owned(),
                options: vec![(evil.to_owned(), evil.to_owned())],
            },
        ))
        .field(TreeField::new("k", evil, Control::Check(true)))
        .hidden(evil, evil);
    let root = Node::new(kind("ROOT"), "Root")
        .child(Child::List(
            ChildList::new(
                Section::new(evil, evil, evil).admits(vec![Admitted::new(kind("EVIL"), evil)]),
            )
            .items(vec![node]),
        ))
        .child(Child::Slot(ChildSlot::new(
            Section::new("slot", evil, evil).admits(vec![
                Admitted::new(kind("A"), evil),
                Admitted::new(kind("B"), evil),
            ]),
        )));
    let html = tree_form(
        &en(),
        &TreeForm {
            id: String::from("evil"),
            action: evil.to_owned(),
            label: evil.to_owned(),
            heading_level: 2,
            hidden: vec![(evil.to_owned(), evil.to_owned())],
            root,
            findings: vec![
                TreeFinding {
                    pointer: evil.to_owned(),
                    gravity: Gravity::Error,
                    code: evil.to_owned(),
                    message: evil.to_owned(),
                },
                TreeFinding {
                    pointer: String::from("/slot"),
                    gravity: Gravity::Warning,
                    code: evil.to_owned(),
                    message: evil.to_owned(),
                },
            ],
            focus: None,
            actions: Html::empty(),
        },
    )
    .as_str()
    .to_owned();
    assert!(!html.contains("<b>"), "{html}");
    assert!(!html.contains("\"x\""), "{html}");
    assert!(html.contains(escaped), "{html}");
}

#[test]
fn a_text_area_keeps_a_leading_line_break_the_parser_would_drop() {
    let mut drawn_form = form(Vec::new(), None);
    drawn_form.root = Node::new(kind("ROOT"), "Root").field(TreeField::new(
        "code",
        "Code",
        Control::Code(String::from("\nfirst")),
    ));
    let html = tree_form(&en(), &drawn_form).as_str().to_owned();
    assert!(html.contains(">\n\nfirst</textarea>"), "{html}");
}
