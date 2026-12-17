// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The messages of the decision table page.

use super::Msg;

messages! {
    /// `Aggregation`
    DtAggregation = "dt-aggregation",
    /// `Count`
    DtAggregationCount = "dt-aggregation-count",
    /// `Maximum`
    DtAggregationMax = "dt-aggregation-max",
    /// `Minimum`
    DtAggregationMin = "dt-aggregation-min",
    /// `Not set`
    DtAggregationNone = "dt-aggregation-none",
    /// `Sum`
    DtAggregationSum = "dt-aggregation-sum",
    /// `A decision table edited as one plain form: inputs and outputs as columns, rows a...`
    DtCardBody = "dt-card-body",
    /// `Check`
    DtCheck = "dt-check",
    /// `Complete`
    DtComplete = "dt-complete",
    /// `Every combination of inputs matches a row, checked when the module loads.`
    DtCompleteHelp = "dt-complete-help",
    /// `An entry is required: write - to match any value.`
    DtD1 = "dt-d1",
    /// `The row name { $value } is used twice in the table.`
    DtD3 = "dt-d3",
    /// `An aggregation needs the collect hit policy.`
    DtD7 = "dt-d7",
    /// `Expression`
    DtExpression = "dt-expression",
    /// `Decision table { $name }`
    DtFormLabel = "dt-form-label",
    /// `Any`
    DtHitAny = "dt-hit-any",
    /// `Collect`
    DtHitCollect = "dt-hit-collect",
    /// `First`
    DtHitFirst = "dt-hit-first",
    /// `Hit policy`
    DtHitPolicy = "dt-hit-policy",
    /// `How the matching rows give the outputs.`
    DtHitPolicyHelp = "dt-hit-policy-help",
    /// `Priority`
    DtHitPriority = "dt-hit-priority",
    /// `Unique`
    DtHitUnique = "dt-hit-unique",
    /// `Input`
    DtInput = "dt-input",
    /// `Inputs`
    DtInputs = "dt-inputs",
    /// `No inputs yet.`
    DtInputsEmpty = "dt-inputs-empty",
    /// `Name`
    DtName = "dt-name",
    /// `Open the decision table`
    DtOpen = "dt-open",
    /// `Output`
    DtOutput = "dt-output",
    /// `Outputs`
    DtOutputs = "dt-outputs",
    /// `No outputs yet.`
    DtOutputsEmpty = "dt-outputs-empty",
    /// `The post was not one this table draws, so the first draft is shown.`
    DtRefused = "dt-refused",
    /// `Row`
    DtRow = "dt-row",
    /// `Rows`
    DtRows = "dt-rows",
    /// `No rows yet.`
    DtRowsEmpty = "dt-rows-empty",
    /// `An invented table scored by a sum, edited with plain form posts.`
    DtSubtitle = "dt-subtitle",
    /// `Decision table`
    DtTitle = "dt-title",
    /// `Type`
    DtType = "dt-type",
    /// `The table is not marked complete, so a combination no row matches gives no point...`
    DtW5 = "dt-w5",
}
