// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The plan graph on the charts page (K1), read through Chrome's
//! accessibility tree: the drawing is one image named by its title and
//! description (WCAG 2.2 SC 1.1.1), every node says its kind and its state
//! in words (SC 1.4.1), a node that leads somewhere is a link the keyboard
//! reaches with no script, and on a phone the list twin is nested lists
//! whose references link to the plans they name.

use std::error::Error;

use thirtyfour::prelude::*;

use crate::browser::{Browser, with_browser};
use crate::journeys::window;
use crate::journeys_enabled;
use crate::roles::read;
use crate::stack::Gallery;

/// The words a node's kind is spoken as.
const KINDS: &[&str] = &[
    "Sequential",
    "Parallel",
    "Choice",
    "Branch",
    "Task",
    "Sub-plan",
    "Hand-off",
];

/// Checks the drawing at a desktop's width: one image with its name, and
/// each node a link or an image whose name opens with its kind's word.
async fn drawing(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let image = read(browser, "svg.fui-plangraph-svg[role='img']").await?;
    assert_eq!(1, image.len(), "{image:?}");
    let image = image.first().ok_or("no image")?;
    assert_eq!("image", image.role, "{image:?}");
    assert_eq!(
        "The admission work plan Start fluid resuscitation in Admission runs Fluid \
         resuscitation. Hand off to the ward in Admission hands off to Ward care.",
        image.name,
        "the image is named by its title and its description: {image:?}"
    );
    let nodes = read(browser, ".fui-plangraph-node > :is(a, g)").await?;
    assert!(nodes.len() >= 15, "every node is drawn: {nodes:?}");
    for node in &nodes {
        assert!(
            KINDS
                .iter()
                .any(|kind| node.name.starts_with(&format!("{kind}: "))),
            "a node is named by its kind first: {node:?}"
        );
        assert!(
            node.role == "link" || node.role == "image",
            "a node is a link or an image: {node:?}"
        );
    }
    let fluids = nodes
        .iter()
        .find(|node| node.name.starts_with("Sub-plan: Start fluid resuscitation"))
        .ok_or("the sub-plan is drawn")?;
    assert_eq!("link", fluids.role, "a reference is a link: {fluids:?}");
    assert!(fluids.name.contains("Waiting"), "{fluids:?}");
    Ok(())
}

/// Checks the list twin at a phone's width: nested lists, each node's
/// kind a word, and each reference a link to the plan's entry.
async fn twin(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let lists = read(browser, ".fui-plangraph-list, .fui-plangraph-items").await?;
    assert!(
        lists.iter().all(|list| list.role == "list"),
        "every level is a list: {lists:?}"
    );
    let kinds = browser
        .driver()
        .find_all(By::Css(".fui-plangraph-row > .fui-plangraph-kind"))
        .await?;
    assert!(kinds.len() >= 15, "every node is listed");
    for kind in kinds {
        let word = kind.text().await?;
        assert!(
            KINDS.iter().any(|known| known.eq_ignore_ascii_case(&word)),
            "a kind is a word: {word}"
        );
    }
    browser
        .element(By::Css(".fui-plangraph-list a[href='#work-plan-fluids']"))
        .await?;
    browser.element(By::Id("work-plan-fluids")).await?;
    Ok(())
}

/// Checks the plan graph with the modules refused, at a desktop's width:
/// its nodes and its plans are links, and "How it is drawn" opens its
/// dialog by the `show-modal` command.
pub(crate) async fn floor(browser: &Browser) -> Result<(), Box<dyn Error>> {
    browser
        .element(By::Css(
            "a.fui-plangraph-link[href='#work-plan-fluids-box']",
        ))
        .await?;
    browser
        .element(By::Css("a.fui-plangraph-link[href='#plan-ward']"))
        .await?;
    browser
        .element(By::Css(
            "button[command='show-modal'][commandfor='plan-rule']",
        ))
        .await?;
    Ok(())
}

#[tokio::test(flavor = "multi_thread")]
async fn the_plan_graph_speaks_each_kind_and_state_on_the_drawing_and_in_its_list()
-> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        window(browser, 1440, 900).await?;
        browser.goto(&gallery.url("/ferrobridge/charts")).await?;
        drawing(browser).await?;
        window(browser, 390, 900).await?;
        browser.goto(&gallery.url("/ferrobridge/charts")).await?;
        twin(browser).await?;
        browser.console_clean("the plan graph").await
    })
    .await
}
