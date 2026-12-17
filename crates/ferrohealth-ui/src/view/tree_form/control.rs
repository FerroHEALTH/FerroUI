// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The control of each field of a tree form, named by the field's pointer.

use askama::Template;

use crate::html::{Html, Render as _};
use crate::view::form::{PROSE, TEXTAREA};
use crate::view::tree_form::{CHECK, Control};

/// What binds a control into its field: its id, its name (the field's
/// pointer), what describes it, whether a finding refuses it, and whether
/// it takes the focus.
pub(super) struct Bound<'a> {
    pub(super) id: &'a str,
    pub(super) name: &'a str,
    pub(super) described: Option<String>,
    pub(super) invalid: bool,
    pub(super) focus: bool,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "input")]
struct InputView<'a> {
    id: &'a str,
    name: &'a str,
    value: &'a str,
    inputmode: Option<&'static str>,
    plain: bool,
    described: Option<String>,
    invalid: bool,
    focus: bool,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "area")]
struct AreaView<'a> {
    id: &'a str,
    name: &'a str,
    class: &'static str,
    value: &'a str,
    plain: bool,
    described: Option<String>,
    invalid: bool,
    focus: bool,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "select")]
struct SelectView<'a> {
    id: &'a str,
    name: &'a str,
    options: Vec<(&'a str, &'a str, bool)>,
    described: Option<String>,
    invalid: bool,
    focus: bool,
}

#[derive(Template)]
#[template(path = "tree_form/tree_form.html", block = "check")]
struct CheckView<'a> {
    check_name: &'static str,
    id: &'a str,
    name: &'a str,
    checked: bool,
    described: Option<String>,
    invalid: bool,
    focus: bool,
}

/// Returns the control `control` bound as `bound`.
pub(super) fn control(control: &Control, bound: Bound<'_>) -> Html {
    let Bound {
        id,
        name,
        described,
        invalid,
        focus,
    } = bound;
    let input = |value: &str, inputmode, plain| {
        InputView {
            id,
            name,
            value,
            inputmode,
            plain,
            described: described.clone(),
            invalid,
            focus,
        }
        .html()
    };
    let area = |value: &str, class, plain| {
        AreaView {
            id,
            name,
            class,
            value,
            plain,
            described: described.clone(),
            invalid,
            focus,
        }
        .html()
    };
    match control {
        Control::Text(value) => input(value, None, false),
        Control::Identifier(value) => input(value, None, true),
        Control::Number(value) => input(value, Some("decimal"), true),
        Control::Prose(value) => area(value, PROSE, false),
        Control::Code(value) => area(value, TEXTAREA, true),
        Control::Choice { value, options } => {
            let mut drawn: Vec<(&str, &str, bool)> = options
                .iter()
                .map(|(each, words)| (each.as_str(), words.as_str(), each == value))
                .collect();
            // NOTE: HTML Living Standard, the select element: with no option selected the
            // first one posts, so a value no option holds stays an option of its own.
            if !options.iter().any(|(each, _)| each == value) {
                drawn.insert(0, (value.as_str(), value.as_str(), true));
            }
            SelectView {
                id,
                name,
                options: drawn,
                described,
                invalid,
                focus,
            }
            .html()
        }
        Control::Check(checked) => CheckView {
            check_name: CHECK,
            id,
            name,
            checked: *checked,
            described,
            invalid,
            focus,
        }
        .html(),
    }
}
