// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The template form page: in-process, the invented entry and composition
//! drawn at their pointers, a post read back as their JSON, a number that
//! does not read kept and refused on its field, an Add inside an entry,
//! and a post the form never draws refused; with the modules refused,
//! every change is still a submit button of the form.

use std::error::Error;

use axum::body::Body;
use http::{Request, StatusCode, header};
use thirtyfour::prelude::*;

use crate::browser::Browser;
use crate::tree_form::{focused, form_fields, send, tags};

/// The page's address in the FerroTASK brand.
const PAGE: &str = "/ferrotask/forms/template";

/// The form's id.
const FORM: &str = "template-form";

/// The rate field of the composition's first entry, over the limit.
const HIGH_RATE: &str = "/compositions/0/content/0/data/items/0/value/magnitude";

/// The rate field of the composition's second entry, with no magnitude.
const NO_RATE: &str = "/compositions/0/content/1/data/items/0/value/magnitude";

/// The page as a `GET` draws it.
async fn drawn() -> Result<String, Box<dyn Error>> {
    let (status, html) = send(Request::get(PAGE).body(Body::empty())?).await?;
    assert_eq!(StatusCode::OK, status);
    Ok(html)
}

/// The page's answer to a post of `body`.
async fn post(body: String) -> Result<(StatusCode, String), Box<dyn Error>> {
    send(
        Request::post(PAGE)
            .header(header::CONTENT_TYPE, "application/x-www-form-urlencoded")
            .body(Body::from(body))?,
    )
    .await
}

/// The form body of `html` with the field `name` posting `value`.
fn with_value(html: &str, name: &str, value: &str) -> String {
    let encoded = |text: &str| {
        text.bytes()
            .map(|byte| {
                if byte.is_ascii_alphanumeric() {
                    char::from(byte).to_string()
                } else {
                    format!("%{byte:02X}")
                }
            })
            .collect::<String>()
    };
    let field = format!("{}=", encoded(name));
    form_fields(html, FORM, None)
        .split('&')
        .map(|pair| {
            if pair.starts_with(&field) {
                format!("{field}{}", encoded(value))
            } else {
                pair.to_owned()
            }
        })
        .collect::<Vec<_>>()
        .join("&")
}

/// Whether the input named `name` in `html` is refused (`aria-invalid`).
fn refused(html: &str, name: &str) -> bool {
    tags(html, "input").iter().any(|input| {
        input.get("name").map(String::as_str) == Some(name)
            && input.get("aria-invalid").map(String::as_str) == Some("true")
    })
}

#[tokio::test]
async fn the_first_draft_draws_each_field_at_its_pointer_with_the_findings_inside_the_objects()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    for name in [
        "/prototype/0/data/items/0/value/magnitude",
        HIGH_RATE,
        NO_RATE,
    ] {
        assert!(
            tags(&html, "input")
                .iter()
                .any(|input| input.get("name").map(String::as_str) == Some(name)),
            "{name} is drawn"
        );
    }
    assert!(
        refused(&html, NO_RATE),
        "the missing rate is an error on its field"
    );
    assert!(!refused(&html, HIGH_RATE), "a warning refuses no control");
    assert!(html.contains("<code class=\"fui-diag-code\">R2</code>"));
    assert!(html.contains("The JSON the form reads back"));
    assert!(focused(&html, "section", "id", "template-form-findings"));
    Ok(())
}

#[tokio::test]
async fn a_post_with_the_rate_filled_reads_back_with_it_and_its_finding_gone()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let (status, answered) = post(with_value(&html, NO_RATE, "64")).await?;
    assert_eq!(StatusCode::OK, status, "{answered}");
    assert!(!refused(&answered, NO_RATE));
    assert!(!answered.contains(">R1</code>"), "the rate is filled");
    assert!(answered.contains("64"), "the JSON read back holds the rate");
    Ok(())
}

#[tokio::test]
async fn a_rate_that_does_not_read_is_kept_and_refused_on_its_field() -> Result<(), Box<dyn Error>>
{
    let html = drawn().await?;
    let (status, answered) = post(with_value(&html, HIGH_RATE, "72 bpm")).await?;
    assert_eq!(StatusCode::OK, status, "{answered}");
    assert!(refused(&answered, HIGH_RATE));
    assert!(
        tags(&answered, "input").iter().any(|input| {
            input.get("name").map(String::as_str) == Some(HIGH_RATE)
                && input.get("value").map(String::as_str) == Some("72 bpm")
        }),
        "the text the reader typed is kept"
    );
    assert!(answered.contains("<code class=\"fui-diag-code\">N1</code>"));
    assert!(answered.contains("Nothing reads back while a number does not read."));
    Ok(())
}

#[tokio::test]
async fn an_add_inside_an_entry_comes_back_with_the_new_element_drawn_and_focused()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let (status, added) = post(form_fields(
        &html,
        FORM,
        Some("add ELEMENT[at0004] /prototype/0/data/items"),
    ))
    .await?;
    assert_eq!(StatusCode::OK, status, "{added}");
    assert!(
        tags(&added, "input").iter().any(|input| {
            input.get("name").map(String::as_str)
                == Some("/prototype/0/data/items/3/value/magnitude")
                && input.get("value").map(String::as_str) == Some("")
        }),
        "the new rate draws its quantity empty"
    );
    assert!(
        focused(&added, "button", "value", "up /prototype/0/data/items/3"),
        "a node with no field of its own gives the focus to its first button"
    );
    Ok(())
}

#[tokio::test]
async fn a_post_the_form_never_draws_comes_back_refused_with_the_first_draft()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let body = form_fields(&html, FORM, None).replace("ELEMENT%5Bat0005%5D", "ELEMENT%5Bat0099%5D");
    let (status, answered) = post(body).await?;
    assert_eq!(StatusCode::BAD_REQUEST, status);
    assert!(answered.contains("role=\"alert\""), "the refusal is said");
    Ok(())
}

/// Checks the template form with the modules refused: every change is a
/// submit button of the form, an Add of several kinds a `<details>` the
/// browser opens.
pub(crate) async fn floor(browser: &Browser) -> Result<(), Box<dyn Error>> {
    browser
        .element(By::Css(
            "form#template-form button[type='submit'][name='ferroui_tree_action'][value='remove /compositions/0/content/1']",
        ))
        .await?;
    browser
        .element(By::Css(
            "form#template-form details summary[aria-controls='template-form-c.prototype.0.data.items-add']",
        ))
        .await?;
    browser.element(By::Id("template-form-findings")).await?;
    Ok(())
}
