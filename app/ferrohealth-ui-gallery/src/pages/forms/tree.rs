// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The tree form page (K2): an invented work plan edited as nested forms.
//!
//! The page keeps no state: each post carries the whole document, which
//! the page reads back, changes by the button pressed and draws again with
//! the findings of its own small check and the focus where the action
//! left it, as a console's editor does with its server's dry run.

use ferrohealth_ui::html::Html;
use ferrohealth_ui::i18n::Arg;
use ferrohealth_ui::tone::Tone;
use ferrohealth_ui::view::action::ActionGroup;
use ferrohealth_ui::view::button::Variant;
use ferrohealth_ui::view::code::Gravity;
use ferrohealth_ui::view::notice::{Announce, notice_text};
use ferrohealth_ui::view::surface::{card, card_action, page_header};
use ferrohealth_ui::view::tree_form::pointer::Pointer;
use ferrohealth_ui::view::tree_form::posted::{PostedChild, PostedNode, Submitted};
use ferrohealth_ui::view::tree_form::{
    Admitted, Child, ChildList, ChildSlot, Control, Focus, Kind, Node, Section, TreeField,
    TreeFinding, TreeForm, tree_form,
};

use crate::locale::Msg;
use crate::page::Page;
use crate::visit::Visit;

/// The kinds of the invented work plan.
const WORK_PLAN: &str = "work-plan";
const TASK_PLAN: &str = "task-plan";
const GROUP: &str = "group";
const TASK: &str = "task";
const EXIT: &str = "exit";

/// The page's own address, which its form posts to.
fn path(v: &Visit) -> String {
    format!("/{}/forms/tree", v.brand.key())
}

/// The kind `token`, one of the page's own.
#[expect(
    clippy::expect_used,
    reason = "each of the page's kinds is a token with no white space, by inspection"
)]
fn kind(token: &'static str) -> Kind {
    Kind::new(token).expect("the page's own kind should be a token")
}

/// A node of `kind` holding `values` and `children`.
fn posted(
    kind_token: &'static str,
    values: &[(&str, &str)],
    children: Vec<(&str, PostedChild)>,
) -> PostedNode {
    PostedNode {
        kind: kind(kind_token),
        values: values
            .iter()
            .map(|(key, value)| ((*key).to_owned(), (*value).to_owned()))
            .collect(),
        children: children
            .into_iter()
            .map(|(key, child)| (key.to_owned(), child))
            .collect(),
    }
}

/// A task named `id`.
fn task(id: &str, instructions: &str, required: &str) -> PostedNode {
    posted(
        TASK,
        &[
            ("id", id),
            ("instructions", instructions),
            ("required", required),
            ("duration", "PT5M"),
            ("condition", ""),
        ],
        Vec::new(),
    )
}

/// A group named `id` running `members` in `ordering`.
fn group(id: &str, ordering: &str, members: Vec<PostedNode>) -> PostedNode {
    posted(
        GROUP,
        &[("id", id), ("ordering", ordering)],
        vec![("members", PostedChild::List(members))],
    )
}

/// The invented work plan the page opens with: an id used twice, a group
/// of one member, and no timeline origin, so a finding lands on a field,
/// on a node and at the top.
fn first_draft(v: &Visit) -> PostedNode {
    let ward = posted(
        TASK_PLAN,
        &[("id", "ward-round")],
        vec![(
            "body",
            PostedChild::One(group(
                "rounds",
                "sequential",
                vec![
                    task("check-pulse", &v.tr(Msg::TfDocPulse), "true"),
                    task("check-pulse", &v.tr(Msg::TfDocBreathing), "true"),
                    group(
                        "night",
                        "parallel",
                        vec![task("note-sleep", &v.tr(Msg::TfDocNight), "false")],
                    ),
                ],
            )),
        )],
    );
    let discharge = posted(
        TASK_PLAN,
        &[("id", "discharge")],
        vec![(
            "body",
            PostedChild::One(group(
                "leave",
                "sequential",
                vec![
                    task("hand-over", &v.tr(Msg::TfDocHandOver), "true"),
                    task("book-transport", &v.tr(Msg::TfDocTransport), "false"),
                ],
            )),
        )],
    );
    posted(
        WORK_PLAN,
        &[
            ("name", &v.tr(Msg::TfDocName)),
            ("description", &v.tr(Msg::TfDocDescription)),
        ],
        vec![("plans", PostedChild::List(vec![ward, discharge]))],
    )
}

/// The value posted for `key`, or none.
fn value(node: &PostedNode, key: &str) -> String {
    node.value(key).map_or_else(String::new, str::to_owned)
}

/// The nodes of the list `key` of `node`.
fn items<'a>(node: &'a PostedNode, key: &str) -> &'a [PostedNode] {
    match node.child(key) {
        Some(PostedChild::List(items)) => items,
        Some(PostedChild::One(_)) | None => &[],
    }
}

/// The child of the member `key` of `node`.
fn member<'a>(node: &'a PostedNode, key: &str) -> Option<&'a PostedNode> {
    match node.child(key) {
        Some(PostedChild::One(child)) => Some(child),
        Some(PostedChild::List(_)) | None => None,
    }
}

/// The id field every titled node opens with.
fn id_field(v: &Visit, node: &PostedNode) -> TreeField {
    TreeField::new(
        "id",
        v.tr(Msg::TfId),
        Control::Identifier(value(node, "id")),
    )
    .help(v.tr(Msg::TfIdHelp))
}

/// The nodes of `list`, each described; `None` when one is of a kind the
/// page does not draw.
fn described(v: &Visit, list: &[PostedNode]) -> Option<Vec<Node>> {
    list.iter().map(|each| describe(v, each)).collect()
}

/// The description of the task `node`.
fn task_node(v: &Visit, node: &PostedNode) -> Node {
    Node::new(node.kind.clone(), v.tr(Msg::TfKindTask))
        .title(value(node, "id"))
        .field(id_field(v, node))
        .field(TreeField::new(
            "instructions",
            v.tr(Msg::TfInstructions),
            Control::Prose(value(node, "instructions")),
        ))
        .field(
            TreeField::new(
                "required",
                v.tr(Msg::TfRequired),
                Control::Check(node.value("required") == Some("true")),
            )
            .help(v.tr(Msg::TfRequiredHelp)),
        )
        .field(TreeField::new(
            "duration",
            v.tr(Msg::TfDuration),
            Control::Text(value(node, "duration")),
        ))
        .field(TreeField::new(
            "condition",
            v.tr(Msg::TfCondition),
            Control::Code(value(node, "condition")),
        ))
}

/// The description of `node` the tree form draws; `None` for a kind the
/// page does not draw.
fn describe(v: &Visit, node: &PostedNode) -> Option<Node> {
    let label = |msg: Msg| v.tr(msg);
    let task_plan = Admitted::new(kind(TASK_PLAN), label(Msg::TfKindTaskPlan));
    let group_kind = Admitted::new(kind(GROUP), label(Msg::TfKindGroup));
    let task_kind = Admitted::new(kind(TASK), label(Msg::TfKindTask));
    let exit_kind = Admitted::new(kind(EXIT), label(Msg::TfKindExit));
    let drawn = match node.kind.as_str() {
        WORK_PLAN => Node::new(node.kind.clone(), label(Msg::TfKindWorkPlan))
            .field(TreeField::new(
                "name",
                label(Msg::TfName),
                Control::Text(value(node, "name")),
            ))
            .field(TreeField::new(
                "description",
                label(Msg::TfDescription),
                Control::Prose(value(node, "description")),
            ))
            .child(Child::List(
                ChildList::new(
                    Section::new("plans", label(Msg::TfPlans), label(Msg::TfPlansEmpty))
                        .admits(vec![task_plan]),
                )
                .items(described(v, items(node, "plans"))?)
                .bounds(1, None),
            )),
        TASK_PLAN => {
            let mut body = ChildSlot::new(
                Section::new("body", label(Msg::TfBody), label(Msg::TfBodyEmpty))
                    .admits(vec![group_kind]),
            )
            .required();
            if let Some(child) = member(node, "body") {
                body = body.node(describe(v, child)?);
            }
            let mut exit = ChildSlot::new(
                Section::new("exit", label(Msg::TfExit), label(Msg::TfExitEmpty))
                    .admits(vec![exit_kind]),
            );
            if let Some(child) = member(node, "exit") {
                exit = exit.node(describe(v, child)?);
            }
            Node::new(node.kind.clone(), label(Msg::TfKindTaskPlan))
                .title(value(node, "id"))
                .field(id_field(v, node))
                .child(Child::Slot(body))
                .child(Child::Slot(exit))
        }
        GROUP => Node::new(node.kind.clone(), label(Msg::TfKindGroup))
            .title(value(node, "id"))
            .field(id_field(v, node))
            .field(TreeField::new(
                "ordering",
                label(Msg::TfOrdering),
                Control::Choice {
                    value: value(node, "ordering"),
                    options: vec![
                        (String::from("sequential"), label(Msg::TfSequential)),
                        (String::from("parallel"), label(Msg::TfParallel)),
                    ],
                },
            ))
            .child(Child::List(
                ChildList::new(
                    Section::new("members", label(Msg::TfMembers), label(Msg::TfMembersEmpty))
                        .admits(vec![group_kind, task_kind]),
                )
                .items(described(v, items(node, "members"))?)
                .bounds(1, None),
            )),
        TASK => task_node(v, node),
        EXIT => Node::new(node.kind.clone(), label(Msg::TfKindExit)).field(TreeField::new(
            "condition",
            label(Msg::TfCondition),
            Control::Code(value(node, "condition")),
        )),
        _ => return None,
    };
    Some(drawn)
}

/// The page's own small check of `node` at `at`: an id is required and
/// used once, and a group holds more than one member.
fn check(
    v: &Visit,
    node: &PostedNode,
    at: &Pointer,
    seen: &mut Vec<String>,
    out: &mut Vec<TreeFinding>,
) {
    let finding = |pointer: &Pointer, gravity, code: &str, message: String| TreeFinding {
        pointer: pointer.to_string(),
        gravity,
        code: code.to_owned(),
        message,
    };
    // NOTE: no specification governs this: our own design; a node Add made
    // posts no id yet, which reads as empty.
    if matches!(node.kind.as_str(), TASK_PLAN | GROUP | TASK) {
        let id = node.value("id").unwrap_or("");
        if id.is_empty() {
            out.push(finding(
                &at.child("id"),
                Gravity::Error,
                "D1",
                v.tr(Msg::TfD1),
            ));
        } else if seen.iter().any(|each| each == id) {
            out.push(finding(
                &at.child("id"),
                Gravity::Error,
                "D3",
                v.tr_with(Msg::TfD3, &[("value", Arg::from(id.to_owned()))]),
            ));
        } else {
            seen.push(id.to_owned());
        }
    }
    if node.kind.as_str() == GROUP && items(node, "members").len() == 1 {
        out.push(finding(at, Gravity::Warning, "W2", v.tr(Msg::TfW2)));
    }
    for (key, child) in &node.children {
        match child {
            PostedChild::One(one) => check(v, one, &at.child(key.clone()), seen, out),
            PostedChild::List(list) => {
                for (index, item) in list.iter().enumerate() {
                    check(v, item, &at.child(key.clone()).index(index), seen, out);
                }
            }
        }
    }
}

/// The document a post of a tree form carries, changed by its action,
/// and where the focus goes; `None` for a post the form never draws.
pub(super) fn applied(body: &str) -> Option<(PostedNode, Option<Focus>)> {
    let Submitted {
        mut root, action, ..
    } = Submitted::read(body).ok()?;
    let focus = match action {
        Some(action) => {
            root.apply(&action).ok()?;
            Some(action.focus_after(&root))
        }
        None => None,
    };
    Some((root, focus))
}

/// The primary submit button that ends a tree form page, saying `words`.
pub(super) fn check_button(words: String) -> Html {
    Html::raw(format!(
        "<button type=\"submit\" class=\"{}\">{}</button>",
        Variant::Primary.class(),
        Html::text(words)
    ))
}

/// The first draft and its description, with no focus.
#[expect(
    clippy::expect_used,
    reason = "the first draft holds only the page's own kinds, each of which it describes, by inspection"
)]
fn first_root(v: &Visit) -> (PostedNode, Node, Option<Focus>) {
    let draft = first_draft(v);
    let root = describe(v, &draft).expect("the first draft should be described");
    (draft, root, None)
}

/// The forms page's card that leads to the tree form.
#[must_use]
pub fn lead(v: &Visit) -> Html {
    card(
        v.tr(Msg::TfTitle),
        Html::raw(format!("<p>{}</p>", Html::text(v.tr(Msg::TfCardBody))))
            .then(card_action(path(v), v.tr(Msg::TfOpen))),
    )
}

/// The tree form page, drawn again with the document the form body
/// `body` carries, changed by its button, when the page was posted to.
#[must_use]
pub fn page(v: &Visit, body: Option<&str>) -> Page {
    let read_back = body
        .and_then(applied)
        .and_then(|(document, focus)| describe(v, &document).map(|root| (document, root, focus)));
    let refused = body.is_some() && read_back.is_none();
    let (document, root, focus) = read_back.unwrap_or_else(|| first_root(v));
    let mut findings = Vec::new();
    check(
        v,
        &document,
        &Pointer::root(),
        &mut Vec::new(),
        &mut findings,
    );
    findings.push(TreeFinding {
        pointer: String::from("/timeline_origin"),
        gravity: Gravity::Warning,
        code: String::from("W9"),
        message: v.tr(Msg::TfW9),
    });
    let form = tree_form(
        &v.locale,
        &TreeForm {
            id: String::from("tree-form"),
            action: path(v),
            label: v.tr(Msg::TfFormLabel),
            heading_level: 3,
            hidden: Vec::new(),
            root,
            findings,
            focus,
            actions: check_button(v.tr(Msg::TfCheck)),
        },
    );
    let header = page_header(
        &v.locale,
        v.tr(Msg::TfTitle),
        Some(v.tr(Msg::TfSubtitle)),
        ActionGroup::default(),
    );
    let warning = if refused {
        notice_text(Tone::Bad, Announce::Alert, v.tr(Msg::TfRefused))
    } else {
        Html::empty()
    };
    let page = Page::shell(
        v.tr(Msg::TfTitle),
        Html::join([header, warning, card(v.tr(Msg::TfFormLabel), form)]),
    );
    if refused {
        page.with_status(http::StatusCode::BAD_REQUEST)
    } else {
        page
    }
}
