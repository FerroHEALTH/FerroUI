// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! A stored JSON value turned into the form's own state, refusing what
//! its shape does not describe.

use serde_json::{Map, Value};

use crate::view::tree_form::pointer::Pointer;
use crate::view::tree_form::posted::{PostedChild, PostedNode};
use crate::view::tree_form::shape::{
    ChildShape, FieldShape, Leaf, Member, Occurrence, Shape, ShapeError,
};

impl ChildShape {
    /// The value `value` of this member at `at`, as the form's state
    /// holds it: a list for a list member, absent or empty included, and
    /// one node or none for a member of one.
    ///
    /// An object takes the alternative whose fixed members it holds, each
    /// equal. A field's value becomes the text its control shows: a
    /// string as it is, a number in its JSON form, a boolean as `true` or
    /// `false`, and a choice as the position of the option equal to it.
    ///
    /// # Errors
    ///
    /// [`ShapeError::NotAdmitted`] for a value of a type its member does
    /// not hold or that no option of a choice equals,
    /// [`ShapeError::Undescribed`] for a member the shape neither fixes
    /// nor draws, and [`ShapeError::NoAlternative`] or
    /// [`ShapeError::Ambiguous`] for an object no alternative, or more than
    /// one, fits.
    pub fn posted(
        &self,
        value: Option<&Value>,
        at: &Pointer,
    ) -> Result<Option<PostedChild>, ShapeError> {
        match (self.occurrence, value) {
            (Occurrence::Many { .. }, None) => Ok(Some(PostedChild::List(Vec::new()))),
            (Occurrence::Many { .. }, Some(Value::Array(items))) => items
                .iter()
                .enumerate()
                .map(|(index, item)| self.node(item, &at.index(index)))
                .collect::<Result<Vec<_>, _>>()
                .map(|nodes| Some(PostedChild::List(nodes))),
            (Occurrence::One { .. }, None) => Ok(None),
            (Occurrence::One { .. }, Some(item @ Value::Object(_))) => {
                self.node(item, at).map(|node| Some(PostedChild::One(node)))
            }
            (_, Some(_)) => Err(ShapeError::NotAdmitted(at.clone())),
        }
    }

    /// The node the object `value` at `at` is, as the one alternative it
    /// fits.
    fn node(&self, value: &Value, at: &Pointer) -> Result<PostedNode, ShapeError> {
        let Value::Object(object) = value else {
            return Err(ShapeError::NotAdmitted(at.clone()));
        };
        let fits = |shape: &Shape| {
            shape
                .fixed
                .iter()
                .all(|(key, fixed)| object.get(key) == Some(fixed))
        };
        self.alternative(fits, at)?.posted(object, at)
    }
}

impl Shape {
    /// The node of this shape holding `object` at `at`, its fields in the
    /// order drawn.
    fn posted(&self, object: &Map<String, Value>, at: &Pointer) -> Result<PostedNode, ShapeError> {
        if let Some(key) = object.keys().find(|key| {
            self.member(key).is_none() && !self.fixed.iter().any(|(fixed, _)| fixed == *key)
        }) {
            return Err(ShapeError::Undescribed(at.child(key.clone())));
        }
        let mut node = PostedNode::new(self.kind.clone());
        for member in &self.members {
            let key = member.key();
            let value = object.get(key);
            let place = at.child(key);
            match member {
                Member::Field(field) => {
                    if let Some(value) = value {
                        node.values
                            .push((key.to_owned(), field.text(value, &place)?));
                    }
                }
                Member::Child(child) => {
                    if let Some(posted) = child.posted(value, &place)? {
                        node.children.push((key.to_owned(), posted));
                    }
                }
            }
        }
        Ok(node)
    }
}

impl FieldShape {
    /// The text the control of this field shows for `value` at `at`.
    fn text(&self, value: &Value, at: &Pointer) -> Result<String, ShapeError> {
        let refused = || ShapeError::NotAdmitted(at.clone());
        match (&self.leaf, value) {
            (Leaf::Text | Leaf::Identifier | Leaf::Prose | Leaf::Code, Value::String(text)) => {
                Ok(text.clone())
            }
            (Leaf::Number, Value::Number(number)) => Ok(number.to_string()),
            (Leaf::Integer, Value::Number(number)) if number.is_i64() || number.is_u64() => {
                Ok(number.to_string())
            }
            (Leaf::Boolean, Value::Bool(on)) => Ok(on.to_string()),
            (Leaf::Choice(options), _) => options
                .iter()
                .position(|(option, _)| option == value)
                .map(|position| position.to_string())
                .ok_or_else(refused),
            _ => Err(refused()),
        }
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use crate::view::tree_form::Kind;
    use crate::view::tree_form::pointer::Pointer;
    use crate::view::tree_form::posted::PostedChild;
    use crate::view::tree_form::shape::{ChildShape, FieldShape, Leaf, Shape, ShapeError};

    fn at(text: &str) -> Pointer {
        Pointer::parse(text).expect("a pointer")
    }

    /// Two element alternatives of one type, told apart by their node id.
    fn items() -> ChildShape {
        let element = |kind: &str, id: &str, leaf: Leaf| {
            Shape::new(Kind::new(kind).expect("a kind"), kind)
                .fixed("_type", json!("ELEMENT"))
                .fixed("archetype_node_id", json!(id))
                .field(FieldShape::new("value", "Value", leaf))
        };
        ChildShape::many(
            "items",
            "Items",
            "No items.",
            vec![
                element("rate", "at0004", Leaf::Number),
                element(
                    "rhythm",
                    "at0005",
                    Leaf::Choice(vec![(json!({"code": "a"}), String::from("A"))]),
                ),
            ],
            (0, None),
        )
    }

    #[test]
    fn each_object_takes_the_alternative_its_fixed_members_name() {
        let value = json!([
            {"_type": "ELEMENT", "archetype_node_id": "at0005", "value": {"code": "a"}},
            {"_type": "ELEMENT", "archetype_node_id": "at0004", "value": 7.5},
        ]);
        let Some(PostedChild::List(nodes)) =
            items().posted(Some(&value), &at("/items")).expect("posted")
        else {
            panic!("a list member posts a list");
        };
        assert_eq!("rhythm", nodes[0].kind.as_str());
        assert_eq!(Some("0"), nodes[0].value("value"));
        assert_eq!("rate", nodes[1].kind.as_str());
        assert_eq!(Some("7.5"), nodes[1].value("value"));
    }

    #[test]
    fn an_absent_list_posts_an_empty_list() {
        assert_eq!(
            Ok(Some(PostedChild::List(Vec::new()))),
            items().posted(None, &at("/items"))
        );
    }

    #[test]
    fn an_object_no_alternative_fits_is_refused_at_its_place() {
        let value = json!([{"_type": "ELEMENT", "archetype_node_id": "at0009"}]);
        assert_eq!(
            Err(ShapeError::NoAlternative(at("/items/0"))),
            items().posted(Some(&value), &at("/items"))
        );
    }

    #[test]
    fn an_object_two_alternatives_fit_is_refused() {
        let twin = Shape::new(Kind::new("twin").expect("a kind"), "Twin");
        let member = ChildShape::one("x", "X", "None.", vec![twin.clone(), twin]);
        assert_eq!(
            Err(ShapeError::Ambiguous(at("/x"))),
            member.posted(Some(&json!({})), &at("/x"))
        );
    }

    #[test]
    fn a_member_the_shape_does_not_describe_is_refused() {
        let value = json!([{"_type": "ELEMENT", "archetype_node_id": "at0004", "null_flavour": 1}]);
        assert_eq!(
            Err(ShapeError::Undescribed(at("/items/0/null_flavour"))),
            items().posted(Some(&value), &at("/items"))
        );
    }

    #[test]
    fn a_value_of_the_wrong_type_or_no_option_is_refused() {
        for (value, place) in [
            (json!({"_type": "ELEMENT"}), "/items"),
            (json!(["text"]), "/items/0"),
            (
                json!([{"_type": "ELEMENT", "archetype_node_id": "at0004", "value": "7"}]),
                "/items/0/value",
            ),
            (
                json!([{"_type": "ELEMENT", "archetype_node_id": "at0005", "value": {"code": "b"}}]),
                "/items/0/value",
            ),
        ] {
            assert_eq!(
                Err(ShapeError::NotAdmitted(at(place))),
                items().posted(Some(&value), &at("/items")),
                "{value}"
            );
        }
    }

    #[test]
    fn an_integer_field_refuses_a_fraction() {
        let shape = Shape::new(Kind::new("n").expect("a kind"), "N").field(FieldShape::new(
            "count",
            "Count",
            Leaf::Integer,
        ));
        let member = ChildShape::one("x", "X", "None.", vec![shape]);
        assert!(member.posted(Some(&json!({"count": 3})), &at("/x")).is_ok());
        assert_eq!(
            Err(ShapeError::NotAdmitted(at("/x/count"))),
            member.posted(Some(&json!({"count": 3.5})), &at("/x"))
        );
    }
}
