// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The decision table page (K3): in-process, a post of the page's own
//! fields with each button comes back as the table changed, with the focus
//! on the control the action left it at; in the browser, the keyboard
//! drives the same posts, with the modules refused a Remove still posts
//! and comes back, and on a phone the grid scrolls in its box with its
//! first column fixed.

use std::error::Error;

use axum::body::Body;
use http::{Request, StatusCode, header};
use thirtyfour::prelude::*;

use crate::browser::{Browser, Keystroke, with_browser};
use crate::journeys::window;
use crate::journeys_enabled;
use crate::no_script::{leave, withhold_the_modules};
use crate::stack::Gallery;
use crate::tree_form::{encoded, focused, form_fields, send, tags};

/// The page's address in the FerroTASK brand.
const PAGE: &str = "/ferrotask/forms/table";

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

/// The fields a browser posts for the table in `html`, with `action` as
/// the pressed button's.
fn fields(html: &str, action: Option<&str>) -> String {
    let mut body = form_fields(html, "decision-table", None);
    if let Some(action) = action {
        body.push_str("&ferroui_table_action=");
        body.push_str(&encoded(action));
    }
    body
}

/// The value of the entry or field named `name` in `html`.
fn value_of(html: &str, name: &str) -> Option<String> {
    tags(html, "input")
        .into_iter()
        .find(|input| input.get("name").map(String::as_str) == Some(name))
        .and_then(|input| input.get("value").cloned())
}

#[tokio::test]
async fn the_first_draft_draws_a_finding_in_a_cell_and_at_the_top() -> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    assert!(
        tags(&html, "input").iter().any(|input| {
            input.get("name").map(String::as_str)
                == Some("/decision_tables/0/rows/2/input_entries/1")
                && input.get("aria-invalid").map(String::as_str) == Some("true")
        }),
        "the empty entry is refused in its cell"
    );
    assert!(html.contains("<span class=\"fui-diag-where\">/decision_tables/0</span>"));
    assert!(focused(&html, "section", "id", "decision-table-findings"));
    Ok(())
}

#[tokio::test]
async fn a_post_with_add_row_comes_back_with_the_new_row_focused() -> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let (status, added) = post(fields(&html, Some("add-row"))).await?;
    assert_eq!(StatusCode::OK, status, "{added}");
    assert!(focused(
        &added,
        "input",
        "name",
        "/decision_tables/0/rows/3/name"
    ));
    assert_eq!(
        Some(String::new()),
        value_of(&added, "/decision_tables/0/rows/3/input_entries/2"),
        "the new row is as wide as the inputs"
    );
    Ok(())
}

#[tokio::test]
async fn a_post_with_add_column_gives_every_row_an_entry() -> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let (status, added) = post(fields(&html, Some("add-column input"))).await?;
    assert_eq!(StatusCode::OK, status);
    for row in 0..3 {
        assert_eq!(
            Some(String::new()),
            value_of(
                &added,
                &format!("/decision_tables/0/rows/{row}/input_entries/3")
            ),
            "row {row} has the new column's entry"
        );
    }
    assert!(focused(
        &added,
        "input",
        "name",
        "/decision_tables/0/inputs/3/name"
    ));
    Ok(())
}

#[tokio::test]
async fn a_post_with_remove_column_takes_its_entry_from_every_row() -> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let (status, removed) = post(fields(&html, Some("remove-column input 1"))).await?;
    assert_eq!(StatusCode::OK, status);
    assert_eq!(
        None,
        value_of(&removed, "/decision_tables/0/rows/0/input_entries/2"),
        "two inputs are left"
    );
    assert!(
        !removed.contains(">D1</code>"),
        "the empty entry went with its column"
    );
    Ok(())
}

#[tokio::test]
async fn a_post_with_move_up_comes_back_moved_with_the_focus_on_the_same_move()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let (status, moved) = post(fields(&html, Some("up 2"))).await?;
    assert_eq!(StatusCode::OK, status);
    assert_eq!(
        Some(String::from("row_alert")),
        value_of(&moved, "/decision_tables/0/rows/1/name")
    );
    assert!(focused(&moved, "button", "value", "up 1"));
    Ok(())
}

#[tokio::test]
async fn a_post_the_table_never_draws_comes_back_refused_with_the_first_draft()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let mut body = fields(&html, None);
    body.push_str("&ferroui_table_other=x");
    let (status, refused) = post(body).await?;
    assert_eq!(StatusCode::BAD_REQUEST, status);
    assert!(refused.contains("role=\"alert\""), "the refusal is said");
    let (status, _) = post(fields(&html, Some("up 0"))).await?;
    assert_eq!(
        StatusCode::BAD_REQUEST,
        status,
        "a move past the top is refused"
    );
    Ok(())
}

/// Checks the decision table with the modules refused: every change is a
/// submit button of the form.
pub(crate) async fn floor(browser: &Browser) -> Result<(), Box<dyn Error>> {
    for value in [
        "add-row",
        "add-column input",
        "add-column output",
        "remove-row 1",
    ] {
        browser
            .element(By::Css(format!(
                "form#decision-table button[type='submit'][name='ferroui_table_action'][value='{value}']"
            )))
            .await?;
    }
    browser.element(By::Id("decision-table-findings")).await?;
    Ok(())
}

#[tokio::test(flavor = "multi_thread")]
async fn the_keyboard_adds_and_moves_rows_and_keeps_the_focus() -> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        window(browser, 1440, 900).await?;
        browser.goto(&gallery.url(PAGE)).await?;
        browser.hydrated().await?;
        let add = browser.element(By::Css("button[value='add-row']")).await?;
        browser
            .driver()
            .execute("arguments[0].focus();", vec![add.to_json()?])
            .await?;
        browser.press_and_load(&Keystroke::enter()).await?;
        let active = browser.driver().active_element().await?;
        assert_eq!(
            Some(String::from("/decision_tables/0/rows/3/name")),
            active.attr("name").await?,
            "the new row's first field takes the focus"
        );
        let down = browser.element(By::Css("button[value='down 0']")).await?;
        browser
            .driver()
            .execute("arguments[0].focus();", vec![down.to_json()?])
            .await?;
        browser.press_and_load(&Keystroke::enter()).await?;
        let active = browser.driver().active_element().await?;
        assert_eq!(
            Some(String::from("down 1")),
            active.attr("value").await?,
            "the moved row's Move down keeps the focus"
        );
        browser.console_clean("the decision table").await
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn a_remove_posts_and_comes_back_with_the_modules_refused() -> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        withhold_the_modules(browser).await?;
        browser.goto(&gallery.url(PAGE)).await?;
        let remove = browser
            .element(By::Css("button[value='remove-row 1']"))
            .await?;
        browser.click_and_load(&remove).await?;
        let gone = browser
            .driver()
            .find_all(By::Css("tr[id$='rows.2']"))
            .await?;
        assert!(gone.is_empty(), "the table is one row shorter");
        leave(browser, "a remove with the modules refused").await
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn on_a_phone_the_grid_scrolls_in_its_box_with_its_first_column_fixed()
-> Result<(), Box<dyn Error>> {
    // NOTE: WCAG 2.2 SC 1.4.10; the grid scrolls inside its box, never the
    // page, and the rows' names stay at the box's start edge.
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        window(browser, 390, 844).await?;
        browser.goto(&gallery.url(PAGE)).await?;
        browser.element(By::Id("decision-table-box")).await?;
        let measured = browser
            .driver()
            .execute(
                r"const box = document.getElementById('decision-table-box');
                const head = box.querySelector('th[scope=row]');
                const before = head.getBoundingClientRect().left - box.getBoundingClientRect().left;
                box.scrollLeft = box.scrollWidth;
                const after = head.getBoundingClientRect().left - box.getBoundingClientRect().left;
                return [box.scrollWidth > box.clientWidth, box.scrollLeft > 0, before, after,
                    document.documentElement.scrollWidth <= window.innerWidth];",
                vec![],
            )
            .await?;
        let (wider, scrolled, before, after, page_fits): (bool, bool, f64, f64, bool) =
            serde_json::from_value(measured.json().clone())?;
        assert!(wider, "the grid is wider than its box on a phone");
        assert!(scrolled, "the box scrolls sideways");
        assert!(
            (before - after).abs() < 0.5,
            "the first column stays at {before}, not {after}"
        );
        assert!(page_fits, "the page itself does not scroll sideways");
        browser.console_clean("the decision table on a phone").await
    })
    .await
}
