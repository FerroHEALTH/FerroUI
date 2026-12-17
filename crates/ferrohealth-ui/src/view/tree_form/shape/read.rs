// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! A post of a shaped member read back into its JSON value.

use serde_json::{Map, Number, Value};

use crate::view::tree_form::pointer::Pointer;
use crate::view::tree_form::posted::{PostedChild, PostedNode};
use crate::view::tree_form::shape::draw::choice;
use crate::view::tree_form::shape::{
    ChildShape, Expected, FieldShape, Leaf, Member, Occurrence, ReadError, Shape, ShapeError,
    Unread,
};

/// What reading a post gathers: the places whose text does not read.
type Gathered = Vec<Unread>;

impl ChildShape {
    /// The JSON value of this member at `at` that `posted` carries: an
    /// array for a list member, an object for a member of one, and `None`
    /// for an empty list or no node.
    ///
    /// Each object holds its shape's fixed members and every field that
    /// posted text: a string as it is, a number or an integer read as JSON
    /// (RFC 8259 § 6), a boolean, and a choice's option value. A field
    /// posted empty, and a choice set to none, is left out, as is a child
    /// member with no node; the console's check judges what the template
    /// requires.
    ///
    /// # Errors
    ///
    /// [`ReadError::Shape`] for a post the form never makes (the errors of
    /// [`ChildShape::child`], and a boolean other than `true` or `false`),
    /// and otherwise [`ReadError::Unread`] with every number or integer
    /// field whose text does not read.
    pub fn read(
        &self,
        posted: Option<&PostedChild>,
        at: &Pointer,
    ) -> Result<Option<Value>, ReadError> {
        let mut unread = Gathered::new();
        let value = self.gather(posted, at, &mut unread)?;
        if unread.is_empty() {
            Ok(value)
        } else {
            Err(ReadError::Unread(unread))
        }
    }

    /// The value of this member, gathering each field that does not read
    /// into `unread`.
    fn gather(
        &self,
        posted: Option<&PostedChild>,
        at: &Pointer,
        unread: &mut Gathered,
    ) -> Result<Option<Value>, ShapeError> {
        match (self.occurrence, posted) {
            (_, None) => Ok(None),
            (Occurrence::Many { .. }, Some(PostedChild::List(items))) => {
                let values = items
                    .iter()
                    .enumerate()
                    .map(|(index, item)| {
                        let place = at.index(index);
                        self.alternative(|shape| shape.kind == item.kind, &place)?
                            .object(item, &place, unread)
                    })
                    .collect::<Result<Vec<_>, _>>()?;
                Ok((!values.is_empty()).then_some(Value::Array(values)))
            }
            (Occurrence::One { .. }, Some(PostedChild::One(node))) => self
                .alternative(|shape| shape.kind == node.kind, at)?
                .object(node, at, unread)
                .map(Some),
            _ => Err(ShapeError::NotAdmitted(at.clone())),
        }
    }
}

impl Shape {
    /// The object of this shape that `posted` at `at` carries.
    fn object(
        &self,
        posted: &PostedNode,
        at: &Pointer,
        unread: &mut Gathered,
    ) -> Result<Value, ShapeError> {
        self.described(posted, at)?;
        let mut object = Map::new();
        for member in &self.members {
            let key = member.key();
            let place = at.child(key);
            let value = match member {
                Member::Field(field) => match posted.value(key) {
                    Some(text) => field.value(text, &place, unread)?,
                    None => None,
                },
                Member::Child(child) => child.gather(posted.child(key), &place, unread)?,
            };
            if let Some(value) = value {
                object.insert(key.to_owned(), value);
            }
        }
        for (key, value) in &self.fixed {
            object.insert(key.clone(), value.clone());
        }
        Ok(Value::Object(object))
    }
}

impl FieldShape {
    /// The value the posted text `text` of this field at `at` reads as;
    /// `None` for no value.
    fn value(
        &self,
        text: &str,
        at: &Pointer,
        unread: &mut Gathered,
    ) -> Result<Option<Value>, ShapeError> {
        let refused = || ShapeError::NotAdmitted(at.clone());
        let mut number = |expected: Expected, read: Option<Number>| {
            if read.is_none() {
                unread.push(Unread {
                    pointer: at.clone(),
                    expected,
                });
            }
            read.map(Value::Number)
        };
        Ok(match &self.leaf {
            Leaf::Boolean => match text {
                "true" => Some(Value::Bool(true)),
                "false" => Some(Value::Bool(false)),
                _ => return Err(refused()),
            },
            _ if text.is_empty() => None,
            Leaf::Text | Leaf::Identifier | Leaf::Prose | Leaf::Code => {
                Some(Value::String(text.to_owned()))
            }
            Leaf::Number => number(Expected::Number, json_number(text, true)),
            Leaf::Integer => number(Expected::Integer, json_number(text, false)),
            Leaf::Choice(options) => {
                let position = choice(options.len(), text).ok_or_else(refused)?;
                options.get(position).map(|(value, _)| value.clone())
            }
        })
    }
}

/// The JSON number `text` is (RFC 8259 § 6), with a fraction and an
/// exponent only when `real`; `None` for any other text, white space
/// included, and for a number out of range.
fn json_number(text: &str, real: bool) -> Option<Number> {
    let bytes = text.as_bytes();
    let mut at = usize::from(bytes.first() == Some(&b'-'));
    let digits = |from: usize| {
        bytes
            .iter()
            .skip(from)
            .take_while(|byte| byte.is_ascii_digit())
            .count()
    };
    let int = digits(at);
    if int == 0 || (int > 1 && bytes.get(at) == Some(&b'0')) {
        return None;
    }
    at += int;
    if real && bytes.get(at) == Some(&b'.') {
        let fraction = digits(at + 1);
        if fraction == 0 {
            return None;
        }
        at += 1 + fraction;
    }
    if real && matches!(bytes.get(at), Some(b'e' | b'E')) {
        at += 1;
        if matches!(bytes.get(at), Some(b'+' | b'-')) {
            at += 1;
        }
        let exponent = digits(at);
        if exponent == 0 {
            return None;
        }
        at += exponent;
    }
    if at != bytes.len() {
        return None;
    }
    serde_json::from_str(text).ok()
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::json_number;
    use crate::view::tree_form::Kind;
    use crate::view::tree_form::pointer::Pointer;
    use crate::view::tree_form::posted::{PostedChild, PostedNode};
    use crate::view::tree_form::shape::{
        ChildShape, Expected, FieldShape, Leaf, ReadError, Shape, ShapeError, Unread,
    };

    fn at(text: &str) -> Pointer {
        Pointer::parse(text).expect("a pointer")
    }

    fn kind(token: &str) -> Kind {
        Kind::new(token).expect("a kind")
    }

    /// A quantity with every kind of field.
    fn quantity() -> ChildShape {
        let shape = Shape::new(kind("q"), "Quantity")
            .fixed("_type", json!("DV_QUANTITY"))
            .field(FieldShape::new("magnitude", "Magnitude", Leaf::Number))
            .field(FieldShape::new("precision", "Precision", Leaf::Integer))
            .field(FieldShape::new(
                "units",
                "Units",
                Leaf::Choice(vec![
                    (json!("/min"), String::from("per minute")),
                    (json!("/h"), String::from("per hour")),
                ]),
            ))
            .field(FieldShape::new(
                "accuracy_is_percent",
                "Percent",
                Leaf::Boolean,
            ))
            .field(FieldShape::new("note", "Note", Leaf::Text));
        ChildShape::one("value", "Value", "None.", vec![shape]).required()
    }

    fn node(values: &[(&str, &str)]) -> PostedChild {
        let mut node = PostedNode::new(kind("q"));
        node.values = values
            .iter()
            .map(|(key, value)| ((*key).to_owned(), (*value).to_owned()))
            .collect();
        PostedChild::One(node)
    }

    #[test]
    fn a_post_reads_back_as_typed_json_with_its_fixed_members() {
        let posted = node(&[
            ("magnitude", "72.5"),
            ("precision", "1"),
            ("units", "0"),
            ("accuracy_is_percent", "false"),
            ("note", ""),
        ]);
        assert_eq!(
            Ok(Some(json!({
                "_type": "DV_QUANTITY",
                "magnitude": 72.5,
                "precision": 1,
                "units": "/min",
                "accuracy_is_percent": false,
            }))),
            quantity().read(Some(&posted), &at("/value"))
        );
    }

    #[test]
    fn a_number_that_does_not_read_is_returned_with_its_place() {
        let posted = node(&[("magnitude", "72,5"), ("precision", "1.5")]);
        assert_eq!(
            Err(ReadError::Unread(vec![
                Unread {
                    pointer: at("/value/magnitude"),
                    expected: Expected::Number,
                },
                Unread {
                    pointer: at("/value/precision"),
                    expected: Expected::Integer,
                },
            ])),
            quantity().read(Some(&posted), &at("/value"))
        );
    }

    #[test]
    fn a_post_the_form_never_makes_is_refused() {
        for (posted, error) in [
            (
                node(&[("units", "2")]),
                ShapeError::NotAdmitted(at("/value/units")),
            ),
            (
                node(&[("accuracy_is_percent", "yes")]),
                ShapeError::NotAdmitted(at("/value/accuracy_is_percent")),
            ),
            (
                node(&[("unit", "x")]),
                ShapeError::Undescribed(at("/value/unit")),
            ),
            (
                PostedChild::List(Vec::new()),
                ShapeError::NotAdmitted(at("/value")),
            ),
            (
                PostedChild::One(PostedNode::new(kind("other"))),
                ShapeError::NoAlternative(at("/value")),
            ),
        ] {
            assert_eq!(
                Err(ReadError::Shape(error)),
                quantity().read(Some(&posted), &at("/value"))
            );
        }
    }

    #[test]
    fn an_empty_list_and_no_node_read_as_no_value() {
        let list = ChildShape::many("items", "Items", "None.", Vec::new(), (0, None));
        assert_eq!(
            Ok(None),
            list.read(Some(&PostedChild::List(Vec::new())), &at("/items"))
        );
        assert_eq!(Ok(None), quantity().read(None, &at("/value")));
    }

    #[test]
    fn a_json_number_reads_by_rfc_8259_alone() {
        for text in ["0", "-0", "7", "-12", "0.5", "1e3", "1.5E-2", "2e+1"] {
            assert!(json_number(text, true).is_some(), "{text:?}");
        }
        for text in [
            "", "-", "01", ".5", "1.", "+1", "1e", "1e+", " 1", "1 ", "0x1", "NaN", "1,5", "1e999",
        ] {
            assert!(json_number(text, true).is_none(), "{text:?}");
        }
        assert!(json_number("12", false).is_some());
        for text in ["1.0", "1e3"] {
            assert!(json_number(text, false).is_none(), "{text:?}");
        }
    }
}
