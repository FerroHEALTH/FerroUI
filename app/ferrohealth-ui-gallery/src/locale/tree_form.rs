// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The messages of the tree form page.

use super::Msg;

messages! {
    /// `Body`
    TfBody = "tf-body",
    /// `No body yet.`
    TfBodyEmpty = "tf-body-empty",
    /// `A work plan edited as nested forms: its parts added, moved and removed with plai...`
    TfCardBody = "tf-card-body",
    /// `Check`
    TfCheck = "tf-check",
    /// `Condition`
    TfCondition = "tf-condition",
    /// `An id is required.`
    TfD1 = "tf-d1",
    /// `The id { $value } is used twice in the work plan.`
    TfD3 = "tf-d3",
    /// `Description`
    TfDescription = "tf-description",
    /// `Note the breathing rate.`
    TfDocBreathing = "tf-doc-breathing",
    /// `Invented for the gallery: the checks of a ward round.`
    TfDocDescription = "tf-doc-description",
    /// `Hand the notes over to the next ward.`
    TfDocHandOver = "tf-doc-hand-over",
    /// `Admission ward round`
    TfDocName = "tf-doc-name",
    /// `Note how the night went.`
    TfDocNight = "tf-doc-night",
    /// `Count the pulse for a full minute.`
    TfDocPulse = "tf-doc-pulse",
    /// `Book the transport home.`
    TfDocTransport = "tf-doc-transport",
    /// `Expected duration`
    TfDuration = "tf-duration",
    /// `Exit`
    TfExit = "tf-exit",
    /// `The plan ends when its body ends.`
    TfExitEmpty = "tf-exit-empty",
    /// `Invented work plan`
    TfFormLabel = "tf-form-label",
    /// `Id`
    TfId = "tf-id",
    /// `Unique within the work plan.`
    TfIdHelp = "tf-id-help",
    /// `Instructions`
    TfInstructions = "tf-instructions",
    /// `Exit condition`
    TfKindExit = "tf-kind-exit",
    /// `Task group`
    TfKindGroup = "tf-kind-group",
    /// `Task`
    TfKindTask = "tf-kind-task",
    /// `Task plan`
    TfKindTaskPlan = "tf-kind-task-plan",
    /// `Work plan`
    TfKindWorkPlan = "tf-kind-work-plan",
    /// `Members`
    TfMembers = "tf-members",
    /// `No members yet.`
    TfMembersEmpty = "tf-members-empty",
    /// `Name`
    TfName = "tf-name",
    /// `Open the tree form`
    TfOpen = "tf-open",
    /// `Ordering`
    TfOrdering = "tf-ordering",
    /// `At the same time`
    TfParallel = "tf-parallel",
    /// `Task plans`
    TfPlans = "tf-plans",
    /// `No task plans yet.`
    TfPlansEmpty = "tf-plans-empty",
    /// `The post was not one this form draws, so the work plan starts again.`
    TfRefused = "tf-refused",
    /// `Required`
    TfRequired = "tf-required",
    /// `The group fails when this task does not complete.`
    TfRequiredHelp = "tf-required-help",
    /// `In order`
    TfSequential = "tf-sequential",
    /// `A nested, repeating document as one plain form, with each finding on its place`
    TfSubtitle = "tf-subtitle",
    /// `Tree form`
    TfTitle = "tf-title",
    /// `A group of one member adds nothing.`
    TfW2 = "tf-w2",
    /// `The work plan names no timeline origin, so its timeline starts when it is activa...`
    TfW9 = "tf-w9",
}
