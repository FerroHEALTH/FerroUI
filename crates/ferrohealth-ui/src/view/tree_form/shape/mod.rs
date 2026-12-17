// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! A member of a tree form whose JSON value a shape the console supplies
//! constrains, such as an openEHR RM object drawn against its operational
//! template.
//!
//! The library knows no information model. The console describes what
//! the member admits as a [`ChildShape`]: one node or a list of nodes, each
//! one of several alternative [`Shape`]s, and each shape a JSON object
//! with the members its template fixes, its scalar fields and its own
//! child members. The console derives the description from its model (for
//! openEHR, the operational template read with the `openehr-*` crates).
//!
//! Three conversions carry the value through the form, each naming the
//! JSON Pointer (RFC 6901) of anything it refuses:
//!
//! - [`ChildShape::posted`] turns the stored JSON into the form's own state,
//!   a [`PostedChild`](crate::view::tree_form::posted::PostedChild), and
//!   refuses a value the shape does not describe, so nothing is dropped.
//! - [`ChildShape::child`] draws that state as a tree form
//!   [`Child`](crate::view::tree_form::Child), so
//!   Add, Remove, Move, the focus and the findings are the tree form's own,
//!   and a finding whose pointer lands inside the value is drawn on its
//!   field.
//! - [`ChildShape::read`] reads a post back into the JSON, the fixed members
//!   included, and returns each number the reader typed that does not read
//!   as a [`Unread`] place, so the console draws it as a finding and keeps
//!   the text.
//!
//! The shape decides only what the form's structure needs. Cardinality,
//! required members, ranges and patterns are the console's check, whose
//! findings come back by pointer. No specification governs the
//! description or the conversions: our own design.
//!
//! # Examples
//!
//! ```
//! use ferrohealth_ui::i18n::Locale;
//! use ferrohealth_ui::view::tree_form::pointer::Pointer;
//! use ferrohealth_ui::view::tree_form::shape::{ChildShape, FieldShape, Leaf, Shape};
//! use ferrohealth_ui::view::tree_form::{Child, Kind};
//! use serde_json::json;
//!
//! let quantity = Shape::new(Kind::new("DV_QUANTITY").expect("a kind"), "Quantity")
//!     .fixed("_type", json!("DV_QUANTITY"))
//!     .field(FieldShape::new("magnitude", "Magnitude", Leaf::Number));
//! let member = ChildShape::one("value", "Value", "No value yet.", vec![quantity]).required();
//! let at = Pointer::root().child("value");
//! let stored = json!({"_type": "DV_QUANTITY", "magnitude": 72});
//! let posted = member.posted(Some(&stored), &at).expect("the value fits");
//! let child = member.child(&Locale::default(), posted.as_ref(), &at).expect("it draws");
//! assert!(matches!(child, Child::Slot(_)));
//! assert_eq!(Ok(Some(stored)), member.read(posted.as_ref(), &at));
//! ```

mod draw;
mod load;
mod read;

use std::fmt;

use serde_json::Value;

use crate::view::tree_form::Kind;
use crate::view::tree_form::pointer::Pointer;

/// What a scalar field holds and how it is drawn.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Leaf {
    /// A JSON string on a line of text.
    Text,
    /// A JSON string that is a name or a code, with no spelling check.
    Identifier,
    /// A JSON string in a text area for prose.
    Prose,
    /// A JSON string in a text area in the code face.
    Code,
    /// A JSON number (RFC 8259 § 6), with the decimal keyboard on a phone.
    Number,
    /// A JSON number with no fraction and no exponent.
    Integer,
    /// A JSON boolean, a checkbox; a clear box reads as `false`.
    Boolean,
    /// One of a closed set of JSON values, each with its words, such as
    /// the coded terms a template admits: the option chosen puts its whole
    /// value at the member.
    Choice(Vec<(Value, String)>),
}

/// A scalar member of a shape, drawn as one field.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FieldShape {
    /// The member's key.
    pub key: String,
    /// The label.
    pub label: String,
    /// The help line under the control, when there is one.
    pub help: Option<String>,
    /// What the member holds.
    pub leaf: Leaf,
    /// Whether the template requires the member: a required choice that
    /// holds a value offers no option for none.
    pub required: bool,
}

impl FieldShape {
    /// The optional member `key`, labelled `label`, holding `leaf`.
    #[must_use]
    pub fn new(key: impl Into<String>, label: impl Into<String>, leaf: Leaf) -> Self {
        Self {
            key: key.into(),
            label: label.into(),
            help: None,
            leaf,
            required: false,
        }
    }

    /// This member with the help line `help`.
    #[must_use]
    pub fn help(self, help: impl Into<String>) -> Self {
        Self {
            help: Some(help.into()),
            ..self
        }
    }

    /// This member, which the template requires.
    #[must_use]
    pub fn required(self) -> Self {
        Self {
            required: true,
            ..self
        }
    }
}

/// How many nodes a child member holds.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Occurrence {
    /// At most one: a JSON object, drawn as a [`ChildSlot`](crate::view::tree_form::ChildSlot).
    One {
        /// Whether the member must hold one: then its node has no Remove.
        required: bool,
    },
    /// A JSON array of objects, drawn as a [`ChildList`](crate::view::tree_form::ChildList).
    Many {
        /// The fewest the list keeps.
        min: usize,
        /// The most the list takes.
        max: Option<usize>,
    },
}

/// A member of a shape that holds one object or a list of them, each one
/// of its alternatives.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ChildShape {
    /// The member's key.
    pub key: String,
    /// The section's name, such as "Items".
    pub label: String,
    /// The quiet line the section shows with no node, such as "No items
    /// yet."
    pub empty: String,
    /// The shapes a node of the member may take, each its own kind; Add
    /// offers them in this order.
    pub alternatives: Vec<Shape>,
    /// How many nodes it holds.
    pub occurrence: Occurrence,
}

impl ChildShape {
    /// The optional member `key` holding one node of `alternatives`, named
    /// `label` and saying `empty` while it holds none.
    #[must_use]
    pub fn one(
        key: impl Into<String>,
        label: impl Into<String>,
        empty: impl Into<String>,
        alternatives: Vec<Shape>,
    ) -> Self {
        Self {
            key: key.into(),
            label: label.into(),
            empty: empty.into(),
            alternatives,
            occurrence: Occurrence::One { required: false },
        }
    }

    /// The member `key` holding a list of nodes of `alternatives`, at
    /// least `min` and at most `max`, named `label` and saying `empty`
    /// while it holds none.
    #[must_use]
    pub fn many(
        key: impl Into<String>,
        label: impl Into<String>,
        empty: impl Into<String>,
        alternatives: Vec<Shape>,
        (min, max): (usize, Option<usize>),
    ) -> Self {
        Self {
            key: key.into(),
            label: label.into(),
            empty: empty.into(),
            alternatives,
            occurrence: Occurrence::Many { min, max },
        }
    }

    /// This member holding exactly one node, when it holds one; a list
    /// keeps its bounds.
    #[must_use]
    pub fn required(self) -> Self {
        let occurrence = match self.occurrence {
            Occurrence::One { .. } => Occurrence::One { required: true },
            many @ Occurrence::Many { .. } => many,
        };
        Self { occurrence, ..self }
    }

    /// The one alternative `fits` takes, refused at `at` when none or more
    /// than one does.
    fn alternative(
        &self,
        fits: impl Fn(&Shape) -> bool,
        at: &Pointer,
    ) -> Result<&Shape, ShapeError> {
        let mut found = self.alternatives.iter().filter(|shape| fits(shape));
        match (found.next(), found.next()) {
            (Some(shape), None) => Ok(shape),
            (None, _) => Err(ShapeError::NoAlternative(at.clone())),
            (Some(_), Some(_)) => Err(ShapeError::Ambiguous(at.clone())),
        }
    }
}

/// A member of a shape.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Member {
    /// A scalar, drawn as a field.
    Field(FieldShape),
    /// One object or a list of them, drawn as a child section.
    Child(ChildShape),
}

impl Member {
    /// The member's key.
    #[must_use]
    pub fn key(&self) -> &str {
        match self {
            Self::Field(field) => &field.key,
            Self::Child(child) => &child.key,
        }
    }
}

/// One alternative of a child member: a JSON object, drawn as a tree form
/// node of its kind.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Shape {
    /// The kind its node posts, unique among the member's alternatives,
    /// such as `ELEMENT[at0004]` where two alternatives share a type.
    pub kind: Kind,
    /// The kind's words, which open the node's heading and its Add.
    pub label: String,
    /// The node's own name; empty for none.
    pub title: String,
    /// The members the template fixes, each its key and value: carried
    /// with no control, written into every value read back, and matched to
    /// tell which alternative a stored object is.
    pub fixed: Vec<(String, Value)>,
    /// The members the form draws, in order; no key is also fixed.
    pub members: Vec<Member>,
}

impl Shape {
    /// The shape of `kind`, said as `label`, with no member.
    #[must_use]
    pub fn new(kind: Kind, label: impl Into<String>) -> Self {
        Self {
            kind,
            label: label.into(),
            title: String::new(),
            fixed: Vec::new(),
            members: Vec::new(),
        }
    }

    /// This shape, its node named `title`.
    #[must_use]
    pub fn title(self, title: impl Into<String>) -> Self {
        Self {
            title: title.into(),
            ..self
        }
    }

    /// This shape with the member `key` fixed to `value`.
    #[must_use]
    pub fn fixed(mut self, key: impl Into<String>, value: Value) -> Self {
        self.fixed.push((key.into(), value));
        self
    }

    /// This shape with the scalar member `field` after its members.
    #[must_use]
    pub fn field(mut self, field: FieldShape) -> Self {
        self.members.push(Member::Field(field));
        self
    }

    /// This shape with the child member `child` after its members.
    #[must_use]
    pub fn child(mut self, child: ChildShape) -> Self {
        self.members.push(Member::Child(child));
        self
    }

    /// The member `key`, if the shape draws one.
    fn member(&self, key: &str) -> Option<&Member> {
        self.members.iter().find(|member| member.key() == key)
    }
}

/// Why a value or a post is not one a shape describes.
#[derive(Debug, Clone, PartialEq, Eq)]
#[non_exhaustive]
pub enum ShapeError {
    /// A value of a type its member does not hold, an option no choice
    /// offers, or a node where a list belongs or the other way round, at
    /// this pointer.
    NotAdmitted(Pointer),
    /// A member the shape does not describe, at this pointer.
    Undescribed(Pointer),
    /// An object or a posted node no alternative fits, at this pointer.
    NoAlternative(Pointer),
    /// An object or a posted node more than one alternative fits, at this
    /// pointer.
    Ambiguous(Pointer),
}

impl ShapeError {
    /// The pointer of the place refused.
    #[must_use]
    pub const fn pointer(&self) -> &Pointer {
        match self {
            Self::NotAdmitted(at)
            | Self::Undescribed(at)
            | Self::NoAlternative(at)
            | Self::Ambiguous(at) => at,
        }
    }
}

impl fmt::Display for ShapeError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::NotAdmitted(at) => write!(f, "the shape does not admit the value at {at}"),
            Self::Undescribed(at) => write!(f, "the shape does not describe the member {at}"),
            Self::NoAlternative(at) => write!(f, "no alternative of the shape fits {at}"),
            Self::Ambiguous(at) => write!(f, "more than one alternative of the shape fits {at}"),
        }
    }
}

impl std::error::Error for ShapeError {}

/// What a field's text should have read as.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Expected {
    /// A JSON number.
    Number,
    /// A JSON number with no fraction and no exponent.
    Integer,
}

/// A field whose text the reader typed does not read as its leaf.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Unread {
    /// The field's pointer.
    pub pointer: Pointer,
    /// What its text should have read as.
    pub expected: Expected,
}

/// Why a post does not read back as the member's JSON.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ReadError {
    /// A post the form never makes.
    Shape(ShapeError),
    /// Fields whose text does not read, each its own place, in the order
    /// drawn.
    Unread(Vec<Unread>),
}

impl fmt::Display for ReadError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Shape(_) => f.write_str("the post is not one the shape's form makes"),
            Self::Unread(places) => {
                write!(f, "{} fields do not read as their values", places.len())
            }
        }
    }
}

impl std::error::Error for ReadError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Shape(cause) => Some(cause),
            Self::Unread(_) => None,
        }
    }
}

impl From<ShapeError> for ReadError {
    fn from(cause: ShapeError) -> Self {
        Self::Shape(cause)
    }
}
