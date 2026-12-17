// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! Where each finding of a tree form is drawn: the deepest field, node or
//! section whose pointer holds the finding's, else the top of the form.

use std::collections::BTreeMap;

use crate::i18n::{Locale, Text, Word, tr_with};
use crate::view::code::Gravity;
use crate::view::tree_form::pointer::Pointer;
use crate::view::tree_form::{Child, Node, TreeFinding, TreeForm};

/// What kind of place a pointer names; a deeper place wins, and at one
/// depth a field before a node before a section, so a member's node is
/// nearer than the member itself.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub(crate) enum Where {
    /// A child list or member.
    Section,
    /// A node.
    Node,
    /// A field.
    Field,
}

impl Where {
    /// The letter of an id of this kind of place.
    const fn letter(self) -> char {
        match self {
            Self::Section => 'c',
            Self::Node => 'n',
            Self::Field => 'f',
        }
    }
}

/// The id of the place `what` at `pointer` in the form `form`: the form's
/// id, the place's letter, and the pointer with each `/` written `.`, each
/// ASCII letter, digit and `-` kept and any other byte written `_` and two
/// hexadecimal digits, so two pointers never share an id and an id holds
/// no white space (HTML Living Standard, the `id` attribute).
pub(crate) fn id_of(form: &str, what: Where, pointer: &Pointer) -> String {
    let encoded: String = pointer
        .to_string()
        .bytes()
        .map(|byte| match byte {
            b'/' => String::from("."),
            b'-' | b'0'..=b'9' | b'A'..=b'Z' | b'a'..=b'z' => char::from(byte).to_string(),
            other => format!("_{other:02x}"),
        })
        .collect();
    format!("{form}-{}{encoded}", what.letter())
}

/// The name of `node` in `locale`: its kind's words and its title.
pub(super) fn node_name(locale: &Locale, node: &Node) -> Word {
    if node.title.is_empty() {
        Word::new(node.kind_label.clone())
    } else {
        tr_with(
            locale,
            Text::TreeFormNode,
            &[
                ("kind", node.kind_label.clone().into()),
                ("title", node.title.clone().into()),
            ],
        )
    }
}

/// One place a finding can be drawn on, with what a link to it says.
#[derive(Debug)]
pub(crate) struct Place {
    what: Where,
    pointer: Pointer,
    id: String,
    label: Word,
}

impl Place {
    /// The place `what` at `pointer` in the form `form`, which a link names
    /// as `label`.
    pub(crate) fn new(form: &str, what: Where, pointer: Pointer, label: Word) -> Self {
        Self {
            id: id_of(form, what, &pointer),
            what,
            pointer,
            label,
        }
    }
}

/// Every place of the node `node` at `pointer`, the node itself when it is
/// not the root, then its fields and its sections, depth first.
fn collect(locale: &Locale, form: &str, node: &Node, pointer: &Pointer, out: &mut Vec<Place>) {
    if !pointer.is_root() {
        out.push(Place::new(
            form,
            Where::Node,
            pointer.clone(),
            node_name(locale, node),
        ));
    }
    for field in &node.fields {
        let at = pointer.child(field.key.clone());
        out.push(Place::new(
            form,
            Where::Field,
            at,
            Word::new(field.label.clone()),
        ));
    }
    for child in &node.children {
        let section = child.section();
        let at = pointer.child(section.key.clone());
        out.push(Place::new(
            form,
            Where::Section,
            at.clone(),
            Word::new(section.label.clone()),
        ));
        match child {
            Child::List(list) => {
                for (index, item) in list.items.iter().enumerate() {
                    collect(locale, form, item, &at.index(index), out);
                }
            }
            Child::Slot(slot) => {
                if let Some(item) = &slot.node {
                    collect(locale, form, item, &at, out);
                }
            }
        }
    }
}

/// A link from the list at the top to the place a finding is drawn on.
#[derive(Debug, Clone)]
pub(crate) struct Link {
    /// The `href`, the place's id as a fragment.
    pub(crate) href: String,
    /// What the link says, the place's label or name.
    pub(crate) label: Word,
}

/// Where every finding of a form is drawn.
#[derive(Debug, Default)]
pub(crate) struct Placed<'a> {
    at: BTreeMap<(Where, Pointer), Vec<&'a TreeFinding>>,
    /// Every finding, errors first, with the link to its place when it
    /// has one.
    pub(crate) summary: Vec<(&'a TreeFinding, Option<Link>)>,
}

impl<'a> Placed<'a> {
    /// The findings drawn on the place `what` at `pointer`, errors first.
    pub(crate) fn at(&self, what: Where, pointer: &Pointer) -> &[&'a TreeFinding] {
        self.at
            .get(&(what, pointer.clone()))
            .map_or(&[], Vec::as_slice)
    }
}

/// The rank of `gravity` in a list of findings: errors first.
pub(super) const fn rank(gravity: Gravity) -> u8 {
    match gravity {
        Gravity::Error => 0,
        Gravity::Warning => 1,
    }
}

/// Where each finding of `form` is drawn, its places named in `locale`.
pub(super) fn placed<'a>(locale: &Locale, form: &'a TreeForm) -> Placed<'a> {
    let mut places = Vec::new();
    collect(locale, &form.id, &form.root, &Pointer::root(), &mut places);
    placed_among(&places, &form.findings)
}

/// Where each of `findings` is drawn among `places`: on the deepest place
/// whose pointer holds the finding's, else only in the list at the top.
pub(crate) fn placed_among<'a>(places: &[Place], findings: &'a [TreeFinding]) -> Placed<'a> {
    let mut findings: Vec<&TreeFinding> = findings.iter().collect();
    findings.sort_by_key(|finding| rank(finding.gravity));
    let mut out = Placed::default();
    for finding in findings {
        // NOTE: RFC 6901 § 3; a pointer that does not parse names no place, so its finding goes to the top.
        let best = Pointer::parse(&finding.pointer).ok().and_then(|pointer| {
            places
                .iter()
                .filter(|place| pointer.starts_with(&place.pointer))
                .max_by_key(|place| (place.pointer.tokens().len(), place.what))
        });
        match best {
            Some(place) => {
                out.at
                    .entry((place.what, place.pointer.clone()))
                    .or_default()
                    .push(finding);
                out.summary.push((
                    finding,
                    Some(Link {
                        href: format!("#{}", place.id),
                        label: place.label.clone(),
                    }),
                ));
            }
            None => out.summary.push((finding, None)),
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::{Where, id_of};
    use crate::view::tree_form::pointer::Pointer;

    #[test]
    fn two_pointers_never_share_an_id_and_no_id_holds_white_space() {
        let ids: Vec<String> = ["", "/a.b", "/a/b", "/a_2fb", "/a b", "/a~1b", "/é"]
            .into_iter()
            .map(|text| id_of("f", Where::Field, &Pointer::parse(text).expect("a pointer")))
            .collect();
        for (at, id) in ids.iter().enumerate() {
            assert!(!id.contains(char::is_whitespace), "{id}");
            assert!(
                ids.iter().skip(at + 1).all(|other| other != id),
                "{id} is drawn twice: {ids:?}"
            );
        }
        assert_eq!(
            "f-n.plans.0",
            id_of(
                "f",
                Where::Node,
                &Pointer::parse("/plans/0").expect("a pointer")
            )
        );
    }
}
