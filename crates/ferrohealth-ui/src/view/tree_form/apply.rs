// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! An action of a tree form applied to the posted tree, and where the
//! focus goes once it is.

use crate::view::tree_form::pointer::Pointer;
use crate::view::tree_form::posted::{ApplyError, PostedChild, PostedNode};
use crate::view::tree_form::{Action, Focus};

impl PostedNode {
    /// The child section at `tokens` below this node, walking a list's
    /// item by its index.
    fn node_at_mut(&mut self, tokens: &[String]) -> Option<&mut Self> {
        let Some((key, rest)) = tokens.split_first() else {
            return Some(self);
        };
        let (_, child) = self.children.iter_mut().find(|(each, _)| each == key)?;
        match child {
            PostedChild::One(node) => node.node_at_mut(rest),
            PostedChild::List(items) => {
                let (index, rest) = rest.split_first()?;
                let index = Pointer::root().child(index.clone()).last_index()?;
                items.get_mut(index)?.node_at_mut(rest)
            }
        }
    }

    /// The node at `at` below this one and the member key `at` ends in.
    fn parent_of(&mut self, at: &Pointer) -> Result<(&mut Self, String), ApplyError> {
        let missing = || ApplyError::NoSuchPlace(at.clone());
        let (key, parent) = at.tokens().split_last().ok_or_else(missing)?;
        match self.node_at_mut(parent) {
            Some(node) => Ok((node, key.clone())),
            None => Err(missing()),
        }
    }

    /// The list that holds the item at `at` and the item's index.
    fn list_of(&mut self, at: &Pointer) -> Result<(&mut Vec<Self>, usize), ApplyError> {
        let missing = || ApplyError::NoSuchPlace(at.clone());
        let index = at.last_index().ok_or_else(missing)?;
        let list = at.parent().ok_or_else(missing)?;
        let (node, key) = self.parent_of(&list)?;
        match node.children.iter_mut().find(|(each, _)| *each == key) {
            Some((_, PostedChild::List(items))) if index < items.len() => Ok((items, index)),
            _ => Err(missing()),
        }
    }

    /// Applies `action` to the tree below this root node.
    ///
    /// Add appends a node with no value to a list, or puts one into an
    /// empty member; Remove takes the node out of its list or member; Move
    /// up and Move down swap it with its neighbour in its list.
    ///
    /// # Errors
    ///
    /// [`ApplyError::NoSuchPlace`] when the pointer names no list, member
    /// or node of the tree, [`ApplyError::Occupied`] for an Add into a
    /// member that holds a child, and [`ApplyError::AtTheEdge`] for a move
    /// past either end of the list.
    pub fn apply(&mut self, action: &Action) -> Result<(), ApplyError> {
        match action {
            Action::Add { at, kind } => {
                let (node, key) = self.parent_of(at)?;
                match node.children.iter_mut().find(|(each, _)| *each == key) {
                    Some((_, PostedChild::List(items))) => items.push(Self::new(kind.clone())),
                    Some((_, PostedChild::One(_))) => return Err(ApplyError::Occupied(at.clone())),
                    None => node
                        .children
                        .push((key, PostedChild::One(Self::new(kind.clone())))),
                }
            }
            Action::Remove(at) => {
                if let Ok((items, index)) = self.list_of(at) {
                    items.remove(index);
                    return Ok(());
                }
                let (node, key) = self.parent_of(at)?;
                let before = node.children.len();
                node.children.retain(|(each, child)| {
                    !(*each == key && matches!(child, PostedChild::One(_)))
                });
                if node.children.len() == before {
                    return Err(ApplyError::NoSuchPlace(at.clone()));
                }
            }
            Action::Up(at) => {
                let (items, index) = self.list_of(at)?;
                let above = index
                    .checked_sub(1)
                    .ok_or_else(|| ApplyError::AtTheEdge(at.clone()))?;
                items.swap(above, index);
            }
            Action::Down(at) => {
                let (items, index) = self.list_of(at)?;
                let below = index.saturating_add(1);
                if below >= items.len() {
                    return Err(ApplyError::AtTheEdge(at.clone()));
                }
                items.swap(index, below);
            }
        }
        Ok(())
    }
}

impl Action {
    /// Where the focus goes once this action is applied to `root`: the
    /// moved node's same Move, the node now in the removed one's place (or
    /// the one before it, or the node that held it), and the added node.
    #[must_use]
    pub fn focus_after(&self, root: &PostedNode) -> Focus {
        let count = |list: &Pointer| {
            let mut node = root;
            let mut tokens = list.tokens().iter();
            while let Some(key) = tokens.next() {
                match node.child(key) {
                    Some(PostedChild::One(child)) => node = child,
                    Some(PostedChild::List(items)) => {
                        let Some(index) = tokens.next() else {
                            return items.len();
                        };
                        match Pointer::root()
                            .child(index.clone())
                            .last_index()
                            .and_then(|at| items.get(at))
                        {
                            Some(child) => node = child,
                            None => return 0,
                        }
                    }
                    None => return 0,
                }
            }
            0
        };
        let moved = |at: &Pointer, step: fn(usize) -> Option<usize>| {
            at.last_index()
                .and_then(step)
                .zip(at.parent())
                .map(|(index, list)| list.index(index))
        };
        match self {
            Self::Up(at) => Focus::Action(Self::Up(
                moved(at, |index| index.checked_sub(1)).unwrap_or_else(|| at.clone()),
            )),
            Self::Down(at) => Focus::Action(Self::Down(
                moved(at, |index| index.checked_add(1)).unwrap_or_else(|| at.clone()),
            )),
            Self::Remove(at) => {
                let holder = at.parent().unwrap_or_default();
                match at.last_index() {
                    Some(index) if count(&holder) > index => Focus::Node(at.clone()),
                    Some(index) if index > 0 => Focus::Node(holder.index(index.saturating_sub(1))),
                    _ => Focus::Node(
                        if at.last_index().is_some() {
                            holder.parent()
                        } else {
                            Some(holder)
                        }
                        .unwrap_or_default(),
                    ),
                }
            }
            Self::Add { at, .. } => match count(at).checked_sub(1) {
                Some(last) => Focus::Node(at.index(last)),
                None => Focus::Node(at.clone()),
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use crate::view::tree_form::pointer::Pointer;
    use crate::view::tree_form::posted::{ApplyError, PostedChild, PostedNode, Submitted};
    use crate::view::tree_form::{Action, Focus, Kind};

    fn kind(token: &str) -> Kind {
        Kind::new(token).expect("a kind")
    }

    fn at(text: &str) -> Pointer {
        Pointer::parse(text).expect("a pointer")
    }

    /// A plan with two members and a body, as its form posts it.
    const PLAN: &str = "ferroui_tree_node=PLAN+&ferroui_tree_list=%2Fmembers\
        &ferroui_tree_node=TASK+%2Fmembers%2F0&%2Fmembers%2F0%2Fid=a\
        &ferroui_tree_node=TASK+%2Fmembers%2F1&%2Fmembers%2F1%2Fid=b\
        &ferroui_tree_node=GROUP+%2Fbody";

    fn plan() -> PostedNode {
        Submitted::read(PLAN).expect("the plan's post").root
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
    fn up_and_down_swap_a_node_with_its_neighbour() {
        let mut root = plan();
        root.apply(&Action::Up(at("/members/1"))).expect("a move");
        assert_eq!(vec!["b", "a"], ids(&root));
        root.apply(&Action::Down(at("/members/0"))).expect("a move");
        assert_eq!(vec!["a", "b"], ids(&root));
    }

    #[test]
    fn a_move_past_either_end_is_refused() {
        let mut root = plan();
        assert_eq!(
            Err(ApplyError::AtTheEdge(at("/members/0"))),
            root.apply(&Action::Up(at("/members/0")))
        );
        assert_eq!(
            Err(ApplyError::AtTheEdge(at("/members/1"))),
            root.apply(&Action::Down(at("/members/1")))
        );
        assert_eq!(vec!["a", "b"], ids(&root), "nothing moved");
    }

    #[test]
    fn add_appends_to_a_list_and_fills_an_empty_member() {
        let mut root = plan();
        root.apply(&Action::Add {
            at: at("/members"),
            kind: kind("GROUP"),
        })
        .expect("an add");
        let Some(PostedChild::List(items)) = root.child("members") else {
            panic!("the members are a list");
        };
        assert_eq!(3, items.len());
        assert_eq!(kind("GROUP"), items[2].kind);
        root.apply(&Action::Add {
            at: at("/start"),
            kind: kind("START"),
        })
        .expect("an add");
        assert!(
            matches!(root.child("start"), Some(PostedChild::One(start)) if start.kind == kind("START"))
        );
    }

    #[test]
    fn an_add_into_a_member_that_holds_a_child_is_refused() {
        let mut root = plan();
        assert_eq!(
            Err(ApplyError::Occupied(at("/body"))),
            root.apply(&Action::Add {
                at: at("/body"),
                kind: kind("GROUP")
            })
        );
    }

    #[test]
    fn remove_takes_a_node_out_of_its_list_or_its_member() {
        let mut root = plan();
        root.apply(&Action::Remove(at("/members/0")))
            .expect("a removal");
        assert_eq!(vec!["b"], ids(&root));
        root.apply(&Action::Remove(at("/body"))).expect("a removal");
        assert_eq!(None, root.child("body"));
    }

    #[test]
    fn an_action_naming_no_place_of_the_tree_is_refused() {
        let mut root = plan();
        for action in [
            Action::Remove(at("/members/2")),
            Action::Remove(at("/nothing")),
            Action::Up(at("/members/x")),
            Action::Add {
                at: at("/members/5/steps"),
                kind: kind("TASK"),
            },
            Action::Remove(Pointer::root()),
        ] {
            assert!(
                matches!(root.apply(&action), Err(ApplyError::NoSuchPlace(_))),
                "{action}"
            );
        }
        assert_eq!(vec!["a", "b"], ids(&root), "nothing changed");
    }

    #[test]
    fn the_focus_follows_the_node_an_action_moved_removed_or_added() {
        let mut root = plan();
        let up = Action::Up(at("/members/1"));
        root.apply(&up).expect("a move");
        assert_eq!(
            Focus::Action(Action::Up(at("/members/0"))),
            up.focus_after(&root)
        );
        let add = Action::Add {
            at: at("/members"),
            kind: kind("TASK"),
        };
        root.apply(&add).expect("an add");
        assert_eq!(Focus::Node(at("/members/2")), add.focus_after(&root));
        let last = Action::Remove(at("/members/2"));
        root.apply(&last).expect("a removal");
        assert_eq!(Focus::Node(at("/members/1")), last.focus_after(&root));
        let first = Action::Remove(at("/members/0"));
        root.apply(&first).expect("a removal");
        assert_eq!(Focus::Node(at("/members/0")), first.focus_after(&root));
        let only = Action::Remove(at("/members/0"));
        root.apply(&only).expect("a removal");
        assert_eq!(Focus::Node(Pointer::root()), only.focus_after(&root));
        let body = Action::Remove(at("/body"));
        root.apply(&body).expect("a removal");
        assert_eq!(Focus::Node(Pointer::root()), body.focus_after(&root));
    }
}
