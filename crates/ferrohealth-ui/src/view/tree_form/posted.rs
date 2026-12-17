// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! A tree form's post read back: the tree of nodes it carries, the action
//! it asks for, and the console's own fields; and the action applied.
//!
//! The post names every value by its pointer and every node and list by a
//! marker, so the tree is rebuilt with no knowledge of the console's
//! document. Anything the form never posts is refused, never guessed: a
//! name under the form's own prefix that it does not draw, a pointer or an
//! action that does not read, a value posted twice, a value or a child
//! whose parent node is missing, and a list whose indexes leave a gap.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt;

use crate::view::tree_form::pointer::{Pointer, PointerError};
use crate::view::tree_form::{
    ACTION, Action, ActionError, CHECK, Kind, KindError, LIST, NODE, RESERVED,
};

/// A child section of a posted node.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PostedChild {
    /// Children in order.
    List(Vec<PostedNode>),
    /// One child.
    One(PostedNode),
}

/// A node of the posted tree: its kind, its values by key and its child
/// sections by key, each in the order posted.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PostedNode {
    /// The node's kind.
    pub kind: Kind,
    /// Its values, each the member's key and the value posted.
    pub values: Vec<(String, String)>,
    /// Its child sections, each the member's key and the section.
    pub children: Vec<(String, PostedChild)>,
}

/// Why a post is not one a tree form draws.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SubmitError {
    /// A name under the form's prefix it does not draw.
    UnknownName,
    /// A name or a marker's pointer that does not read.
    Pointer(PointerError),
    /// A node marker that is not a kind, a space and a pointer.
    Marker,
    /// A node marker's kind that does not read.
    Kind(KindError),
    /// An action that does not read.
    Action(ActionError),
    /// A checkbox that posts a value other than `true`.
    CheckValue,
    /// A pointer posted twice, or two actions.
    Twice,
    /// No node at the root.
    NoRoot,
    /// A value, a list or a node whose parent is not a posted node or
    /// list, at this pointer.
    Orphan(Pointer),
    /// A list whose items leave a gap, at this pointer.
    Gap(Pointer),
}

impl fmt::Display for SubmitError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::UnknownName => f.write_str("the post names a field the tree form does not draw"),
            Self::Pointer(_) => f.write_str("the post names a JSON Pointer that does not read"),
            Self::Marker => f.write_str("the post holds a node marker that does not read"),
            Self::Kind(_) => f.write_str("the post holds a node kind that does not read"),
            Self::Action(_) => f.write_str("the post holds an action that does not read"),
            Self::CheckValue => f.write_str("the post holds a checkbox value other than true"),
            Self::Twice => f.write_str("the post names one place twice"),
            Self::NoRoot => f.write_str("the post carries no root node"),
            Self::Orphan(at) => write!(f, "the post's place {at} has no parent node"),
            Self::Gap(at) => write!(f, "the post's list {at} leaves a gap"),
        }
    }
}

impl std::error::Error for SubmitError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Pointer(cause) => Some(cause),
            Self::Kind(cause) => Some(cause),
            Self::Action(cause) => Some(cause),
            Self::UnknownName
            | Self::Marker
            | Self::CheckValue
            | Self::Twice
            | Self::NoRoot
            | Self::Orphan(_)
            | Self::Gap(_) => None,
        }
    }
}

/// Why an action cannot be applied to a tree.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ApplyError {
    /// No node, list or member of a node at this pointer.
    NoSuchPlace(Pointer),
    /// The member already holds a child, at this pointer.
    Occupied(Pointer),
    /// The node cannot move further that way, at this pointer.
    AtTheEdge(Pointer),
}

impl fmt::Display for ApplyError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::NoSuchPlace(at) => write!(f, "the tree has no place {at}"),
            Self::Occupied(at) => write!(f, "the member {at} already holds a child"),
            Self::AtTheEdge(at) => write!(f, "the node {at} cannot move that way"),
        }
    }
}

impl std::error::Error for ApplyError {}

/// A tree form's post: its tree, its action and the console's own fields.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Submitted {
    /// The document's root node.
    pub root: PostedNode,
    /// The button pressed, if it was one of the form's own.
    pub action: Option<Action>,
    /// Every field outside the tree, in the order posted, such as the
    /// console's request token or the name of its own button.
    pub other: Vec<(String, String)>,
}

/// What a post holds before it is a tree.
#[derive(Default)]
struct Read {
    nodes: BTreeMap<Pointer, Kind>,
    lists: BTreeSet<Pointer>,
    checks: Vec<Pointer>,
    values: BTreeMap<Pointer, (usize, String)>,
    action: Option<Action>,
    other: Vec<(String, String)>,
}

impl Read {
    /// Takes the posted pair `name` and `value`, the `order`th.
    fn take(&mut self, order: usize, name: String, value: String) -> Result<(), SubmitError> {
        let pointer = |text: &str| Pointer::parse(text).map_err(SubmitError::Pointer);
        match name.as_str() {
            NODE => {
                let (kind, at) = value.split_once(' ').ok_or(SubmitError::Marker)?;
                let kind = Kind::new(kind).map_err(SubmitError::Kind)?;
                if self.nodes.insert(pointer(at)?, kind).is_some() {
                    return Err(SubmitError::Twice);
                }
            }
            LIST => {
                if !self.lists.insert(pointer(&value)?) {
                    return Err(SubmitError::Twice);
                }
            }
            CHECK => self.checks.push(pointer(&value)?),
            ACTION => {
                let action = value.parse().map_err(SubmitError::Action)?;
                if self.action.replace(action).is_some() {
                    return Err(SubmitError::Twice);
                }
            }
            reserved if reserved.starts_with(RESERVED) => return Err(SubmitError::UnknownName),
            value_name if value_name.starts_with('/') => {
                if self
                    .values
                    .insert(pointer(value_name)?, (order, value))
                    .is_some()
                {
                    return Err(SubmitError::Twice);
                }
            }
            _ => self.other.push((name, value)),
        }
        Ok(())
    }

    /// The node at `at`, with its values, lists and members, all posted.
    fn node(&self, at: &Pointer, kind: &Kind) -> Result<PostedNode, SubmitError> {
        let mut values: Vec<(usize, String, String)> = self
            .values
            .iter()
            .filter(|(pointer, _)| pointer.parent().as_ref() == Some(at))
            .filter_map(|(pointer, (order, value))| {
                pointer
                    .last()
                    .map(|key| (*order, key.to_owned(), value.clone()))
            })
            .collect();
        values.sort_by_key(|(order, _, _)| *order);
        let mut children = Vec::new();
        for list in self
            .lists
            .iter()
            .filter(|list| list.parent().as_ref() == Some(at))
        {
            let mut posted: Vec<(Option<usize>, &Pointer, &Kind)> = self
                .nodes
                .iter()
                .filter(|(item, _)| item.parent().as_ref() == Some(list))
                .map(|(item, kind)| (item.last_index(), item, kind))
                .collect();
            posted.sort_by_key(|(index, _, _)| *index);
            let mut items = Vec::new();
            for (expected, (index, item, kind)) in posted.into_iter().enumerate() {
                if index != Some(expected) {
                    return Err(SubmitError::Gap(list.clone()));
                }
                items.push(self.node(item, kind)?);
            }
            if let Some(key) = list.last() {
                children.push((key.to_owned(), PostedChild::List(items)));
            }
        }
        for (member, kind) in self.nodes.iter().filter(|(member, _)| {
            member.parent().as_ref() == Some(at) && !self.lists.contains(member)
        }) {
            if let Some(key) = member.last() {
                children.push((key.to_owned(), PostedChild::One(self.node(member, kind)?)));
            }
        }
        Ok(PostedNode {
            kind: kind.clone(),
            values: values
                .into_iter()
                .map(|(_, key, value)| (key, value))
                .collect(),
            children,
        })
    }

    /// The first place whose parent is neither a posted node nor, for a
    /// node, a posted list.
    fn orphan(&self) -> Option<Pointer> {
        let node = |at: &Option<Pointer>| at.as_ref().is_some_and(|at| self.nodes.contains_key(at));
        let list = |at: &Option<Pointer>| at.as_ref().is_some_and(|at| self.lists.contains(at));
        self.values
            .keys()
            .chain(self.lists.iter())
            .find(|at| !node(&at.parent()))
            .or_else(|| {
                self.nodes.keys().find(|at| {
                    let held = at.is_root()
                        || node(&at.parent())
                        || (list(&at.parent()) && at.last_index().is_some());
                    !held
                })
            })
            .cloned()
    }
}

/// A checkbox of a post that holds a value other than `true`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) struct NotTrue;

/// Settles the checkboxes whose markers name `checks` among the posted
/// `values`, each its order and its text: a box whose marker posted no
/// value reads as `false`, since the HTML Living Standard's form
/// submission leaves a clear checkbox out.
///
/// # Errors
///
/// [`NotTrue`] for a box that posted a value other than `true`.
pub(crate) fn settle_checks<K: Ord + Clone>(
    checks: &[K],
    values: &mut BTreeMap<K, (usize, String)>,
) -> Result<(), NotTrue> {
    for check in checks {
        match values.get(check) {
            Some((_, value)) if value == "true" => {}
            Some(_) => return Err(NotTrue),
            None => {
                values.insert(check.clone(), (usize::MAX, String::from("false")));
            }
        }
    }
    Ok(())
}

impl Submitted {
    /// The tree form post `body` (`application/x-www-form-urlencoded`,
    /// the HTML Living Standard's form submission), read back.
    ///
    /// A checkbox whose marker is posted with no value reads as `false`.
    /// Items of a list come in index order and values in the order posted;
    /// a node's lists come before its members, each in the order of their
    /// keys.
    ///
    /// # Errors
    ///
    /// A [`SubmitError`] for anything the form never posts: a name under
    /// its prefix it does not draw ([`SubmitError::UnknownName`]), a pointer
    /// ([`SubmitError::Pointer`]), a node marker ([`SubmitError::Marker`],
    /// [`SubmitError::Kind`]), an action ([`SubmitError::Action`]) or a
    /// checkbox value ([`SubmitError::CheckValue`]) that does not read, a place or an action posted twice
    /// ([`SubmitError::Twice`]), no root node ([`SubmitError::NoRoot`]), a
    /// place with no parent ([`SubmitError::Orphan`]) and a list with a gap
    /// ([`SubmitError::Gap`]).
    pub fn read(body: &str) -> Result<Self, SubmitError> {
        let mut read = Read::default();
        for (order, (name, value)) in form_urlencoded::parse(body.as_bytes())
            .into_owned()
            .enumerate()
        {
            read.take(order, name, value)?;
        }
        settle_checks(&read.checks, &mut read.values).map_err(|NotTrue| SubmitError::CheckValue)?;
        if let Some(orphan) = read.orphan() {
            return Err(SubmitError::Orphan(orphan));
        }
        let root = read
            .nodes
            .get(&Pointer::root())
            .ok_or(SubmitError::NoRoot)?;
        Ok(Self {
            root: read.node(&Pointer::root(), root)?,
            action: read.action.take(),
            other: std::mem::take(&mut read.other),
        })
    }
}

impl PostedNode {
    /// The node of `kind` with no value and no child, as Add makes it.
    #[must_use]
    pub const fn new(kind: Kind) -> Self {
        Self {
            kind,
            values: Vec::new(),
            children: Vec::new(),
        }
    }

    /// The value posted for the member `key`, if any.
    #[must_use]
    pub fn value(&self, key: &str) -> Option<&str> {
        self.values
            .iter()
            .find(|(each, _)| each == key)
            .map(|(_, value)| value.as_str())
    }

    /// The child section under the member `key`, if any.
    #[must_use]
    pub fn child(&self, key: &str) -> Option<&PostedChild> {
        self.children
            .iter()
            .find(|(each, _)| each == key)
            .map(|(_, child)| child)
    }
}

#[cfg(test)]
mod tests {
    use super::{PostedChild, PostedNode, SubmitError, Submitted};
    use crate::view::tree_form::pointer::Pointer;
    use crate::view::tree_form::{Action, Kind};

    fn kind(token: &str) -> Kind {
        Kind::new(token).expect("a kind")
    }

    fn at(text: &str) -> Pointer {
        Pointer::parse(text).expect("a pointer")
    }

    /// A plan with two members and a body, as its form posts it.
    const PLAN: &str = "ferroui_tree_node=PLAN+&%2Fname=Ward+round&ferroui_tree_list=%2Fmembers\
        &ferroui_tree_node=TASK+%2Fmembers%2F0&%2Fmembers%2F0%2Fid=a\
        &ferroui_tree_check=%2Fmembers%2F0%2Frequired\
        &ferroui_tree_node=TASK+%2Fmembers%2F1&%2Fmembers%2F1%2Fid=b\
        &ferroui_tree_check=%2Fmembers%2F1%2Frequired&%2Fmembers%2F1%2Frequired=true\
        &ferroui_tree_node=GROUP+%2Fbody&token=synthetic-7";

    fn plan() -> Submitted {
        Submitted::read(PLAN).expect("the plan's post")
    }

    fn ids(root: &PostedNode) -> Vec<String> {
        match root.child("members") {
            Some(PostedChild::List(items)) => items
                .iter()
                .map(|item| item.value("id").unwrap_or_default().to_owned())
                .collect(),
            _ => Vec::new(),
        }
    }

    #[test]
    fn a_post_reads_back_as_its_tree_with_a_clear_box_false() {
        let posted = plan();
        assert_eq!(kind("PLAN"), posted.root.kind);
        assert_eq!(Some("Ward round"), posted.root.value("name"));
        assert_eq!(vec!["a", "b"], ids(&posted.root));
        let Some(PostedChild::List(items)) = posted.root.child("members") else {
            panic!("the members are a list");
        };
        assert_eq!(Some("false"), items[0].value("required"));
        assert_eq!(Some("true"), items[1].value("required"));
        assert!(
            matches!(posted.root.child("body"), Some(PostedChild::One(body)) if body.kind == kind("GROUP"))
        );
        assert_eq!(
            vec![(String::from("token"), String::from("synthetic-7"))],
            posted.other
        );
        assert_eq!(None, posted.action);
    }

    #[test]
    fn an_empty_list_reads_as_an_empty_list() {
        let posted = Submitted::read("ferroui_tree_node=PLAN+&ferroui_tree_list=%2Fmembers")
            .expect("a post");
        assert_eq!(
            Some(&PostedChild::List(Vec::new())),
            posted.root.child("members")
        );
    }

    #[test]
    fn a_name_under_the_prefix_the_form_does_not_draw_is_refused() {
        assert_eq!(
            Err(SubmitError::UnknownName),
            Submitted::read("ferroui_tree_node=PLAN+&ferroui_tree_other=x")
        );
    }

    #[test]
    fn a_pointer_a_marker_or_an_action_that_does_not_read_is_refused() {
        let refused = |body: &str| Submitted::read(body).expect_err(body);
        assert!(matches!(
            refused("ferroui_tree_node=PLAN+&%2Fa~2=x"),
            SubmitError::Pointer(_)
        ));
        assert!(matches!(
            refused("ferroui_tree_node=PLAN+&ferroui_tree_list=members"),
            SubmitError::Pointer(_)
        ));
        assert_eq!(SubmitError::Marker, refused("ferroui_tree_node=PLAN"));
        assert!(matches!(
            refused("ferroui_tree_node=+"),
            SubmitError::Kind(_)
        ));
        assert!(matches!(
            refused("ferroui_tree_node=PLAN+&ferroui_tree_action=drop+%2Fa"),
            SubmitError::Action(_)
        ));
        assert_eq!(
            SubmitError::CheckValue,
            refused("ferroui_tree_node=PLAN+&ferroui_tree_check=%2Fon&%2Fon=yes")
        );
        assert!(
            std::error::Error::source(&refused("ferroui_tree_node=+")).is_some(),
            "a refusal carries its cause"
        );
    }

    #[test]
    fn a_list_of_more_than_ten_reads_in_index_order() {
        let items = (0..12)
            .map(|index| {
                format!("&ferroui_tree_node=TASK+%2Fm%2F{index}&%2Fm%2F{index}%2Fid=t{index}")
            })
            .collect::<Vec<_>>()
            .concat();
        let body = format!("ferroui_tree_node=PLAN+&ferroui_tree_list=%2Fm{items}");
        let posted = Submitted::read(&body).expect("a post");
        let Some(PostedChild::List(items)) = posted.root.child("m") else {
            panic!("the list reads");
        };
        let ids: Vec<&str> = items.iter().filter_map(|item| item.value("id")).collect();
        let wanted: Vec<String> = (0..12).map(|index| format!("t{index}")).collect();
        assert_eq!(wanted, ids);
    }

    #[test]
    fn a_place_or_an_action_posted_twice_is_refused() {
        for body in [
            "ferroui_tree_node=PLAN+&%2Fa=1&%2Fa=2",
            "ferroui_tree_node=PLAN+&ferroui_tree_node=PLAN+",
            "ferroui_tree_node=PLAN+&ferroui_tree_list=%2Fm&ferroui_tree_list=%2Fm",
            "ferroui_tree_node=PLAN+&ferroui_tree_action=up+%2Fm%2F1&ferroui_tree_action=up+%2Fm%2F1",
        ] {
            assert_eq!(Err(SubmitError::Twice), Submitted::read(body), "{body}");
        }
    }

    #[test]
    fn a_post_with_no_root_node_is_refused() {
        assert_eq!(Err(SubmitError::NoRoot), Submitted::read("token=x"));
    }

    #[test]
    fn a_place_whose_parent_was_not_posted_is_refused() {
        assert_eq!(
            Err(SubmitError::Orphan(at("/members/0/id"))),
            Submitted::read("ferroui_tree_node=PLAN+&%2Fmembers%2F0%2Fid=a")
        );
        assert_eq!(
            Err(SubmitError::Orphan(at("/members/0/x/0"))),
            Submitted::read(
                "ferroui_tree_node=PLAN+&ferroui_tree_node=TASK+%2Fmembers%2F0%2Fx%2F0"
            )
        );
    }

    #[test]
    fn a_list_with_a_gap_is_refused() {
        assert_eq!(
            Err(SubmitError::Gap(at("/members"))),
            Submitted::read(
                "ferroui_tree_node=PLAN+&ferroui_tree_list=%2Fmembers&ferroui_tree_node=TASK+%2Fmembers%2F1"
            )
        );
    }

    #[test]
    fn the_pressed_action_reads_back() {
        let posted = Submitted::read(&format!("{PLAN}&ferroui_tree_action=up+%2Fmembers%2F1"))
            .expect("a post");
        assert_eq!(Some(Action::Up(at("/members/1"))), posted.action);
    }
}
