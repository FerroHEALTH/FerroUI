// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The template form page: record objects edited as shaped members of a
//! tree form.
//!
//! An invented prototype entry and test composition, edited as FerroTASK's
//! console edits an action's prototype and a test case's compositions
//! against their operational template.
//!
//! The page keeps no state: each post carries the whole record, which the
//! page reads back as JSON through the members' shapes, checks with its
//! own small rule and draws again, with the JSON it read beside the form.

use ferrohealth_ui::highlight::Language;
use ferrohealth_ui::html::Html;
use ferrohealth_ui::tone::Tone;
use ferrohealth_ui::view::action::ActionGroup;
use ferrohealth_ui::view::code::{Code, Gravity, code_viewer};
use ferrohealth_ui::view::notice::{Announce, notice_text};
use ferrohealth_ui::view::surface::{card, card_action, page_header};
use ferrohealth_ui::view::tree_form::pointer::Pointer;
use ferrohealth_ui::view::tree_form::posted::PostedNode;
use ferrohealth_ui::view::tree_form::shape::{ChildShape, ReadError, ShapeError};
use ferrohealth_ui::view::tree_form::{Focus, Node, TreeFinding, TreeForm, tree_form};
use serde_json::{Map, Value};

use super::tree::{applied, check_button};
use crate::locale::Msg;
use crate::page::Page;
use crate::template_data::{
    EXAMPLE, HIGH_RATE, NO_RATE, RATE, UNREAD, compositions, first_compositions, first_prototype,
    kind, prototype,
};
use crate::visit::Visit;

/// The highest rate the page's check takes without a warning.
const RATE_LIMIT: f64 = 180.0;

/// The page's own address, which its form posts to.
fn path(v: &Visit) -> String {
    format!("/{}/forms/template", v.brand.key())
}

/// The page's two shaped members, the prototype first.
fn members(v: &Visit) -> [ChildShape; 2] {
    [prototype(v), compositions(v)]
}

/// The pointer of the root's member `shape`.
fn place(shape: &ChildShape) -> Pointer {
    Pointer::root().child(shape.key.clone())
}

/// The record the page opens with, as the form's state.
fn first_draft(v: &Visit) -> Result<PostedNode, ShapeError> {
    let mut root = PostedNode::new(kind(EXAMPLE));
    for (shape, value) in members(v)
        .iter()
        .zip([first_prototype(v), first_compositions(v)])
    {
        if let Some(child) = shape.posted(Some(&value), &place(shape))? {
            root.children.push((shape.key.clone(), child));
        }
    }
    Ok(root)
}

/// The record a post carries, changed by its action, and where the focus
/// goes; `None` for a post the form never draws or of another document.
fn read(v: &Visit, body: &str) -> Option<(PostedNode, Option<Focus>)> {
    let (root, focus) = applied(body)?;
    let members = members(v);
    let ours = root.kind == kind(EXAMPLE)
        && root.values.is_empty()
        && root
            .children
            .iter()
            .all(|(key, _)| members.iter().any(|shape| shape.key == *key));
    ours.then_some((root, focus))
}

/// The root node drawn from `root`, each member through its shape.
fn describe(v: &Visit, root: &PostedNode) -> Result<Node, ShapeError> {
    let mut node = Node::new(kind(EXAMPLE), v.tr(Msg::TplKindExample));
    for shape in members(v) {
        node = node.child(shape.child(&v.locale, root.child(&shape.key), &place(&shape))?);
    }
    Ok(node)
}

/// The record `root` read back as JSON, one member per key, with a
/// finding for each number that does not read.
fn read_back(v: &Visit, root: &PostedNode) -> Result<(Value, Vec<TreeFinding>), ShapeError> {
    let mut object = Map::new();
    let mut findings = Vec::new();
    for shape in members(v) {
        match shape.read(root.child(&shape.key), &place(&shape)) {
            Ok(Some(value)) => {
                object.insert(shape.key.clone(), value);
            }
            Ok(None) => {}
            Err(ReadError::Shape(error)) => return Err(error),
            Err(ReadError::Unread(places)) => {
                findings.extend(places.into_iter().map(|unread| TreeFinding {
                    pointer: unread.pointer.to_string(),
                    gravity: Gravity::Error,
                    code: String::from(UNREAD),
                    message: v.tr(Msg::TplN1),
                }));
            }
        }
    }
    Ok((Value::Object(object), findings))
}

/// The page's own check of every rate in `value` at `at`: a rate element
/// holds a magnitude, and one over [`RATE_LIMIT`] is unusual.
fn check(v: &Visit, value: &Value, at: &Pointer, out: &mut Vec<TreeFinding>) {
    let finding = |pointer: Pointer, gravity, code: &str, message| TreeFinding {
        pointer: pointer.to_string(),
        gravity,
        code: code.to_owned(),
        message,
    };
    match value {
        Value::Object(object) => {
            if object.get("archetype_node_id") == Some(&Value::from(RATE)) {
                let magnitude = at.child("value").child("magnitude");
                match object
                    .get("value")
                    .and_then(|quantity| quantity.get("magnitude"))
                {
                    None => out.push(finding(
                        magnitude,
                        Gravity::Error,
                        NO_RATE,
                        v.tr(Msg::TplR1),
                    )),
                    Some(rate) if rate.as_f64().is_some_and(|rate| rate > RATE_LIMIT) => {
                        out.push(finding(
                            magnitude,
                            Gravity::Warning,
                            HIGH_RATE,
                            v.tr(Msg::TplR2),
                        ));
                    }
                    Some(_) => {}
                }
            }
            for (key, member) in object {
                check(v, member, &at.child(key.clone()), out);
            }
        }
        Value::Array(items) => {
            for (index, item) in items.iter().enumerate() {
                check(v, item, &at.index(index), out);
            }
        }
        _ => {}
    }
}

/// The forms page's card that leads to the template form.
#[must_use]
pub fn lead(v: &Visit) -> Html {
    card(
        v.tr(Msg::TplTitle),
        Html::raw(format!("<p>{}</p>", Html::text(v.tr(Msg::TplCardBody))))
            .then(card_action(path(v), v.tr(Msg::TplOpen))),
    )
}

/// What the page draws for a record: its root, the JSON it reads back as
/// (none while a number does not read), and its findings.
type Drawn = (Node, Option<Value>, Vec<TreeFinding>);

/// The record `root` drawn, read back and checked.
fn drawn(v: &Visit, root: &PostedNode) -> Result<Drawn, ShapeError> {
    let node = describe(v, root)?;
    let (value, mut findings) = read_back(v, root)?;
    let value = if findings.is_empty() {
        // NOTE: no specification governs this: our own design; a prototype is
        // partly filled by design, so only the test record is checked.
        if let Some(record) = value.get("compositions") {
            check(
                v,
                record,
                &Pointer::root().child("compositions"),
                &mut findings,
            );
        }
        Some(value)
    } else {
        None
    };
    Ok((node, value, findings))
}

/// The first draft drawn, read back and checked.
#[expect(
    clippy::expect_used,
    reason = "the first draft is the data's own record, which its shapes describe, by inspection"
)]
fn first_drawn(v: &Visit) -> Drawn {
    let first = first_draft(v).expect("the first draft should fit its shapes");
    drawn(v, &first).expect("the first draft should draw")
}

/// The template form page, drawn again with the record the form body
/// `body` carries, changed by its button, when the page was posted to.
#[must_use]
pub fn page(v: &Visit, body: Option<&str>) -> Page {
    let posted = body
        .and_then(|body| read(v, body))
        .and_then(|(root, focus)| drawn(v, &root).ok().map(|drawn| (drawn, focus)));
    let refused = body.is_some() && posted.is_none();
    let ((root, value, findings), focus) = posted.unwrap_or_else(|| (first_drawn(v), None));
    let form = tree_form(
        &v.locale,
        &TreeForm {
            id: String::from("template-form"),
            action: path(v),
            label: v.tr(Msg::TplFormLabel),
            heading_level: 3,
            hidden: Vec::new(),
            root,
            findings,
            focus,
            actions: check_button(v.tr(Msg::TplCheck)),
        },
    );
    let json = value.and_then(|value| serde_json::to_string_pretty(&value).ok());
    let read_back = match json {
        Some(text) => code_viewer(
            &v.locale,
            None,
            &Code {
                label: v.tr(Msg::TplReadBackLabel),
                language: Language::Json,
                text,
                ids: None,
                current: None,
                diagnostics: Vec::new(),
            },
        ),
        None => Html::raw(format!("<p>{}</p>", Html::text(v.tr(Msg::TplUnread)))),
    };
    let header = page_header(
        &v.locale,
        v.tr(Msg::TplTitle),
        Some(v.tr(Msg::TplSubtitle)),
        ActionGroup::default(),
    );
    let warning = if refused {
        notice_text(Tone::Bad, Announce::Alert, v.tr(Msg::TplRefused))
    } else {
        Html::empty()
    };
    let page = Page::shell(
        v.tr(Msg::TplTitle),
        Html::join([
            header,
            warning,
            card(v.tr(Msg::TplFormLabel), form),
            card(v.tr(Msg::TplReadBack), read_back),
        ]),
    );
    if refused {
        page.with_status(http::StatusCode::BAD_REQUEST)
    } else {
        page
    }
}

#[cfg(test)]
mod tests {
    use super::{first_draft, read_back};
    use crate::visit::Visit;

    #[test]
    fn the_first_draft_reads_back_as_the_data_s_own_record() {
        let v = Visit::new("/ferrotask/forms/template", "", "");
        let root = first_draft(&v).expect("the first draft fits");
        let (value, findings) = read_back(&v, &root).expect("it reads back");
        assert_eq!(0, findings.len(), "{findings:?}");
        assert_eq!(
            crate::template_data::first_prototype(&v),
            value["prototype"]
        );
        assert_eq!(
            crate::template_data::first_compositions(&v),
            value["compositions"]
        );
    }
}
