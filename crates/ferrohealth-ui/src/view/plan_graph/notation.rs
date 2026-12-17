// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The plan graph's notation: the icon, the word and the place of each
//! kind, state, badge and event, the tags and lines a node says, and the
//! rule that explains them. The drawing, the list twin and a node's
//! accessible name all read them here, so the three say the same.

use crate::html::Html;
use crate::i18n::{Locale, Text, Word, tr, tr_with};
use crate::icon::{Glyph, icon};
use crate::tone::Tone;
use crate::view::flow::sample;

use super::{
    Badge, BadgeRole, ChoiceKind, EventKind, JoinKind, NodeKind, PlanNode, RepeatKind, RunState,
    StateRule,
};

impl NodeKind {
    /// The kind's word in the page's locale, such as "Parallel".
    #[must_use]
    pub fn word(self, locale: &Locale) -> Word {
        tr(
            locale,
            match self {
                Self::Sequential => Text::PlanGraphSequential,
                Self::Parallel => Text::PlanGraphParallel,
                Self::Choice => Text::PlanGraphChoice,
                Self::Branch => Text::PlanGraphBranch,
                Self::Task => Text::PlanGraphTask,
                Self::DecisionTask => Text::PlanGraphDecisionTask,
                Self::SubPlan => Text::PlanGraphSubPlan,
                Self::HandOff => Text::PlanGraphHandOff,
                Self::ExternalRequest => Text::PlanGraphExternalRequest,
                Self::SystemRequest => Text::PlanGraphSystemRequest,
            },
        )
    }

    /// The icon before a step's kind; a group or a branch has none.
    #[must_use]
    pub const fn glyph(self) -> Option<Glyph> {
        match self {
            Self::Sequential | Self::Parallel | Self::Choice | Self::Branch => None,
            Self::Task => Some(Glyph::USER),
            Self::DecisionTask => Some(Glyph::SQUARE_CHECK),
            Self::SubPlan => Some(Glyph::SQUARE_PLUS),
            Self::HandOff => Some(Glyph::ARROW_RIGHT),
            Self::ExternalRequest => Some(Glyph::MAIL),
            Self::SystemRequest => Some(Glyph::COG),
        }
    }

    /// Whether a node of this kind is a group that holds other nodes.
    #[must_use]
    pub const fn is_group(self) -> bool {
        matches!(
            self,
            Self::Sequential | Self::Parallel | Self::Choice | Self::Branch
        )
    }

    /// Whether a group of this kind sets its children side by side; the
    /// others stack them in order.
    pub(super) const fn side_by_side(self) -> bool {
        matches!(self, Self::Parallel | Self::Choice)
    }
}

impl RunState {
    /// The state's word in the page's locale, such as "Underway".
    #[must_use]
    pub fn word(self, locale: &Locale) -> Word {
        tr(
            locale,
            match self {
                Self::Planned => Text::PlanGraphStatePlanned,
                Self::Available => Text::PlanGraphStateAvailable,
                Self::Underway => Text::PlanGraphStateUnderway,
                Self::Suspended => Text::PlanGraphStateSuspended,
                Self::Completed => Text::PlanGraphStateCompleted,
                Self::Cancelled => Text::PlanGraphStateCancelled,
                Self::Abandoned => Text::PlanGraphStateAbandoned,
                Self::Failed => Text::PlanGraphStateFailed,
                Self::EnteredInError => Text::PlanGraphStateEnteredInError,
                Self::NotReached => Text::PlanGraphStateNotReached,
            },
        )
    }

    /// The state's icon; "not reached" has none.
    #[must_use]
    pub const fn glyph(self) -> Option<Glyph> {
        match self {
            Self::Planned => Some(Glyph::CIRCLE),
            Self::Available => Some(Glyph::PLAY),
            Self::Underway => Some(Glyph::CONTRAST),
            Self::Suspended => Some(Glyph::PAUSE),
            Self::Completed => Some(Glyph::CHECK),
            Self::Cancelled => Some(Glyph::BAN),
            Self::Abandoned => Some(Glyph::FLAG),
            Self::Failed => Some(Glyph::CIRCLE_ALERT),
            Self::EnteredInError => Some(Glyph::DELETE),
            Self::NotReached => None,
        }
    }

    /// The tone the state's edge and icon are drawn in, which repeats its
    /// edge, its icon and its word and never stands for them.
    #[must_use]
    pub const fn tone(self) -> Tone {
        match self {
            Self::Available => Tone::Info,
            Self::Underway | Self::Abandoned => Tone::Warn,
            Self::Completed => Tone::Ok,
            Self::Failed => Tone::Bad,
            Self::Planned
            | Self::Suspended
            | Self::Cancelled
            | Self::EnteredInError
            | Self::NotReached => Tone::Neutral,
        }
    }

    /// The class that sets the state's edge.
    pub(super) const fn class(self) -> &'static str {
        match self {
            Self::Planned => "is-planned",
            Self::Available => "is-available",
            Self::Underway => "is-underway",
            Self::Suspended => "is-suspended",
            Self::Completed => "is-completed",
            Self::Cancelled => "is-cancelled",
            Self::Abandoned => "is-abandoned",
            Self::Failed => "is-failed",
            Self::EnteredInError => "is-entered-in-error",
            Self::NotReached => "is-not-reached",
        }
    }
}

/// Returns the mark of `state` in HTML, its icon and its word in its tone,
/// as the list twin and the rule draw it.
pub(super) fn run_mark(locale: &Locale, state: RunState) -> Html {
    Html::raw(format!(
        "<span class=\"fui-plangraph-run {} {}\">{}{}</span>",
        state.class(),
        state.tone().class(),
        state
            .glyph()
            .map(|glyph| icon(glyph, "14"))
            .unwrap_or_default(),
        state.word(locale)
    ))
}

impl EventKind {
    /// The event's word in the page's locale, such as "notification".
    fn word(self, locale: &Locale) -> Word {
        tr(
            locale,
            match self {
                Self::Timeline => Text::PlanGraphEventTimeline,
                Self::Clock => Text::PlanGraphEventClock,
                Self::Duration => Text::PlanGraphEventDuration,
                Self::RelatedTiming => Text::PlanGraphEventRelatedTiming,
                Self::Appointment => Text::PlanGraphEventAppointment,
                Self::StateTrigger => Text::PlanGraphEventStateTrigger,
                Self::Notification => Text::PlanGraphEventNotification,
                Self::ItemEvent => Text::PlanGraphEventItemEvent,
            },
        )
    }

    /// The icon a badge that waits for the event draws.
    const fn glyph(self) -> Glyph {
        match self {
            Self::Timeline => Glyph::MILESTONE,
            Self::Clock => Glyph::CLOCK,
            Self::Duration => Glyph::HOURGLASS,
            Self::RelatedTiming => Glyph::LINK,
            Self::Appointment => Glyph::CALENDAR,
            Self::StateTrigger => Glyph::ZAP,
            Self::Notification => Glyph::BELL,
            Self::ItemEvent => Glyph::WORKFLOW,
        }
    }

    /// Every event kind with what it means, in the rule's order.
    const ALL: [(Self, Text); 8] = [
        (Self::Timeline, Text::PlanGraphRuleEventTimeline),
        (Self::Clock, Text::PlanGraphRuleEventClock),
        (Self::Duration, Text::PlanGraphRuleEventDuration),
        (Self::RelatedTiming, Text::PlanGraphRuleEventRelatedTiming),
        (Self::Appointment, Text::PlanGraphRuleEventAppointment),
        (Self::StateTrigger, Text::PlanGraphRuleEventStateTrigger),
        (Self::Notification, Text::PlanGraphRuleEventNotification),
        (Self::ItemEvent, Text::PlanGraphRuleEventItemEvent),
    ];
}

/// Where a badge sits on its box's edge.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum Edge {
    /// The top edge's left end.
    TopLeft,
    /// The top edge's middle.
    TopMiddle,
    /// The top edge's right end.
    TopRight,
    /// The bottom edge, from the left.
    Bottom,
}

impl BadgeRole {
    /// Where a badge of this role sits.
    pub(super) const fn edge(self) -> Edge {
        match self {
            Self::Start => Edge::TopLeft,
            Self::Confirm => Edge::TopMiddle,
            Self::Due { .. } => Edge::TopRight,
            Self::Exit { .. } | Self::Timeout => Edge::Bottom,
        }
    }

    /// The icon of a badge of this role that waits for no event.
    const fn glyph(self) -> Glyph {
        match self {
            Self::Start => Glyph::LIST_CHECKS,
            Self::Due { .. } => Glyph::ALARM_CLOCK,
            Self::Confirm => Glyph::HAND,
            Self::Exit { .. } => Glyph::X,
            Self::Timeout => Glyph::TIMER_OFF,
        }
    }

    /// The classes of a badge of this role.
    pub(super) const fn class(self) -> &'static str {
        match self {
            Self::Start => "is-start",
            Self::Due { overdue: false } => "is-due",
            Self::Due { overdue: true } => "is-due is-overdue",
            Self::Confirm => "is-confirm",
            Self::Exit { interrupting: true } => "is-exit is-interrupting",
            Self::Exit {
                interrupting: false,
            } => "is-exit",
            Self::Timeout => "is-timeout",
        }
    }
}

impl Badge {
    /// The icon the badge draws: its event's, or its role's.
    pub(super) const fn glyph(&self) -> Glyph {
        match self.event {
            Some(event) => event.glyph(),
            None => self.role.glyph(),
        }
    }

    /// What the badge says as a line: its role, its text and its event,
    /// its outcome, and whether it is overdue.
    fn line(&self, locale: &Locale) -> String {
        let text: String = match self.event {
            Some(event) => tr_with(
                locale,
                Text::PlanGraphBadgeEvent,
                &[
                    ("text", self.text.as_str().into()),
                    ("event", event.word(locale).into()),
                ],
            )
            .into(),
            None => self.text.clone(),
        };
        let role = match self.role {
            BadgeRole::Start => Text::PlanGraphBadgeStart,
            BadgeRole::Due { .. } => Text::PlanGraphBadgeDue,
            BadgeRole::Confirm => Text::PlanGraphBadgeConfirm,
            BadgeRole::Exit { interrupting: true } => Text::PlanGraphBadgeExitInterrupting,
            BadgeRole::Exit {
                interrupting: false,
            } => Text::PlanGraphBadgeExit,
            BadgeRole::Timeout => Text::PlanGraphBadgeTimeout,
        };
        let mut line: String = tr_with(locale, role, &[("text", text.into())]).into();
        if let Some(outcome) = &self.outcome {
            line = tr_with(
                locale,
                Text::PlanGraphBadgeOutcome,
                &[("line", line.into()), ("outcome", outcome.as_str().into())],
            )
            .into();
        }
        if self.role == (BadgeRole::Due { overdue: true }) {
            line = tr_with(locale, Text::PlanGraphOverdue, &[("line", line.into())]).into();
        }
        line
    }
}

/// How a line of a node is drawn.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum Emphasis {
    /// A quiet line.
    Quiet,
    /// A line about a move that waits for a person: a proposal or a hold.
    Pending,
    /// A due line past its time, in the bad tone.
    Overdue,
}

impl Emphasis {
    /// The class the line takes beside its own.
    pub(super) const fn class(self) -> &'static str {
        match self {
            Self::Quiet => "",
            Self::Pending => " is-pending",
            Self::Overdue => " is-overdue",
        }
    }
}

/// One line a node says under its name, with its icon.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) struct Note {
    /// The icon before it.
    pub(super) glyph: Option<Glyph>,
    /// What it says.
    pub(super) text: String,
    /// How it is drawn.
    pub(super) emphasis: Emphasis,
}

/// The tags of `node`, in order: optional, discretionary, its join, how it
/// chooses and whether a person may override it.
pub(super) fn tags(locale: &Locale, node: &PlanNode) -> Vec<Word> {
    let mut tags = Vec::new();
    if !node.required {
        tags.push(tr(locale, Text::PlanGraphOptional));
    }
    if node.discretionary {
        tags.push(tr(locale, Text::PlanGraphDiscretionary));
    }
    if let Some(join) = node.join {
        tags.push(match join {
            JoinKind::All => tr(locale, Text::PlanGraphJoinAll),
            JoinKind::Any => tr(locale, Text::PlanGraphJoinAny),
            JoinKind::Count(count) => {
                let members = node.children.iter().filter(|c| !c.discretionary).count();
                tr_with(
                    locale,
                    Text::PlanGraphJoinCount,
                    &[("count", count.into()), ("of", members.into())],
                )
            }
        });
    }
    if let Some(choice) = node.choice {
        tags.push(tr(
            locale,
            match choice.kind {
                ChoiceKind::Condition => Text::PlanGraphChoiceCondition,
                ChoiceKind::Value => Text::PlanGraphChoiceValue,
                ChoiceKind::Event => Text::PlanGraphChoiceEvent,
                ChoiceKind::Performer => Text::PlanGraphChoicePerformer,
            },
        ));
        if choice.overridable {
            tags.push(tr(locale, Text::PlanGraphOverride));
        }
    }
    tags
}

/// The lines of `node` under its name, in order: a proposal, a hold, the
/// member it serves, its repeat and its badges.
pub(super) fn notes(locale: &Locale, node: &PlanNode) -> Vec<Note> {
    let marked = |glyph, text: Word, emphasis| Note {
        glyph: Some(glyph),
        text: text.into(),
        emphasis,
    };
    let mut notes = Vec::new();
    if node.proposed {
        notes.push(marked(
            Glyph::HAND,
            tr(locale, Text::PlanGraphProposed),
            Emphasis::Pending,
        ));
    }
    if let Some(hold) = &node.hold {
        let held = match &hold.until {
            Some(until) => tr_with(
                locale,
                Text::PlanGraphHeldUntil,
                &[("time", until.as_str().into())],
            ),
            None => tr(locale, Text::PlanGraphHeld),
        };
        notes.push(marked(Glyph::LOCK, held, Emphasis::Pending));
    }
    if let Some(member) = node.member {
        notes.push(marked(
            Glyph::USERS,
            tr_with(
                locale,
                Text::PlanGraphMember,
                &[("place", member.place.into()), ("of", member.of.into())],
            ),
            Emphasis::Quiet,
        ));
    }
    if let Some(repeat) = &node.repeat {
        let (glyph, text, counted) = match repeat.kind {
            RepeatKind::Iterations => (
                Glyph::REFRESH_CW,
                Text::PlanGraphIterations,
                Text::PlanGraphPass,
            ),
            RepeatKind::Instances => (
                Glyph::LAYERS,
                Text::PlanGraphInstances,
                Text::PlanGraphInstanceCount,
            ),
        };
        let mut line = tr_with(locale, text, &[("rule", repeat.rule.as_str().into())]);
        if let Some(count) = repeat.count {
            line = tr_with(
                locale,
                counted,
                &[("line", line.into()), ("count", count.into())],
            );
        }
        notes.push(marked(glyph, line, Emphasis::Quiet));
    }
    notes.extend(node.badges.iter().map(|badge| Note {
        glyph: Some(badge.glyph()),
        text: badge.line(locale),
        emphasis: if badge.role == (BadgeRole::Due { overdue: true }) {
            Emphasis::Overdue
        } else {
            Emphasis::Quiet
        },
    }));
    notes
}

/// The groups and edges of the rule, each with its sample: the arrow of a
/// sequence, the double bars of a parallel group, the diamond of a choice,
/// a discretionary item's dashed edge and the two references.
fn rule_groups(locale: &Locale) -> Html {
    [
        (
            NodeKind::Sequential.word(locale),
            "<path d=\"M1 5 H21\" class=\"fui-plangraph-step\"></path><path d=\"M20 2 L25 5 L20 8 Z\" class=\"fui-plangraph-head\"></path>",
            Text::PlanGraphRuleSequential,
        ),
        (
            NodeKind::Parallel.word(locale),
            "<path d=\"M1 3 H25\" class=\"fui-plangraph-bar is-parallel\"></path><path d=\"M1 7 H25\" class=\"fui-plangraph-bar is-parallel\"></path>",
            Text::PlanGraphRuleParallel,
        ),
        (
            NodeKind::Choice.word(locale),
            "<path d=\"M1 5 H25\" class=\"fui-plangraph-bar\"></path><path d=\"M13 1 L17 5 L13 9 L9 5 Z\" class=\"fui-plangraph-decision\"></path>",
            Text::PlanGraphRuleChoice,
        ),
        (
            tr(locale, Text::PlanGraphDiscretionary),
            "<path d=\"M1 5 H25\" class=\"fui-plangraph-step is-discretionary\"></path>",
            Text::PlanGraphRuleDiscretionary,
        ),
        (
            NodeKind::SubPlan.word(locale),
            "<path d=\"M1 5 H20\" class=\"fui-plangraph-ref\"></path><path d=\"M19 1.5 L25 5 L19 8.5 Z\" class=\"fui-plangraph-ref-head\"></path>",
            Text::PlanGraphRuleSubPlan,
        ),
        (
            NodeKind::HandOff.word(locale),
            "<path d=\"M1 5 H20\" class=\"fui-plangraph-ref is-hand-off\"></path><path d=\"M19 1.5 L25 5 L19 8.5 Z\" class=\"fui-plangraph-ref-head\"></path>",
            Text::PlanGraphRuleHandOff,
        ),
    ]
    .into_iter()
    .map(|(word, drawing, meaning)| {
        Html::raw(format!(
            "<li>{}<span><strong>{word}</strong>: {}</span></li>",
            sample(drawing),
            tr(locale, meaning)
        ))
    })
    .collect()
}

/// The kinds of step of the rule, each with its icon.
fn rule_steps(locale: &Locale) -> Html {
    [
        (NodeKind::Task, Text::PlanGraphRuleTask),
        (NodeKind::DecisionTask, Text::PlanGraphRuleDecisionTask),
        (NodeKind::SubPlan, Text::PlanGraphRuleSubPlanBox),
        (NodeKind::HandOff, Text::PlanGraphRuleHandOffStep),
        (
            NodeKind::ExternalRequest,
            Text::PlanGraphRuleExternalRequest,
        ),
        (NodeKind::SystemRequest, Text::PlanGraphRuleSystemRequest),
    ]
    .into_iter()
    .map(|(kind, meaning)| {
        Html::raw(format!(
            "<li>{}<span><strong>{}</strong>: {}</span></li>",
            kind.glyph()
                .map(|glyph| icon(glyph, "16"))
                .unwrap_or_default(),
            kind.word(locale),
            tr(locale, meaning)
        ))
    })
    .collect()
}

/// The badges of the rule, each with a sample of its place on a box's
/// edge and its icon.
fn rule_badges(locale: &Locale) -> Html {
    [
        (BadgeRole::Start, "6", "2", Text::PlanGraphRuleStart),
        (BadgeRole::Confirm, "13", "2", Text::PlanGraphRuleConfirm),
        (
            BadgeRole::Due { overdue: false },
            "20",
            "2",
            Text::PlanGraphRuleDue,
        ),
        (
            BadgeRole::Exit { interrupting: true },
            "6",
            "8",
            Text::PlanGraphRuleExit,
        ),
        (BadgeRole::Timeout, "6", "8", Text::PlanGraphRuleTimeout),
    ]
    .into_iter()
    .map(|(role, x, y, meaning)| {
        Html::raw(format!(
            "<li>{}{}<span>{}</span></li>",
            sample(&format!(
                "<rect x=\"2\" y=\"2\" width=\"22\" height=\"6\" rx=\"1.5\" class=\"fui-plangraph-sample-box\"></rect><circle cx=\"{x}\" cy=\"{y}\" r=\"2.5\" class=\"fui-plangraph-badge {}\"></circle>",
                role.class()
            )),
            icon(role.glyph(), "16"),
            tr(locale, meaning)
        ))
    })
    .collect()
}

/// The events of the rule, each with its icon.
fn rule_events(locale: &Locale) -> Html {
    EventKind::ALL
        .into_iter()
        .map(|(event, meaning)| {
            Html::raw(format!(
                "<li>{}<span><strong>{}</strong>: {}</span></li>",
                icon(event.glyph(), "16"),
                event.word(locale),
                tr(locale, meaning)
            ))
        })
        .collect()
}

/// The other marks of the rule: the repeats, optional, a proposal, a hold
/// and a group member, each with its icon.
fn rule_marks(locale: &Locale) -> Html {
    [
        (Some(Glyph::REFRESH_CW), Text::PlanGraphRuleIterations),
        (Some(Glyph::LAYERS), Text::PlanGraphRuleInstances),
        (None, Text::PlanGraphRuleOptional),
        (Some(Glyph::HAND), Text::PlanGraphRuleProposed),
        (Some(Glyph::LOCK), Text::PlanGraphRuleHeld),
        (Some(Glyph::USERS), Text::PlanGraphRuleMember),
    ]
    .into_iter()
    .map(|(glyph, meaning)| {
        Html::raw(format!(
            "<li>{}<span>{}</span></li>",
            glyph.map(|glyph| icon(glyph, "16")).unwrap_or_default(),
            tr(locale, meaning)
        ))
    })
    .collect()
}

/// The sections of the rule, each a heading and its items: the groups and
/// edges, the steps, the badges, the events, the other marks, and the
/// console's `states`.
pub(super) fn rule_sections(locale: &Locale, states: &[StateRule]) -> Vec<(Text, Html)> {
    let states = states
        .iter()
        .map(|rule| {
            Html::raw(format!(
                "<li><span>{}: {}</span></li>",
                run_mark(locale, rule.state),
                Html::text(&rule.meaning)
            ))
        })
        .collect();
    vec![
        (Text::PlanGraphRuleGroupsHead, rule_groups(locale)),
        (Text::PlanGraphRuleStepsHead, rule_steps(locale)),
        (Text::PlanGraphRuleBadgesHead, rule_badges(locale)),
        (Text::PlanGraphRuleEventsHead, rule_events(locale)),
        (Text::PlanGraphRuleMarksHead, rule_marks(locale)),
        (Text::PlanGraphRuleStatesHead, states),
    ]
}

/// The classes of the marks `node` drawn in `state` carries, which the
/// drawing and the list twin both set: a discretionary item, a sub-plan,
/// a repeat, the state's edge and tone, a proposal and a hold.
pub(super) fn mark_classes(node: &PlanNode, state: Option<RunState>) -> Vec<&'static str> {
    let mut classes = Vec::new();
    if node.discretionary {
        classes.push("is-discretionary");
    }
    if node.kind == NodeKind::SubPlan {
        classes.push("is-sub-plan");
    }
    match node.repeat.as_ref().map(|repeat| repeat.kind) {
        Some(RepeatKind::Iterations) => classes.push("is-repeated"),
        Some(RepeatKind::Instances) => classes.push("is-instances"),
        None => {}
    }
    if let Some(state) = state {
        classes.push(state.class());
        classes.push(state.tone().class());
    }
    if node.proposed {
        classes.push("is-proposed");
    }
    if node.hold.is_some() {
        classes.push("is-held");
    }
    classes
}
