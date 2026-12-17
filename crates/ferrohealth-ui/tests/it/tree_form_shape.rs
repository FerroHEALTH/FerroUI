// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! A shaped member of the tree form: an invented observation entry and a
//! composition holding it, described as a console derives them from an
//! operational template, drawn with every field at its JSON Pointer
//! (RFC 6901) in the object's JSON, read back from the form's own post as
//! that JSON, each finding inside the object on its field or node, and
//! everything the description hands it escaped.

use ferrohealth_ui::html::Html;
use ferrohealth_ui::view::code::Gravity;
use ferrohealth_ui::view::tree_form::pointer::Pointer;
use ferrohealth_ui::view::tree_form::posted::Submitted;
use ferrohealth_ui::view::tree_form::shape::{
    ChildShape, Expected, FieldShape, Leaf, ReadError, Shape, ShapeError, Unread,
};
use ferrohealth_ui::view::tree_form::{
    Action, Kind, LIST, NODE, Node, TreeFinding, TreeForm, tree_form,
};
use serde_json::{Value, json};

use crate::markup::{form_body, has, inside, named};
use crate::render::en;

fn kind(token: &str) -> Kind {
    Kind::new(token).expect("a test kind")
}

fn at(text: &str) -> Pointer {
    Pointer::parse(text).expect("a test pointer")
}

/// An invented local coded term.
fn coded(code: &str, words: &str) -> Value {
    json!({
        "_type": "DV_CODED_TEXT",
        "value": words,
        "defining_code": {
            "_type": "CODE_PHRASE",
            "terminology_id": {"_type": "TERMINOLOGY_ID", "value": "local"},
            "code_string": code,
        },
    })
}

/// An element of node `id` named `name`.
fn element(id: &str, name: &str) -> Shape {
    Shape::new(kind(&format!("ELEMENT[{id}]")), "Element")
        .title(name)
        .fixed("_type", json!("ELEMENT"))
        .fixed("archetype_node_id", json!(id))
        .fixed("name", json!({"_type": "DV_TEXT", "value": name}))
}

/// The invented observation's shape: a rate, a rhythm and a note.
fn observation(note_label: &str, rhythm_words: &str) -> Shape {
    let quantity = Shape::new(kind("DV_QUANTITY"), "Quantity")
        .fixed("_type", json!("DV_QUANTITY"))
        .field(FieldShape::new("magnitude", "Magnitude", Leaf::Number).required())
        .field(
            FieldShape::new(
                "units",
                "Units",
                Leaf::Choice(vec![(json!("/min"), String::from("per minute"))]),
            )
            .required(),
        );
    let text = Shape::new(kind("DV_TEXT"), "Text")
        .fixed("_type", json!("DV_TEXT"))
        .field(FieldShape::new("value", note_label, Leaf::Prose).help("Free text."));
    let rate = element("at0004", "Rate")
        .child(ChildShape::one("value", "Value", "No value.", vec![quantity]).required());
    let rhythm = element("at0005", "Rhythm").field(FieldShape::new(
        "value",
        "Rhythm",
        Leaf::Choice(vec![
            (coded("at0006", "Regular"), rhythm_words.to_owned()),
            (coded("at0007", "Irregular"), String::from("Irregular")),
        ]),
    ));
    let note = element("at0008", "Note")
        .child(ChildShape::one("value", "Value", "No value.", vec![text]).required());
    let tree = Shape::new(kind("ITEM_TREE"), "Tree")
        .fixed("_type", json!("ITEM_TREE"))
        .fixed("archetype_node_id", json!("at0001"))
        .child(ChildShape::many(
            "items",
            "Items",
            "No items yet.",
            vec![rate, rhythm, note],
            (0, None),
        ));
    Shape::new(kind("OBSERVATION"), "Observation")
        .title("Pulse")
        .fixed("_type", json!("OBSERVATION"))
        .fixed(
            "archetype_node_id",
            json!("openEHR-EHR-OBSERVATION.synthetic_pulse.v0"),
        )
        .child(ChildShape::one("data", "Data", "No data.", vec![tree]).required())
}

/// The member of an action's prototype entries.
fn prototype() -> ChildShape {
    ChildShape::many(
        "prototype",
        "Prototype",
        "No entries yet.",
        vec![observation("Note", "Regular")],
        (0, None),
    )
}

/// The member of a test case's compositions, each holding the entry.
fn compositions() -> ChildShape {
    let composition = Shape::new(kind("COMPOSITION"), "Composition")
        .title("Ward round")
        .fixed("_type", json!("COMPOSITION"))
        .fixed(
            "archetype_node_id",
            json!("openEHR-EHR-COMPOSITION.synthetic_round.v0"),
        )
        .fixed("category", coded("433", "event"))
        .child(ChildShape::many(
            "content",
            "Content",
            "No entries yet.",
            vec![observation("Note", "Regular")],
            (0, None),
        ));
    ChildShape::many(
        "compositions",
        "Compositions",
        "No compositions yet.",
        vec![composition],
        (0, None),
    )
}

/// The invented entry as the console stores it.
fn entry(note: &str) -> Value {
    json!({
        "_type": "OBSERVATION",
        "archetype_node_id": "openEHR-EHR-OBSERVATION.synthetic_pulse.v0",
        "data": {
            "_type": "ITEM_TREE",
            "archetype_node_id": "at0001",
            "items": [
                {
                    "_type": "ELEMENT",
                    "archetype_node_id": "at0004",
                    "name": {"_type": "DV_TEXT", "value": "Rate"},
                    "value": {"_type": "DV_QUANTITY", "magnitude": 72, "units": "/min"},
                },
                {
                    "_type": "ELEMENT",
                    "archetype_node_id": "at0005",
                    "name": {"_type": "DV_TEXT", "value": "Rhythm"},
                    "value": coded("at0006", "Regular"),
                },
                {
                    "_type": "ELEMENT",
                    "archetype_node_id": "at0008",
                    "name": {"_type": "DV_TEXT", "value": "Note"},
                    "value": {"_type": "DV_TEXT", "value": note},
                },
            ],
        },
    })
}

/// The form of an action whose member `shape` at `key` holds `stored`,
/// with `findings`.
fn form_of(shape: &ChildShape, stored: &Value, findings: Vec<TreeFinding>) -> TreeForm {
    let key = at(&format!("/{}", shape.key));
    let posted = shape
        .posted(Some(stored), &key)
        .expect("the stored value fits");
    let child = shape
        .child(&en(), posted.as_ref(), &key)
        .expect("the posted state draws");
    TreeForm {
        id: String::from("action"),
        action: String::from("/actions/draft"),
        label: String::from("Action"),
        heading_level: 2,
        hidden: Vec::new(),
        root: Node::new(kind("ACTION"), "Action").child(child),
        findings,
        focus: None,
        actions: Html::empty(),
    }
}

fn drawn(shape: &ChildShape, stored: &Value, findings: Vec<TreeFinding>) -> String {
    tree_form(&en(), &form_of(shape, stored, findings))
        .as_str()
        .to_owned()
}

/// What `shape` reads back from a post of `body`.
fn read_back(shape: &ChildShape, body: &str) -> Result<Option<Value>, ReadError> {
    let posted = Submitted::read(body).expect("the form's own post reads");
    shape.read(
        posted.root.child(&shape.key),
        &at(&format!("/{}", shape.key)),
    )
}

#[test]
fn every_field_of_the_object_posts_under_its_pointer_in_the_json() {
    let html = drawn(&prototype(), &json!([entry("Steady.")]), Vec::new());
    let magnitude = named(&html, "input", "/prototype/0/data/items/0/value/magnitude");
    assert_eq!(Some("72"), magnitude.get("value").map(String::as_str));
    named(&html, "select", "/prototype/0/data/items/0/value/units");
    named(&html, "select", "/prototype/0/data/items/1/value");
    named(&html, "textarea", "/prototype/0/data/items/2/value/value");
    for (marker, value) in [
        (NODE, "OBSERVATION /prototype/0"),
        (NODE, "ITEM_TREE /prototype/0/data"),
        (NODE, "ELEMENT[at0005] /prototype/0/data/items/1"),
        (NODE, "DV_QUANTITY /prototype/0/data/items/0/value"),
        (LIST, "/prototype"),
        (LIST, "/prototype/0/data/items"),
    ] {
        assert!(
            has(&html, "input", &[("name", marker), ("value", value)]),
            "{marker} {value}"
        );
    }
}

#[test]
fn no_fixed_member_is_drawn_as_a_control() {
    let html = drawn(&prototype(), &json!([entry("Steady.")]), Vec::new());
    for fixed in [
        "/prototype/0/_type",
        "/prototype/0/archetype_node_id",
        "/prototype/0/data/items/0/name",
    ] {
        assert!(!html.contains(&format!("name=\"{fixed}")), "{fixed}");
    }
}

#[test]
fn a_post_of_what_an_entry_draws_reads_back_as_the_stored_json() {
    let stored = json!([entry("Steady & calm.")]);
    let html = drawn(&prototype(), &stored, Vec::new());
    assert_eq!(Ok(Some(stored)), read_back(&prototype(), &form_body(&html)));
}

#[test]
fn a_post_of_what_a_composition_draws_reads_back_as_the_stored_json() {
    let stored = json!([{
        "_type": "COMPOSITION",
        "archetype_node_id": "openEHR-EHR-COMPOSITION.synthetic_round.v0",
        "category": coded("433", "event"),
        "content": [entry("First."), entry("Second.")],
    }]);
    let html = drawn(&compositions(), &stored, Vec::new());
    named(
        &html,
        "input",
        "/compositions/0/content/1/data/items/0/value/magnitude",
    );
    assert_eq!(
        Ok(Some(stored)),
        read_back(&compositions(), &form_body(&html))
    );
}

#[test]
fn a_node_added_to_the_object_reads_back_with_its_fixed_members() {
    let mut form = form_of(&prototype(), &json!([entry("Steady.")]), Vec::new());
    let mut posted = Submitted::read(&form_body(tree_form(&en(), &form).as_str()))
        .expect("the form's own post reads")
        .root;
    posted
        .apply(&Action::Add {
            at: at("/prototype/0/data/items"),
            kind: kind("ELEMENT[at0004]"),
        })
        .expect("the items take a rate");
    let key = at("/prototype");
    form.root = Node::new(kind("ACTION"), "Action").child(
        prototype()
            .child(&en(), posted.child("prototype"), &key)
            .expect("the added node draws"),
    );
    let html = tree_form(&en(), &form).as_str().to_owned();
    let magnitude = named(&html, "input", "/prototype/0/data/items/3/value/magnitude");
    assert_eq!(
        Some(""),
        magnitude.get("value").map(String::as_str),
        "a required member of one alternative draws its node empty"
    );
    let value = read_back(&prototype(), &form_body(&html))
        .expect("the post reads")
        .expect("a value");
    assert_eq!(
        json!({
            "_type": "ELEMENT",
            "archetype_node_id": "at0004",
            "name": {"_type": "DV_TEXT", "value": "Rate"},
            "value": {"_type": "DV_QUANTITY"},
        }),
        value[0]["data"]["items"][3]
    );
}

#[test]
fn a_number_the_reader_typed_that_does_not_read_is_returned_with_its_place() {
    let html = drawn(&prototype(), &json!([entry("Steady.")]), Vec::new());
    let body = form_body(&html).replace(
        "%2Fprototype%2F0%2Fdata%2Fitems%2F0%2Fvalue%2Fmagnitude=72",
        "%2Fprototype%2F0%2Fdata%2Fitems%2F0%2Fvalue%2Fmagnitude=72+bpm",
    );
    assert_eq!(
        Err(ReadError::Unread(vec![Unread {
            pointer: at("/prototype/0/data/items/0/value/magnitude"),
            expected: Expected::Number,
        }])),
        read_back(&prototype(), &body)
    );
}

#[test]
fn a_posted_kind_the_member_does_not_admit_is_refused() {
    let html = drawn(&prototype(), &json!([entry("Steady.")]), Vec::new());
    let body = form_body(&html).replace("ELEMENT%5Bat0005%5D", "ELEMENT%5Bat0099%5D");
    assert_eq!(
        Err(ReadError::Shape(ShapeError::NoAlternative(at(
            "/prototype/0/data/items/1"
        )))),
        read_back(&prototype(), &body)
    );
}

#[test]
fn a_stored_member_the_template_does_not_describe_is_refused() {
    let mut stored = entry("Steady.");
    stored["data"]["items"][0]["null_flavour"] = coded("271", "no information");
    assert_eq!(
        Err(ShapeError::Undescribed(at(
            "/prototype/0/data/items/0/null_flavour"
        ))),
        prototype().posted(Some(&json!([stored])), &at("/prototype"))
    );
}

#[test]
fn a_finding_inside_a_coded_value_is_drawn_on_its_choice() {
    let finding = TreeFinding {
        pointer: String::from("/prototype/0/data/items/1/value/defining_code/code_string"),
        gravity: Gravity::Error,
        code: String::from("T4"),
        message: String::from("Message of T4."),
    };
    let html = drawn(&prototype(), &json!([entry("Steady.")]), vec![finding]);
    let select = named(&html, "select", "/prototype/0/data/items/1/value");
    let error = format!("{}-error", select["id"]);
    assert_eq!(Some("true"), select.get("aria-invalid").map(String::as_str));
    assert_eq!(Some(&error), select.get("aria-describedby"));
    assert!(inside(&html, &format!("<ul id=\"{error}\"")).contains("fui-tone-bad"));
}

#[test]
fn a_finding_on_a_fixed_member_is_drawn_on_its_node() {
    let finding = TreeFinding {
        pointer: String::from("/prototype/0/data/items/0/name/value"),
        gravity: Gravity::Warning,
        code: String::from("T5"),
        message: String::from("Message of T5."),
    };
    let html = drawn(&prototype(), &json!([entry("Steady.")]), vec![finding]);
    let id = "action-n.prototype.0.data.items.0";
    assert!(
        has(
            &html,
            "div",
            &[
                ("id", id),
                ("data-pointer", "/prototype/0/data/items/0"),
                ("aria-describedby", &format!("{id}-findings")),
            ]
        ),
        "{html}"
    );
}

#[test]
fn an_optional_choice_offers_not_set_and_a_required_one_holding_a_value_does_not() {
    let html = drawn(&prototype(), &json!([entry("Steady.")]), Vec::new());
    let rhythm = inside(&html, "name=\"/prototype/0/data/items/1/value\"");
    assert!(rhythm.contains("<option value=\"\">Not set"), "{rhythm}");
    let units = inside(&html, "name=\"/prototype/0/data/items/0/value/units\"");
    assert!(!units.contains("<option value=\"\""), "{units}");
    assert!(
        units.contains("<option value=\"0\" selected>per minute"),
        "{units}"
    );
}

#[test]
fn everything_the_shape_hands_the_form_is_escaped() {
    let shape = ChildShape::many(
        "prototype",
        "Prototype",
        "No entries yet.",
        vec![observation("<i>Note</i>", "<b>Regular</b>")],
        (0, None),
    );
    let html = drawn(
        &shape,
        &json!([entry("</textarea><script>x</script>")]),
        Vec::new(),
    );
    assert!(!html.contains("<script>"), "{html}");
    assert!(!html.contains("<i>Note"), "{html}");
    assert!(!html.contains("<b>Regular"), "{html}");
    assert!(
        html.contains("&#60;/textarea&#62;&#60;script&#62;"),
        "{html}"
    );
    assert!(html.contains("&#60;b&#62;Regular"), "{html}");
}
