// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The state mark (F12): a shape, a colour and a word together.
//!
//! A table cell, a fact or a title badge draws a state such as
//! "Reachable", "Degraded" or "Compiles" this way, never by the colour
//! alone (family rule 12). The shape follows the mark: a filled circle, a
//! diamond, a cross, a hollow ring, and the hollow ring with a muted word
//! for a state switched off. The word is the state's name, so the shape is
//! hidden from assistive technology (WCAG 2.2 SC 1.1.1, SC 1.4.1). No
//! specification governs the shapes: our own design.

use askama::Template;

use crate::html::{Html, Render as _};
use crate::i18n::Word;
use crate::tone::Tone;
use crate::view::flow::FlowState;

/// What a state mark says, which sets its shape and its colour.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Mark {
    /// It works: a filled circle in the ok tone.
    Ok,
    /// It works with a concern: a diamond in the warn tone.
    Warn,
    /// It does not work: a cross in the bad tone.
    Bad,
    /// Nothing is known yet: a hollow ring in the neutral tone.
    Neutral,
    /// It is switched off or cleared: a hollow ring with the word muted.
    Off,
}

impl Mark {
    /// The tone the mark is drawn in.
    #[must_use]
    pub const fn tone(self) -> Tone {
        match self {
            Self::Ok => Tone::Ok,
            Self::Warn => Tone::Warn,
            Self::Bad => Tone::Bad,
            Self::Neutral | Self::Off => Tone::Neutral,
        }
    }
}

impl From<FlowState> for Mark {
    fn from(state: FlowState) -> Self {
        match state {
            FlowState::Up => Self::Ok,
            FlowState::Degraded => Self::Warn,
            FlowState::Unreachable => Self::Bad,
            FlowState::NotChecked => Self::Neutral,
            FlowState::Off => Self::Off,
        }
    }
}

#[derive(Template)]
#[template(
    source = r#"<span class="fui-state {{ tone }}{% if off %} is-muted{% endif %}"><span class="fui-dot {{ tone }}{% if off %} is-muted{% endif %}" aria-hidden="true"></span>{{ word }}{% if let Some(detail) = detail %} <span class="fui-status-detail">{{ detail }}</span>{% endif %}</span>"#,
    ext = "html"
)]
struct State {
    tone: &'static str,
    off: bool,
    word: Word,
    detail: Option<String>,
}

/// Returns the state mark `mark` beside `word`, its first letter a
/// capital ("Reachable"), with the quiet `detail` after it when there is
/// one, such as a latency or a count.
///
/// ```
/// use ferrohealth_ui::view::state::{Mark, state};
///
/// let html = state(Mark::Warn, "Degraded", Some(String::from("2,940 ms")));
/// assert!(html.as_str().contains("fui-state fui-tone-warn"));
/// assert!(html.as_str().contains("2,940 ms"));
/// ```
#[must_use]
pub fn state(mark: Mark, word: impl Into<Word>, detail: Option<String>) -> Html {
    State {
        tone: mark.tone().class(),
        off: mark == Mark::Off,
        word: word.into(),
        detail,
    }
    .html()
}

/// The shape of `mark` in an SVG drawing, centred on `(x, y)`: a filled
/// circle, a diamond, a cross drawn as two strokes, or a hollow ring for a
/// state not known or switched off.
///
/// It is hidden from a reader by the drawing it sits in, which names the
/// state in words beside it.
pub(crate) fn drawn_mark(mark: Mark, x: f64, y: f64) -> Html {
    Html::raw(match mark {
        Mark::Ok => {
            format!(
                "<circle cx=\"{x}\" cy=\"{y}\" r=\"4\" class=\"fui-tdot fui-tone-ok\"></circle>"
            )
        }
        Mark::Warn => format!(
            "<rect x=\"{}\" y=\"{}\" width=\"7\" height=\"7\" transform=\"rotate(45 {x} {y})\" class=\"fui-tdot fui-tone-warn\"></rect>",
            x - 3.5,
            y - 3.5
        ),
        Mark::Bad => format!(
            "<path d=\"M{:.1} {:.1} L{:.1} {:.1} M{:.1} {:.1} L{:.1} {:.1}\" class=\"fui-tdot fui-tdot-cross fui-tone-bad\"></path>",
            x - 3.5,
            y - 3.5,
            x + 3.5,
            y + 3.5,
            x + 3.5,
            y - 3.5,
            x - 3.5,
            y + 3.5
        ),
        Mark::Neutral | Mark::Off => {
            format!(
                "<circle cx=\"{x}\" cy=\"{y}\" r=\"3.5\" class=\"fui-tdot fui-tdot-ring\"></circle>"
            )
        }
    })
}
