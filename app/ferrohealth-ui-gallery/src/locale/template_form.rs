// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The messages of the template form page.

use super::Msg;

messages! {
    /// `Record objects drawn against the template they conform to: each field at its pla...`
    TplCardBody = "tpl-card-body",
    /// `Check`
    TplCheck = "tpl-check",
    /// `Test compositions`
    TplCompositions = "tpl-compositions",
    /// `No compositions yet.`
    TplCompositionsEmpty = "tpl-compositions-empty",
    /// `Content`
    TplContent = "tpl-content",
    /// `Data`
    TplData = "tpl-data",
    /// `No data yet.`
    TplDataEmpty = "tpl-data-empty",
    /// `Faster after the walk to the ward.`
    TplDocFaster = "tpl-doc-faster",
    /// `Steady through the round.`
    TplDocSteady = "tpl-doc-steady",
    /// `No entries yet.`
    TplEntriesEmpty = "tpl-entries-empty",
    /// `event`
    TplEvent = "tpl-event",
    /// `Invented prototype and test record`
    TplFormLabel = "tpl-form-label",
    /// `Irregular`
    TplIrregular = "tpl-irregular",
    /// `Items`
    TplItems = "tpl-items",
    /// `No items yet.`
    TplItemsEmpty = "tpl-items-empty",
    /// `Composition`
    TplKindComposition = "tpl-kind-composition",
    /// `Element`
    TplKindElement = "tpl-kind-element",
    /// `Example`
    TplKindExample = "tpl-kind-example",
    /// `Observation`
    TplKindObservation = "tpl-kind-observation",
    /// `Quantity`
    TplKindQuantity = "tpl-kind-quantity",
    /// `Text`
    TplKindText = "tpl-kind-text",
    /// `Tree`
    TplKindTree = "tpl-kind-tree",
    /// `Magnitude`
    TplMagnitude = "tpl-magnitude",
    /// `Enter a number, such as 72.`
    TplN1 = "tpl-n1",
    /// `Note`
    TplNote = "tpl-note",
    /// `Free text, as written at the bedside.`
    TplNoteHelp = "tpl-note-help",
    /// `Open the template form`
    TplOpen = "tpl-open",
    /// `per minute`
    TplPerMinute = "tpl-per-minute",
    /// `Prototype entries`
    TplPrototype = "tpl-prototype",
    /// `Pulse`
    TplPulse = "tpl-pulse",
    /// `Enter the rate.`
    TplR1 = "tpl-r1",
    /// `A rate over 180 per minute is unusual: check it.`
    TplR2 = "tpl-r2",
    /// `Rate`
    TplRate = "tpl-rate",
    /// `Read back`
    TplReadBack = "tpl-read-back",
    /// `The JSON the form reads back`
    TplReadBackLabel = "tpl-read-back-label",
    /// `The post was not one this form draws, so the record starts again.`
    TplRefused = "tpl-refused",
    /// `Regular`
    TplRegular = "tpl-regular",
    /// `Rhythm`
    TplRhythm = "tpl-rhythm",
    /// `An entry and a composition of an invented template, drawn as nodes of the tree f...`
    TplSubtitle = "tpl-subtitle",
    /// `Template form`
    TplTitle = "tpl-title",
    /// `Units`
    TplUnits = "tpl-units",
    /// `Nothing reads back while a number does not read.`
    TplUnread = "tpl-unread",
    /// `Value`
    TplValue = "tpl-value",
    /// `No value yet.`
    TplValueEmpty = "tpl-value-empty",
    /// `Ward round`
    TplWardRound = "tpl-ward-round",
}
