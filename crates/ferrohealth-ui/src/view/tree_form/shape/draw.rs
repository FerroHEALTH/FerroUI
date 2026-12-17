// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The form's state of a shaped member drawn as tree form nodes.

use crate::i18n::{Locale, Text, tr};
use crate::view::tree_form::pointer::Pointer;
use crate::view::tree_form::posted::{PostedChild, PostedNode};
use crate::view::tree_form::shape::{
    ChildShape, FieldShape, Leaf, Member, Occurrence, Shape, ShapeError,
};
use crate::view::tree_form::{
    Admitted, Child, ChildList, ChildSlot, Control, Node, Section, TreeField,
};

impl ChildShape {
    /// The section this member draws, at `at`, holding `posted`, its words
    /// in `locale`.
    ///
    /// Each node draws its fields in the shape's order, a field with no
    /// value empty, and its child members after them. A required member
    /// of one node with a single alternative draws that node empty while
    /// it holds none, so its fields are there to fill. A choice offers an
    /// option for none, said "Not set", unless it is required and holds a
    /// value, so the select never posts an option the reader did not pick.
    ///
    /// # Errors
    ///
    /// [`ShapeError::NoAlternative`] or [`ShapeError::Ambiguous`] for a
    /// node whose kind no alternative, or more than one, has,
    /// [`ShapeError::Undescribed`] for a value or a section the shape does
    /// not draw, and [`ShapeError::NotAdmitted`] for a list where one node
    /// belongs, one node where a list belongs, or a choice that names no
    /// option.
    pub fn child(
        &self,
        locale: &Locale,
        posted: Option<&PostedChild>,
        at: &Pointer,
    ) -> Result<Child, ShapeError> {
        let admits = self
            .alternatives
            .iter()
            .map(|shape| Admitted::new(shape.kind.clone(), shape.label.clone()))
            .collect();
        let section =
            Section::new(self.key.clone(), self.label.clone(), self.empty.clone()).admits(admits);
        match (self.occurrence, posted) {
            (Occurrence::Many { min, max }, None | Some(PostedChild::List(_))) => {
                let items = match posted {
                    Some(PostedChild::List(items)) => items.as_slice(),
                    _ => &[],
                };
                let nodes = items
                    .iter()
                    .enumerate()
                    .map(|(index, item)| self.drawn(locale, item, &at.index(index)))
                    .collect::<Result<Vec<_>, _>>()?;
                Ok(Child::List(
                    ChildList::new(section).items(nodes).bounds(min, max),
                ))
            }
            (Occurrence::One { required }, None | Some(PostedChild::One(_))) => {
                let mut slot = ChildSlot::new(section);
                if required {
                    slot = slot.required();
                }
                let only = match self.alternatives.as_slice() {
                    [only] if required => Some(PostedNode::new(only.kind.clone())),
                    _ => None,
                };
                let node = match posted {
                    Some(PostedChild::One(node)) => Some(node),
                    _ => only.as_ref(),
                };
                if let Some(node) = node {
                    slot = slot.node(self.drawn(locale, node, at)?);
                }
                Ok(Child::Slot(slot))
            }
            _ => Err(ShapeError::NotAdmitted(at.clone())),
        }
    }

    /// The node `posted` at `at`, drawn as its alternative.
    fn drawn(
        &self,
        locale: &Locale,
        posted: &PostedNode,
        at: &Pointer,
    ) -> Result<Node, ShapeError> {
        self.alternative(|shape| shape.kind == posted.kind, at)?
            .node(locale, posted, at)
    }
}

impl Shape {
    /// Refuses a value or a section of `posted` at `at` that this shape
    /// does not draw, or that a field posts as a section and the other way
    /// round.
    pub(super) fn described(&self, posted: &PostedNode, at: &Pointer) -> Result<(), ShapeError> {
        let values = posted.values.iter().map(|(key, _)| (key, true));
        let children = posted.children.iter().map(|(key, _)| (key, false));
        for (key, field) in values.chain(children) {
            match (self.member(key), field) {
                (Some(Member::Field(_)), true) | (Some(Member::Child(_)), false) => {}
                (Some(_), _) => return Err(ShapeError::NotAdmitted(at.child(key.clone()))),
                (None, _) => return Err(ShapeError::Undescribed(at.child(key.clone()))),
            }
        }
        Ok(())
    }

    /// The node of this shape holding `posted` at `at`.
    fn node(&self, locale: &Locale, posted: &PostedNode, at: &Pointer) -> Result<Node, ShapeError> {
        self.described(posted, at)?;
        let mut node = Node::new(self.kind.clone(), self.label.clone()).title(self.title.clone());
        for member in &self.members {
            let place = at.child(member.key());
            match member {
                Member::Field(field) => {
                    let control = field.control(locale, posted.value(&field.key), &place)?;
                    let mut drawn = TreeField::new(field.key.clone(), field.label.clone(), control);
                    if let Some(help) = &field.help {
                        drawn = drawn.help(help.clone());
                    }
                    node = node.field(drawn);
                }
                Member::Child(child) => {
                    node = node.child(child.child(locale, posted.child(&child.key), &place)?);
                }
            }
        }
        Ok(node)
    }
}

impl FieldShape {
    /// The control of this field at `at` showing the posted text `text`.
    fn control(
        &self,
        locale: &Locale,
        text: Option<&str>,
        at: &Pointer,
    ) -> Result<Control, ShapeError> {
        let text = text.unwrap_or_default().to_owned();
        Ok(match &self.leaf {
            Leaf::Text => Control::Text(text),
            Leaf::Identifier => Control::Identifier(text),
            Leaf::Prose => Control::Prose(text),
            Leaf::Code => Control::Code(text),
            Leaf::Number | Leaf::Integer => Control::Number(text),
            Leaf::Boolean => Control::Check(text == "true"),
            Leaf::Choice(choices) => {
                let named = text.is_empty() || choice(choices.len(), &text).is_some();
                if !named {
                    return Err(ShapeError::NotAdmitted(at.clone()));
                }
                let mut options = Vec::with_capacity(choices.len() + 1);
                if !self.required || text.is_empty() {
                    options.push((
                        String::new(),
                        tr(locale, Text::TreeFormNone).text().to_owned(),
                    ));
                }
                options.extend(
                    choices
                        .iter()
                        .enumerate()
                        .map(|(position, (_, words))| (position.to_string(), words.clone())),
                );
                Control::Choice {
                    value: text,
                    options,
                }
            }
        })
    }
}

/// The position `text` names among `count` options: a decimal with no
/// leading zero, below `count`.
pub(super) fn choice(count: usize, text: &str) -> Option<usize> {
    let canonical = text == "0"
        || (text.starts_with(|c: char| matches!(c, '1'..='9'))
            && text.bytes().all(|b| b.is_ascii_digit()));
    if !canonical {
        return None;
    }
    let position: usize = text.parse().ok()?;
    (position < count).then_some(position)
}

#[cfg(test)]
mod tests {
    use super::choice;

    #[test]
    fn a_choice_names_an_option_by_its_position_in_decimal() {
        assert_eq!(Some(0), choice(2, "0"));
        assert_eq!(Some(1), choice(2, "1"));
        for text in ["2", "01", "-1", "+1", "", " 1", "1.0", "x"] {
            assert_eq!(None, choice(2, text), "{text:?}");
        }
    }
}
