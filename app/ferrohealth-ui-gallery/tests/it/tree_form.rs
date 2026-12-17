// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The tree form page (K2): in-process, a post of the page's own fields
//! with each button comes back as the document changed, with the focus on
//! the control the action left it at; in the browser, the Add menu and the
//! keyboard drive the same posts, and with the modules refused a Remove
//! still posts and comes back, and every findings list starts its codes at
//! one x.

use std::collections::BTreeMap;
use std::error::Error;

use axum::body::Body;
use http::{Request, StatusCode, header};
use thirtyfour::prelude::*;
use tower::ServiceExt as _;

use crate::browser::{Browser, Keystroke, with_browser};
use crate::journeys::window;
use crate::journeys_enabled;
use crate::no_script::{leave, withhold_the_modules};
use crate::stack::Gallery;

/// The page's address in the FerroTASK brand.
const PAGE: &str = "/ferrotask/forms/tree";

/// What the gallery answers `request` with: its status and body.
pub(crate) async fn send(request: Request<Body>) -> Result<(StatusCode, String), Box<dyn Error>> {
    let response = ferrohealth_ui_gallery::server::router()
        .oneshot(request)
        .await?;
    let status = response.status();
    let bytes = axum::body::to_bytes(response.into_body(), 8 * 1024 * 1024).await?;
    Ok((status, String::from_utf8(bytes.to_vec())?))
}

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

/// The attributes of every `<tag>` start tag in `html`, values decoded.
pub(crate) fn tags(html: &str, tag: &str) -> Vec<BTreeMap<String, String>> {
    let open = format!("<{tag} ");
    html.split(&open)
        .skip(1)
        .map(|rest| {
            let head = rest.split('>').next().unwrap_or_default();
            let mut read = BTreeMap::new();
            let mut text = head;
            while let Some((name, after)) = text.trim_start().split_once(['=', ' ']) {
                if let Some(quoted) = after.strip_prefix('"') {
                    let (value, next) = quoted.split_once('"').unwrap_or((quoted, ""));
                    read.insert(name.to_owned(), decode(value));
                    text = next;
                } else {
                    read.insert(name.to_owned(), String::new());
                    text = after;
                }
            }
            let last = text.trim();
            if !last.is_empty() {
                read.insert(last.to_owned(), String::new());
            }
            read
        })
        .collect()
}

/// `text` with the library's character references read back.
fn decode(text: &str) -> String {
    text.replace("&#34;", "\"")
        .replace("&#39;", "'")
        .replace("&#60;", "<")
        .replace("&#62;", ">")
        .replace("&#38;", "&")
}

/// `text` percent-encoded as a form body's name or value (HTML Living
/// Standard, `application/x-www-form-urlencoded`), every byte but a letter
/// or a digit written as `%` and two hexadecimal digits.
pub(crate) fn encoded(text: &str) -> String {
    text.bytes()
        .map(|byte| {
            if byte.is_ascii_alphanumeric() {
                char::from(byte).to_string()
            } else {
                format!("%{byte:02X}")
            }
        })
        .collect()
}

/// The fields a browser posts for the tree form in `html`, with `action`
/// as the pressed button's.
fn fields(html: &str, action: Option<&str>) -> String {
    form_fields(html, "tree-form", action)
}

/// The fields a browser posts for the tree form of id `id` in `html`,
/// with `action` as the pressed button's.
pub(crate) fn form_fields(html: &str, id: &str, action: Option<&str>) -> String {
    let form = html
        .split(&format!("<form id=\"{id}\""))
        .nth(1)
        .and_then(|rest| rest.split("</form>").next())
        .expect("the tree form is drawn");
    let mut pairs: Vec<(String, String)> = Vec::new();
    for input in tags(form, "input") {
        let (Some(name), Some(value)) = (input.get("name"), input.get("value")) else {
            continue;
        };
        if input.get("type").map(String::as_str) == Some("checkbox")
            && !input.contains_key("checked")
        {
            continue;
        }
        pairs.push((name.clone(), value.clone()));
    }
    for part in form.split("<select ").skip(1) {
        let name = tags(&format!("<select {part}"), "select")[0]["name"].clone();
        let chosen = tags(part, "option")
            .into_iter()
            .find(|option| option.contains_key("selected"))
            .and_then(|option| option.get("value").cloned())
            .expect("a choice is made");
        pairs.push((name, chosen));
    }
    for part in form.split("<textarea ").skip(1) {
        let name = tags(&format!("<textarea {part}"), "textarea")[0]["name"].clone();
        let text = part
            .split_once(">\n")
            .and_then(|(_, rest)| rest.split("</textarea>").next())
            .expect("a text area holds its text");
        pairs.push((name, decode(text)));
    }
    if let Some(action) = action {
        pairs.push((String::from("ferroui_tree_action"), action.to_owned()));
    }
    pairs
        .iter()
        .map(|(name, value)| format!("{}={}", encoded(name), encoded(value)))
        .collect::<Vec<_>>()
        .join("&")
}

/// Whether the control named `name` in `html` takes the focus.
pub(crate) fn focused(html: &str, tag: &str, attribute: &str, value: &str) -> bool {
    tags(html, tag).iter().any(|each| {
        each.get(attribute).map(String::as_str) == Some(value) && each.contains_key("autofocus")
    })
}

#[tokio::test]
async fn the_first_draft_draws_a_finding_on_a_field_on_a_node_and_at_the_top()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    assert!(
        tags(&html, "input").iter().any(|input| {
            input.get("name").map(String::as_str) == Some("/plans/0/body/members/1/id")
                && input.get("aria-invalid").map(String::as_str) == Some("true")
        }),
        "the id used twice is refused on its field"
    );
    assert!(
        tags(&html, "div").iter().any(|node| {
            node.get("data-pointer").map(String::as_str) == Some("/plans/0/body/members/2")
                && node.contains_key("aria-describedby")
        }),
        "the group of one member carries its finding"
    );
    assert!(html.contains("<span class=\"fui-diag-where\">/timeline_origin</span>"));
    assert!(focused(&html, "section", "id", "tree-form-findings"));
    Ok(())
}

#[tokio::test]
async fn a_post_with_move_down_comes_back_moved_with_the_focus_on_the_same_move()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let (status, moved) = post(fields(&html, Some("down /plans/0/body/members/0"))).await?;
    assert_eq!(StatusCode::OK, status, "{moved}");
    let first = moved
        .split("name=\"/plans/0/body/members/0/instructions\"")
        .nth(1)
        .expect("the first member's instructions");
    assert!(
        first
            .trim_start_matches(|c| c != '>')
            .starts_with(">\nNote the breathing rate."),
        "the second task is now first"
    );
    assert!(focused(
        &moved,
        "button",
        "value",
        "down /plans/0/body/members/1"
    ));
    Ok(())
}

#[tokio::test]
async fn a_post_with_add_comes_back_with_the_new_node_focused_and_its_finding()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let (status, added) = post(fields(&html, Some("add task /plans/0/body/members"))).await?;
    assert_eq!(StatusCode::OK, status);
    assert!(focused(
        &added,
        "input",
        "name",
        "/plans/0/body/members/3/id"
    ));
    assert!(added.contains("<code class=\"fui-diag-code\">D1</code>"));
    Ok(())
}

#[tokio::test]
async fn a_post_with_remove_comes_back_without_the_node_and_its_finding()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let (status, removed) = post(fields(&html, Some("remove /plans/0/body/members/1"))).await?;
    assert_eq!(StatusCode::OK, status);
    assert!(!removed.contains(">D3</code>"), "the id is used once now");
    assert!(
        !removed.contains("data-pointer=\"/plans/0/body/members/2\""),
        "the list is one shorter"
    );
    Ok(())
}

#[tokio::test]
async fn a_post_the_form_never_draws_comes_back_refused_with_the_first_draft()
-> Result<(), Box<dyn Error>> {
    let html = drawn().await?;
    let mut body = fields(&html, None);
    body.push_str("&ferroui_tree_other=x");
    let (status, refused) = post(body).await?;
    assert_eq!(StatusCode::BAD_REQUEST, status);
    assert!(refused.contains("role=\"alert\""), "the refusal is said");
    let (status, _) = post(fields(&html, Some("up /plans/0/body/members/0"))).await?;
    assert_eq!(
        StatusCode::BAD_REQUEST,
        status,
        "a move past the top is refused"
    );
    Ok(())
}

/// Checks the tree form with the modules refused: every change is a
/// submit button of the form, the Add menu a `<details>` the browser
/// opens.
pub(crate) async fn floor(browser: &Browser) -> Result<(), Box<dyn Error>> {
    browser
        .element(By::Css(
            "form#tree-form button[type='submit'][name='ferroui_tree_action'][value='remove /plans/0/body/members/1']",
        ))
        .await?;
    browser
        .element(By::Css(
            "form#tree-form details summary[aria-controls='tree-form-c.plans.0.body.members-add']",
        ))
        .await?;
    browser.element(By::Id("tree-form-findings")).await?;
    Ok(())
}

#[tokio::test(flavor = "multi_thread")]
async fn the_add_menu_and_the_keyboard_change_the_tree_and_keep_the_focus()
-> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        window(browser, 1440, 900).await?;
        browser.goto(&gallery.url(PAGE)).await?;
        browser.hydrated().await?;
        browser
            .element(By::Css(
                "summary[aria-controls='tree-form-c.plans.0.body.members-add']",
            ))
            .await?
            .click()
            .await?;
        let task = browser
            .element(By::Css(
                "button[role='menuitem'][value='add task /plans/0/body/members']",
            ))
            .await?;
        browser.click_and_load(&task).await?;
        let active = browser.driver().active_element().await?;
        assert_eq!(
            Some(String::from("/plans/0/body/members/3/id")),
            active.attr("name").await?,
            "the new task's first field takes the focus"
        );
        let down = browser
            .element(By::Css("button[value='down /plans/0/body/members/0']"))
            .await?;
        browser
            .driver()
            .execute("arguments[0].focus();", vec![down.to_json()?])
            .await?;
        browser.press_and_load(&Keystroke::enter()).await?;
        let active = browser.driver().active_element().await?;
        assert_eq!(
            Some(String::from("down /plans/0/body/members/1")),
            active.attr("value").await?,
            "the moved node's Move down keeps the focus"
        );
        browser.console_clean("the tree form").await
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
            .element(By::Css("button[value='remove /plans/0/body/members/1']"))
            .await?;
        browser.click_and_load(&remove).await?;
        let gone = browser
            .driver()
            .find_all(By::Css("[data-pointer='/plans/0/body/members/2']"))
            .await?;
        assert!(gone.is_empty(), "the list is one shorter");
        leave(browser, "a remove with the modules refused").await
    })
    .await
}

/// The left edge of every code of each findings list on the page, by
/// list, a file's rows counted with their list.
async fn code_edges(browser: &Browser) -> Result<Vec<Vec<f64>>, Box<dyn Error>> {
    let measured = browser
        .driver()
        .execute(
            r"const lists = [...document.querySelectorAll('ul.fui-diags')]
                .filter((list) => !list.parentElement.closest('ul.fui-diags'));
            return lists.map((list) => [...list.querySelectorAll('.fui-diag-code')]
                .map((code) => code.getBoundingClientRect().left));",
            vec![],
        )
        .await?;
    Ok(serde_json::from_value(measured.json().clone())?)
}

#[tokio::test(flavor = "multi_thread")]
async fn every_findings_list_starts_its_codes_at_one_x() -> Result<(), Box<dyn Error>> {
    // NOTE: no specification governs this: our own design; the severity column
    // takes one width for the list, so an Error and a Warning row line up (#737).
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        for page in [PAGE, "/ferrotask/forms"] {
            for width in [390, 1024, 1440] {
                window(browser, width, 900).await?;
                browser.goto(&gallery.url(page)).await?;
                browser.element(By::Css(".fui-diag-code")).await?;
                let lists = code_edges(browser).await?;
                assert!(
                    lists.iter().any(|edges| edges.len() > 1),
                    "{page} draws a findings list of more than one row"
                );
                for edges in lists {
                    let least = edges.iter().copied().fold(f64::INFINITY, f64::min);
                    let most = edges.iter().copied().fold(f64::NEG_INFINITY, f64::max);
                    assert!(
                        most - least < 0.5,
                        "on {page} at {width} px the codes start between {least} and {most}"
                    );
                }
            }
        }
        browser.console_clean("the findings lists").await
    })
    .await
}
