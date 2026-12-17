// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The messages of the charts page.

use super::Msg;

messages! {
    /// `Activity`
    Activity = "activity",
    /// `Commits per day`
    CommitsPerDay = "commits-per-day",
    /// `Drawn as SVG on the server, scaled to the card, each with its figures for assistive...`
    DrawnSvgServerScaledCard = "drawn-svg-server-scaled-card",
    /// `2 accepted senders`
    FlowAccepted = "flow-accepted",
    /// `Degraded · answers 503`
    FlowAnswers503 = "flow-answers-503",
    /// `Bridge`
    FlowBridge = "flow-bridge",
    /// `The bridge as a flow`
    FlowBridgeAsFlow = "flow-bridge-as-flow",
    /// `The bridge as a flow, lane by lane`
    FlowBridgeLaneByLane = "flow-bridge-lane-by-lane",
    /// `AE`
    FlowBusyAe = "flow-busy-ae",
    /// `Client app`
    FlowBusyCaller = "flow-busy-caller",
    /// `Up · SMART on FHIR`
    FlowBusyCalling = "flow-busy-calling",
    /// `3 faces on · 3 of 30 callers refused · 25 of 30 upstreams up, 2 degraded, 1 unreachable.`
    FlowBusyFoot = "flow-busy-foot",
    /// `Identity service`
    FlowBusyIdentity = "flow-busy-identity",
    /// `A busy bridge as a flow`
    FlowBusyLabel = "flow-busy-label",
    /// `A busy bridge as a flow, lane by lane`
    FlowBusyList = "flow-busy-list",
    /// `Not checked yet`
    FlowBusyNotChecked = "flow-busy-not-checked",
    /// `Off · switched off`
    FlowBusyOff = "flow-busy-off",
    /// `Operator API`
    FlowBusyOperator = "flow-busy-operator",
    /// `On · /operator`
    FlowBusyOperatorOn = "flow-busy-operator-on",
    /// `Refused · 401`
    FlowBusyRefused = "flow-busy-refused",
    /// `Rejected · AE`
    FlowBusyRejected = "flow-busy-rejected",
    /// `HL7 sender`
    FlowBusySender = "flow-busy-sender",
    /// `Up · MLLP`
    FlowBusySending = "flow-busy-sending",
    /// `Degraded · slow`
    FlowBusySlow = "flow-busy-slow",
    /// `slow`
    FlowBusySlowLabel = "flow-busy-slow-label",
    /// `A busy bridge`
    FlowBusyTitle = "flow-busy-title",
    /// `Up`
    FlowBusyUp = "flow-busy-up",
    /// `Callers`
    FlowCallers = "flow-callers",
    /// `openEHR CDR`
    FlowCdr = "flow-cdr",
    /// `FerroEHR · Up`
    FlowCdrUp = "flow-cdr-up",
    /// `9 contexts · 4 OMOCL`
    FlowContexts = "flow-contexts",
    /// `FHIR facade`
    FlowFacade = "flow-facade",
    /// `On · /fhir`
    FlowFacadeOn = "flow-facade-on",
    /// `Faces`
    FlowFaces = "flow-faces",
    /// `FHIR clients`
    FlowFhirClients = "flow-fhir-clients",
    /// `2 faces on · 1 of 2 upstreams up, 1 degraded.`
    FlowFootProblems = "flow-foot-problems",
    /// `2 faces on · 2 of 2 upstreams up.`
    FlowFootSteady = "flow-foot-steady",
    /// `HL7 v2`
    FlowHl7 = "flow-hl7",
    /// `Off`
    FlowHl7Off = "flow-hl7-off",
    /// `On · MLLP :2575`
    FlowHl7On = "flow-hl7-on",
    /// `HL7 v2 senders`
    FlowHl7Senders = "flow-hl7-senders",
    /// `Mapping set`
    FlowMappingSet = "flow-mapping-set",
    /// `No answer · 3 attempts`
    FlowNoAnswer = "flow-no-answer",
    /// `no answer`
    FlowNoAnswerLabel = "flow-no-answer-label",
    /// `it answers slowly or with an error`
    FlowRuleDegraded = "flow-rule-degraded",
    /// `Colour and line both say the state, and only a degraded or unreachable edge carries a label. A card opens its page.`
    FlowRuleNote = "flow-rule-note",
    /// `the face is not configured to run`
    FlowRuleOff = "flow-rule-off",
    /// `it does not answer`
    FlowRuleUnreachable = "flow-rule-unreachable",
    /// `it answers`
    FlowRuleUp = "flow-rule-up",
    /// `SMART App Launch`
    FlowSmart = "flow-smart",
    /// `Terminology server`
    FlowTerm = "flow-term",
    /// `FerroTERM · Up`
    FlowTermUp = "flow-term-up",
    /// `Flow`
    FlowTitle = "flow-title",
    /// `Flow with problem edges`
    FlowTitleProblems = "flow-title-problems",
    /// `Upstreams`
    FlowUpstreams = "flow-upstreams",
    /// `Fri`
    Fri = "fri",
    /// `Line chart`
    LineChart = "line-chart",
    /// `Line chart with eight series`
    LineChartMany = "line-chart-many",
    /// `Lane { $index }`
    ManyLane = "many-lane",
    /// `Requests per lane`
    ManySeriesLabel = "many-series-label",
    /// `Eight synthetic lanes over twelve days, each under 0.001 requests a second.`
    ManySeriesSummary = "many-series-summary",
    /// `Mon`
    Mon = "mon",
    /// `48 synthetic commits over 30 days, most on day 21.`
    N48SyntheticCommitsOver30 = "n-48-synthetic-commits-over-30",
    /// `Oct 18`
    Oct18 = "oct-18",
    /// `Oct 8`
    Oct8 = "oct-8",
    /// `10:15`
    Plan1015 = "plan-10-15",
    /// `abandoned`
    PlanAbandoned = "plan-abandoned",
    /// `Admission`
    PlanAdmission = "plan-admission",
    /// `Admission steps`
    PlanAdmissionSteps = "plan-admission-steps",
    /// `after 30 min`
    PlanAfter30 = "plan-after-30",
    /// `30 min after the fluids end`
    PlanAfterFluids = "plan-after-fluids",
    /// `Ask about allergies`
    PlanAllergies = "plan-allergies",
    /// `Give antibiotics`
    PlanAntibiotics = "plan-antibiotics",
    /// `the patient arrives on the ward`
    PlanArrives = "plan-arrives",
    /// `Place an arterial line`
    PlanArterial = "plan-arterial",
    /// `08:00 each day`
    PlanAt0800 = "plan-at-0800",
    /// `the bed request fails`
    PlanBedRefused = "plan-bed-refused",
    /// `the bed round`
    PlanBedRound = "plan-bed-round",
    /// `Recheck blood pressure`
    PlanBloodPressure = "plan-blood-pressure",
    /// `Ward round bloods`
    PlanBloods = "plan-bloods",
    /// `Fluid bolus`
    PlanBolus = "plan-bolus",
    /// `Book a bed`
    PlanBookBed = "plan-book-bed",
    /// `First-hour bundle`
    PlanBundle = "plan-bundle",
    /// `cancelled`
    PlanCancelled = "plan-cancelled",
    /// `Urine catheter`
    PlanCatheter = "plan-catheter",
    /// `completed`
    PlanCompleted = "plan-completed",
    /// `Draw blood cultures`
    PlanCultures = "plan-cultures",
    /// `day 3 at 08:00`
    PlanDay3 = "plan-day-3",
    /// `Escalate to intensive care`
    PlanEscalate = "plan-escalate",
    /// `every 15 min, 4 times`
    PlanEvery15 = "plan-every-15",
    /// `every 4 h`
    PlanEvery4H = "plan-every-4-h",
    /// `Fluid steps`
    PlanFluidSteps = "plan-fluid-steps",
    /// `Fluid resuscitation`
    PlanFluids = "plan-fluids",
    /// `Further care`
    PlanFurtherCare = "plan-further-care",
    /// `Give 30 ml/kg crystalloid`
    PlanGiveFluids = "plan-give-fluids",
    /// `The admission work plan`
    PlanGraphLabel = "plan-graph-label",
    /// `The admission work plan, plan by plan`
    PlanGraphList = "plan-graph-list",
    /// `Plan graph`
    PlanGraphTitle = "plan-graph-title",
    /// `Hand off to the ward`
    PlanHandOff = "plan-hand-off",
    /// `Initial checks`
    PlanInitialChecks = "plan-initial-checks",
    /// `Label the specimens`
    PlanLabels = "plan-labels",
    /// `Measure lactate`
    PlanLactate = "plan-lactate",
    /// `lactate ≥ 4 mmol/L`
    PlanLactateHigh = "plan-lactate-high",
    /// `lactate < 4 mmol/L`
    PlanLactateLow = "plan-lactate-low",
    /// `Lactate result`
    PlanLactateResult = "plan-lactate-result",
    /// `sepsis is likely`
    PlanLikely = "plan-likely",
    /// `notify the owner`
    PlanNotify = "plan-notify",
    /// `Nursing care`
    PlanNursing = "plan-nursing",
    /// `Observation round`
    PlanObservation = "plan-observation",
    /// `otherwise`
    PlanOtherwise = "plan-otherwise",
    /// `Urine output chart`
    PlanOutput = "plan-output",
    /// `Sepsis pathway`
    PlanPathway = "plan-pathway",
    /// `Pathway steps`
    PlanPathwaySteps = "plan-pathway-steps",
    /// `one per tube`
    PlanPerTube = "plan-per-tube",
    /// `Reassess the patient`
    PlanReassess = "plan-reassess",
    /// `every 3 h, at most 4 times`
    PlanReassessRepeat = "plan-reassess-repeat",
    /// `Repeat lactate`
    PlanRepeatLactate = "plan-repeat-lactate",
    /// `Screen again in 1 h`
    PlanRescreen = "plan-rescreen",
    /// `a performer could not do it, or a timeout gave up`
    PlanRuleAbandoned = "plan-rule-abandoned",
    /// `it is offered to performers`
    PlanRuleAvailable = "plan-rule-available",
    /// `it was not needed`
    PlanRuleCancelled = "plan-rule-cancelled",
    /// `the work was done`
    PlanRuleCompleted = "plan-rule-completed",
    /// `it was recorded in error and counts as no outcome`
    PlanRuleEnteredInError = "plan-rule-entered-in-error",
    /// `a failure stopped it`
    PlanRuleFailed = "plan-rule-failed",
    /// `the choice took another branch, so it has no execution`
    PlanRuleNotReached = "plan-rule-not-reached",
    /// `A task opens its definition, and a sub-plan or a hand-off opens the plan it name...`
    PlanRuleNote = "plan-rule-note",
    /// `its start conditions do not hold yet`
    PlanRulePlanned = "plan-rule-planned",
    /// `started work is paused`
    PlanRuleSuspended = "plan-rule-suspended",
    /// `the work has started`
    PlanRuleUnderway = "plan-rule-underway",
    /// `The sepsis pathway, running`
    PlanRunLabel = "plan-run-label",
    /// `The sepsis pathway, running, step by step`
    PlanRunList = "plan-run-list",
    /// `Plan graph, running`
    PlanRunTitle = "plan-run-title",
    /// `Sepsis screen`
    PlanScreen = "plan-screen",
    /// `Sepsis likely?`
    PlanSepsisLikely = "plan-sepsis-likely",
    /// `the patient is stable`
    PlanStable = "plan-stable",
    /// `Start fluid resuscitation`
    PlanStartFluids = "plan-start-fluids",
    /// `the start`
    PlanTheStart = "plan-the-start",
    /// `Vital signs`
    PlanVitalSigns = "plan-vital-signs",
    /// `Record vital signs`
    PlanVitals = "plan-vitals",
    /// `Ward care`
    PlanWard = "plan-ward",
    /// `Ward steps`
    PlanWardSteps = "plan-ward-steps",
    /// `1 h after it is reached`
    PlanWithin1H = "plan-within-1-h",
    /// `15 min after it is reached`
    PlanWithin15 = "plan-within-15",
    /// `Chest X-ray`
    PlanXray = "plan-xray",
    /// `Reads`
    Reads = "reads",
    /// `Refusals`
    Refusals = "refusals",
    /// `Requests per day`
    RequestsPerDay = "requests-per-day",
    /// `Rows written per table`
    RunBarlistLabel = "run-barlist-label",
    /// `Of 860 compositions read: 812 written, 48 skipped, 0 refused.`
    RunCleanSentence = "run-clean-sentence",
    /// `compositions read`
    RunCompositionsRead = "run-compositions-read",
    /// `Refused`
    RunRefused = "run-refused",
    /// `Run report`
    RunReport = "run-report",
    /// `Run report with nothing refused`
    RunReportClean = "run-report-clean",
    /// `Run report with a tiny part`
    RunReportTiny = "run-report-tiny",
    /// `Rows per table`
    RunRowsPerTable = "run-rows-per-table",
    /// `Of 1,240 compositions read: 1,180 written, 52 skipped, 8 refused.`
    RunSentence = "run-sentence",
    /// `Skipped`
    RunSkipped = "run-skipped",
    /// `Of 2,000,003 compositions read: 2,000,000 written, 0 skipped, 3 refused.`
    RunTinySentence = "run-tiny-sentence",
    /// `Written`
    RunWritten = "run-written",
    /// `Sat`
    Sat = "sat",
    /// `Score at a threshold`
    ScoreAtThreshold = "score-at-threshold",
    /// `Birth date: same`
    ScoreBirthDate = "score-birth-date",
    /// `Score breakdown`
    ScoreBreakdown = "score-breakdown",
    /// `Score in a table cell`
    ScoreCells = "score-cells",
    /// `Certain`
    ScoreCertain = "score-certain",
    /// `Score with close thresholds`
    ScoreClose = "score-close",
    /// `exact match`
    ScoreExact = "score-exact",
    /// `Exact`
    ScoreExactBand = "score-exact-band",
    /// `Family name: close match`
    ScoreFamilyName = "score-family-name",
    /// `Given name: different`
    ScoreGivenName = "score-given-name",
    /// `Jaro-Winkler 0.41`
    ScoreJaroFar = "score-jaro-far",
    /// `Jaro-Winkler 0.94`
    ScoreJaroNear = "score-jaro-near",
    /// `Field: Datenschutzgrundverordnungskonformitätsprüfung`
    ScoreLongField = "score-long-field",
    /// `missing on one side`
    ScoreMissing = "score-missing",
    /// `Possible`
    ScorePossible = "score-possible",
    /// `Postal code: no value`
    ScorePostalCode = "score-postal-code",
    /// `Probable`
    ScoreProbable = "score-probable",
    /// `Sex: same`
    ScoreSex = "score-sex",
    /// `Sep 19`
    Sep19 = "sep-19",
    /// `Sep 28`
    Sep28 = "sep-28",
    /// `Sun`
    Sun = "sun",
    /// `Three synthetic series over a week: reads rise to 48 on Friday, writes stay near 12,...`
    ThreeSyntheticSeriesOverWeek = "three-synthetic-series-over-week",
    /// `Thu`
    Thu = "thu",
    /// `Tue`
    Tue = "tue",
    /// `Wed`
    Wed = "wed",
    /// `Writes`
    Writes = "writes",
}
