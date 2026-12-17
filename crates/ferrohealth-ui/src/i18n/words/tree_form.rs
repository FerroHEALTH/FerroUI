// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The library's words of the tree form.

use crate::i18n::Text;

texts! {
    /// The Add of a section that admits one kind: `$kind` the kind.
    TreeFormAdd = "tree-form-add",
    /// The Add of a section that admits several kinds: `$label` the
    /// section's name.
    TreeFormAddTo = "tree-form-add-to",
    /// The name of a node's Move down: `$label` the node's name.
    TreeFormDown = "tree-form-down",
    /// The title of the list of findings at the top: `$count` how many.
    TreeFormFindings = "tree-form-findings",
    /// A node's name: `$kind` its kind, `$title` its own name.
    TreeFormNode = "tree-form-node",
    /// The option of a choice that sets no value.
    TreeFormNone = "tree-form-none",
    /// The name of a node's Remove: `$label` the node's name.
    TreeFormRemove = "tree-form-remove",
    /// The name of a node's Move up: `$label` the node's name.
    TreeFormUp = "tree-form-up",
}
