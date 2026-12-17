// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! What every form that places findings by JSON Pointer draws: a field
//! bound to its pointer with the findings on it, the findings under a
//! place, and the list of every finding at the top. The tree form and the
//! decision table draw them alike.

use askama::Template;

use crate::html::{Html, Render as _};
use crate::i18n::{Locale, Text, Word, tr, tr_with};
use crate::icon::{Glyph, icon};
use crate::view::code::Gravity;
use crate::view::form::{Field, check, described_by, error_id, keyed_check_field};
use crate::view::tree_form::control::{Bound, control};
use crate::view::tree_form::place::{Link, Placed, Where, id_of};
use crate::view::tree_form::pointer::Pointer;
use crate::view::tree_form::{Control, TreeField, TreeFinding};

/// The words a form draws for a finding's gravity and place.
struct Words {
    error: Word,
    warning: Word,
    whole: Word,
}

impl Words {
    fn of(locale: &Locale) -> Self {
        Self {
            error: tr(locale, Text::DiagnosticsError),
            warning: tr(locale, Text::DiagnosticsWarning),
            whole: tr(locale, Text::DiagnosticsWhole),
        }
    }

    /// The tone class, the glyph and the word of `gravity`.
    fn gravity(&self, gravity: Gravity) -> (&'static str, Html, Word) {
        match gravity {
            Gravity::Error => (
                "fui-tone-bad",
                icon(Glyph::CIRCLE_X, "14"),
                self.error.clone(),
            ),
            Gravity::Warning => (
                "fui-tone-warn",
                icon(Glyph::TRIANGLE_ALERT, "14"),
                self.warning.clone(),
            ),
        }
    }
}

/// A finding as a row draws it.
struct Row<'a> {
    tone: &'static str,
    glyph: Html,
    word: Word,
    code: &'a str,
    message: &'a str,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "findings")]
struct FindingsView<'a> {
    id: String,
    rows: Vec<Row<'a>>,
}

/// A finding as the list at the top draws it, with its place.
struct SummaryRow<'a> {
    tone: &'static str,
    glyph: Html,
    word: Word,
    code: &'a str,
    message: &'a str,
    place: Option<Link>,
    pointer: Html,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "summary")]
struct SummaryView<'a> {
    id: String,
    focus: bool,
    title: Word,
    rows: Vec<SummaryRow<'a>>,
}

/// What one drawing of a form shares: its id, its locale, its words and
/// the place of every finding.
pub(crate) struct Marks<'a> {
    /// The form's id, which every id inside it starts with.
    pub(crate) form: &'a str,
    /// The locale it is drawn in.
    pub(crate) locale: &'a Locale,
    words: Words,
    /// Where each finding is drawn.
    pub(crate) placed: Placed<'a>,
}

impl<'a> Marks<'a> {
    /// The marks of the form `form` drawn in `locale`, its findings where
    /// `placed` puts them.
    pub(crate) fn new(form: &'a str, locale: &'a Locale, placed: Placed<'a>) -> Self {
        Self {
            form,
            locale,
            words: Words::of(locale),
            placed,
        }
    }

    /// The list of `findings` drawn under a place, with the id `id`;
    /// nothing for none.
    pub(crate) fn findings(&self, id: String, findings: &[&TreeFinding]) -> Html {
        if findings.is_empty() {
            return Html::empty();
        }
        let rows = findings
            .iter()
            .map(|finding| {
                let (tone, glyph, word) = self.words.gravity(finding.gravity);
                Row {
                    tone,
                    glyph,
                    word,
                    code: &finding.code,
                    message: &finding.message,
                }
            })
            .collect();
        FindingsView { id, rows }.html()
    }

    /// The field `field` at `at`, labelled, with its help and the findings
    /// on it; its control takes the focus when `focus` holds.
    pub(crate) fn field(&self, field: &TreeField, at: &Pointer, focus: bool) -> Html {
        let id = id_of(self.form, Where::Field, at);
        let findings = self.placed.at(Where::Field, at);
        let invalid = findings
            .iter()
            .any(|finding| finding.gravity == Gravity::Error);
        let described = described_by(&id, field.help.is_some(), !findings.is_empty());
        let name = at.to_string();
        let control = control(
            &field.control,
            Bound {
                id: &id,
                name: &name,
                described,
                invalid,
                focus,
            },
        );
        let lines = self.findings(error_id(&id), findings);
        if matches!(field.control, Control::Check(_)) {
            let checkbox = match &field.help {
                Some(help) => keyed_check_field(id, field.label.clone(), help.clone(), control),
                None => check(&id, field.label.clone(), control),
            };
            return Html::raw(String::from("<div class=\"fui-field\">"))
                .then(checkbox)
                .then(lines)
                .then(Html::raw(String::from("</div>")));
        }
        Field::new(id, field.label.clone())
            .help_if(field.help.clone())
            .after(lines)
            .view(control)
    }

    /// The list of every finding at the top of the form, `focus`ed when
    /// nothing else takes the focus; nothing for none.
    pub(crate) fn summary(&self, focus: bool) -> Html {
        if self.placed.summary.is_empty() {
            return Html::empty();
        }
        let rows = self
            .placed
            .summary
            .iter()
            .map(|(finding, place)| {
                let (tone, glyph, word) = self.words.gravity(finding.gravity);
                SummaryRow {
                    tone,
                    glyph,
                    word,
                    code: &finding.code,
                    message: &finding.message,
                    place: place.clone(),
                    pointer: if finding.pointer.is_empty() {
                        Html::from(self.words.whole.clone())
                    } else {
                        Html::text(&finding.pointer)
                    },
                }
            })
            .collect();
        SummaryView {
            id: format!("{}-findings", self.form),
            focus,
            title: tr_with(
                self.locale,
                Text::TreeFormFindings,
                &[("count", self.placed.summary.len().into())],
            ),
            rows,
        }
        .html()
    }
}

/// A hidden marker a form posts under `name` with `value`, such as a
/// node's kind and pointer.
#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "marker")]
pub(crate) struct MarkerView<'a> {
    /// The name it posts under.
    pub(crate) name: &'static str,
    /// The value it posts.
    pub(crate) value: &'a str,
}

/// An icon button that posts the action `value` under `name`, named by
/// `words`, such as a Move up or a Remove.
#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "tool")]
pub(crate) struct ToolView {
    /// The name it posts under.
    pub(crate) name: &'static str,
    /// The action it posts.
    pub(crate) value: String,
    /// Its accessible name and tooltip.
    pub(crate) words: Word,
    /// Whether it is drawn disabled.
    pub(crate) disabled: bool,
    /// Whether it takes the focus.
    pub(crate) focus: bool,
    /// Its icon.
    pub(crate) glyph: Html,
}

/// A small secondary button that posts the action `value` under `name`,
/// saying `words` after its icon, such as an Add.
#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "add")]
pub(crate) struct AddView {
    /// The name it posts under.
    pub(crate) name: &'static str,
    /// The action it posts.
    pub(crate) value: String,
    /// What it says.
    pub(crate) words: Word,
    /// Whether it is drawn disabled.
    pub(crate) disabled: bool,
    /// Whether it takes the focus.
    pub(crate) focus: bool,
    /// Its icon.
    pub(crate) glyph: Html,
}
