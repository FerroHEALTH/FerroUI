// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The synthetic template and record the template form page
//! (`pages::forms::template`) draws, as data.
//!
//! An invented pulse observation, an entry of it and a composition holding
//! two, shaped as an openEHR RM object's canonical JSON. Every archetype
//! id, node id and code is invented.

use ferrohealth_ui::view::tree_form::Kind;
use ferrohealth_ui::view::tree_form::shape::{ChildShape, FieldShape, Leaf, Shape};
use serde_json::{Value, json};

use crate::locale::Msg;
use crate::visit::Visit;

/// The node id of the observation's rate element.
pub(crate) const RATE: &str = "at0004";

/// The code of the finding on a number that does not read.
pub(crate) const UNREAD: &str = "N1";

/// The code of the finding on a rate with no magnitude.
pub(crate) const NO_RATE: &str = "R1";

/// The code of the finding on a rate over the page's limit.
pub(crate) const HIGH_RATE: &str = "R2";

/// The kind of the page's root node.
pub(crate) const EXAMPLE: &str = "example";

/// The kind `token`, one of the data's own.
#[expect(
    clippy::expect_used,
    reason = "each of the data's kinds is a token with no white space, by inspection"
)]
pub(crate) fn kind(token: &str) -> Kind {
    Kind::new(token).expect("the data's own kind should be a token")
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

/// The text value `words`.
fn text(words: &str) -> Value {
    json!({"_type": "DV_TEXT", "value": words})
}

/// The shape of the element of node `id`, named `name`.
fn element(v: &Visit, id: &str, name: Msg) -> Shape {
    Shape::new(kind(&format!("ELEMENT[{id}]")), v.tr(Msg::TplKindElement))
        .title(v.tr(name))
        .fixed("_type", json!("ELEMENT"))
        .fixed("archetype_node_id", json!(id))
        .fixed("name", text(&v.tr(name)))
}

/// The rhythm's coded terms, each its value and words.
fn rhythms(v: &Visit) -> Vec<(Value, String)> {
    vec![
        (
            coded("at0006", &v.tr(Msg::TplRegular)),
            v.tr(Msg::TplRegular),
        ),
        (
            coded("at0007", &v.tr(Msg::TplIrregular)),
            v.tr(Msg::TplIrregular),
        ),
    ]
}

/// The shape of the invented pulse observation.
fn observation(v: &Visit) -> Shape {
    let value = |shape: Shape| {
        ChildShape::one(
            "value",
            v.tr(Msg::TplValue),
            v.tr(Msg::TplValueEmpty),
            vec![shape],
        )
        .required()
    };
    let quantity = Shape::new(kind("DV_QUANTITY"), v.tr(Msg::TplKindQuantity))
        .fixed("_type", json!("DV_QUANTITY"))
        .field(FieldShape::new("magnitude", v.tr(Msg::TplMagnitude), Leaf::Number).required())
        .field(
            FieldShape::new(
                "units",
                v.tr(Msg::TplUnits),
                Leaf::Choice(vec![(json!("/min"), v.tr(Msg::TplPerMinute))]),
            )
            .required(),
        );
    let note = Shape::new(kind("DV_TEXT"), v.tr(Msg::TplKindText))
        .fixed("_type", json!("DV_TEXT"))
        .field(
            FieldShape::new("value", v.tr(Msg::TplNote), Leaf::Prose).help(v.tr(Msg::TplNoteHelp)),
        );
    let items = vec![
        element(v, RATE, Msg::TplRate).child(value(quantity)),
        element(v, "at0005", Msg::TplRhythm).field(FieldShape::new(
            "value",
            v.tr(Msg::TplRhythm),
            Leaf::Choice(rhythms(v)),
        )),
        element(v, "at0008", Msg::TplNote).child(value(note)),
    ];
    let tree = Shape::new(kind("ITEM_TREE"), v.tr(Msg::TplKindTree))
        .fixed("_type", json!("ITEM_TREE"))
        .fixed("archetype_node_id", json!("at0001"))
        .child(ChildShape::many(
            "items",
            v.tr(Msg::TplItems),
            v.tr(Msg::TplItemsEmpty),
            items,
            (0, None),
        ));
    Shape::new(kind("OBSERVATION"), v.tr(Msg::TplKindObservation))
        .title(v.tr(Msg::TplPulse))
        .fixed("_type", json!("OBSERVATION"))
        .fixed(
            "archetype_node_id",
            json!("openEHR-EHR-OBSERVATION.gallery_pulse.v0"),
        )
        .fixed("name", text(&v.tr(Msg::TplPulse)))
        .child(
            ChildShape::one(
                "data",
                v.tr(Msg::TplData),
                v.tr(Msg::TplDataEmpty),
                vec![tree],
            )
            .required(),
        )
}

/// The member of the example's prototype entries.
pub(crate) fn prototype(v: &Visit) -> ChildShape {
    ChildShape::many(
        "prototype",
        v.tr(Msg::TplPrototype),
        v.tr(Msg::TplEntriesEmpty),
        vec![observation(v)],
        (0, None),
    )
}

/// The member of the example's test compositions, each holding entries.
pub(crate) fn compositions(v: &Visit) -> ChildShape {
    let composition = Shape::new(kind("COMPOSITION"), v.tr(Msg::TplKindComposition))
        .title(v.tr(Msg::TplWardRound))
        .fixed("_type", json!("COMPOSITION"))
        .fixed(
            "archetype_node_id",
            json!("openEHR-EHR-COMPOSITION.gallery_round.v0"),
        )
        .fixed("name", text(&v.tr(Msg::TplWardRound)))
        .fixed("category", coded("433", &v.tr(Msg::TplEvent)))
        .child(ChildShape::many(
            "content",
            v.tr(Msg::TplContent),
            v.tr(Msg::TplEntriesEmpty),
            vec![observation(v)],
            (0, None),
        ));
    ChildShape::many(
        "compositions",
        v.tr(Msg::TplCompositions),
        v.tr(Msg::TplCompositionsEmpty),
        vec![composition],
        (1, None),
    )
}

/// An entry of the observation: a rate of `rate` (none for a rate with
/// no magnitude), the rhythm term at `rhythm` and the note `note`.
fn entry(v: &Visit, rate: Option<u32>, rhythm: usize, note: Msg) -> Value {
    let mut quantity = json!({"_type": "DV_QUANTITY", "units": "/min"});
    if let (Some(rate), Value::Object(object)) = (rate, &mut quantity) {
        object.insert(String::from("magnitude"), json!(rate));
    }
    let rhythm = rhythms(v)
        .into_iter()
        .nth(rhythm)
        .map_or(Value::Null, |(value, _)| value);
    json!({
        "_type": "OBSERVATION",
        "archetype_node_id": "openEHR-EHR-OBSERVATION.gallery_pulse.v0",
        "name": text(&v.tr(Msg::TplPulse)),
        "data": {
            "_type": "ITEM_TREE",
            "archetype_node_id": "at0001",
            "items": [
                {
                    "_type": "ELEMENT",
                    "archetype_node_id": RATE,
                    "name": text(&v.tr(Msg::TplRate)),
                    "value": quantity,
                },
                {
                    "_type": "ELEMENT",
                    "archetype_node_id": "at0005",
                    "name": text(&v.tr(Msg::TplRhythm)),
                    "value": rhythm,
                },
                {
                    "_type": "ELEMENT",
                    "archetype_node_id": "at0008",
                    "name": text(&v.tr(Msg::TplNote)),
                    "value": text(&v.tr(note)),
                },
            ],
        },
    })
}

/// The prototype the page opens with: one entry, its rate not yet
/// filled, as an action's prototype starts.
pub(crate) fn first_prototype(v: &Visit) -> Value {
    json!([entry(v, None, 0, Msg::TplDocSteady)])
}

/// The test compositions the page opens with: one ward round of two
/// entries, a rate over the page's limit and a rate with no magnitude, so
/// a warning and an error land on fields inside the objects.
pub(crate) fn first_compositions(v: &Visit) -> Value {
    json!([{
        "_type": "COMPOSITION",
        "archetype_node_id": "openEHR-EHR-COMPOSITION.gallery_round.v0",
        "name": text(&v.tr(Msg::TplWardRound)),
        "category": coded("433", &v.tr(Msg::TplEvent)),
        "content": [
            entry(v, Some(190), 1, Msg::TplDocFaster),
            entry(v, None, 0, Msg::TplDocSteady),
        ],
    }])
}
