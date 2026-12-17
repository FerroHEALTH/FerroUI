// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The plan graphs on the charts page (K1), read through Chrome's
//! accessibility tree: each drawing is one image named by its title and
//! description (WCAG 2.2 SC 1.1.1), every node says its kind, its state
//! and its marks in words (SC 1.4.1), a node that leads somewhere is a
//! link the keyboard reaches with no script, and on a phone each list
//! twin is nested lists whose references link to the plans they name and
//! whose states are words.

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
    "Decision task",
    "Sub-plan",
    "Hand-off",
    "External request",
    "System request",
];

/// The words of the nine states and of a branch not reached.
const STATES: &[&str] = &[
    "Planned",
    "Available",
    "Underway",
    "Suspended",
    "Completed",
    "Cancelled",
    "Abandoned",
    "Failed",
    "Entered in error",
    "Not reached",
];

/// The accessible names of the running graph's nodes that carry a mark
/// beside their state, each said in words.
const MARKED: &[&str] = &[
    "Task: Give antibiotics. Underway. Due: 1 h after it is reached, overdue.",
    "Decision task: Screen again in 1 h. Not reached.",
    "Hand-off: Escalate to intensive care. Available. Waits for confirmation.",
    "Task: Fluid bolus. Underway. Held until 10:15.",
    "Task: Ward round bloods. Planned. Member 3 of 12.",
    "Task: Record vital signs. Underway. Repeats: every 15 min, 4 times, pass 3.",
];

/// Checks the drawings at a desktop's width: each one image with its
/// name, each node a link or an image whose name opens with its kind's
/// word, and the running graph's states and marks in words.
async fn drawing(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let image = read(
        browser,
        "svg.fui-plangraph-svg[aria-labelledby='work-plan-title work-plan-desc']",
    )
    .await?;
    let image = image.first().ok_or("no image")?;
    assert_eq!("image", image.role, "{image:?}");
    assert_eq!(
        "The admission work plan Start fluid resuscitation in Admission runs Fluid \
         resuscitation. Hand off to the ward in Admission hands off to Ward care.",
        image.name,
        "the image is named by its title and its description: {image:?}"
    );
    let images = read(browser, "svg.fui-plangraph-svg[role='img']").await?;
    assert_eq!(2, images.len(), "two drawings: {images:?}");
    let nodes = read(browser, ".fui-plangraph-node > :is(a, g)").await?;
    assert!(nodes.len() >= 40, "every node is drawn: {nodes:?}");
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
    assert!(
        fluids.name.contains("Runs Fluid resuscitation"),
        "{fluids:?}"
    );
    for state in STATES {
        assert!(
            nodes
                .iter()
                .any(|node| node.name.contains(&format!(". {state}."))),
            "a node says {state}"
        );
    }
    for name in MARKED {
        assert!(
            nodes.iter().any(|node| node.name == *name),
            "a node says {name}"
        );
    }
    Ok(())
}

/// Checks the list twins at a phone's width: nested lists, each node's
/// kind a word, each state a word, and each reference a link to the
/// plan's entry.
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
    assert!(kinds.len() >= 40, "every node is listed");
    for kind in kinds {
        let word = kind.text().await?;
        assert!(
            KINDS.iter().any(|known| known.eq_ignore_ascii_case(&word)),
            "a kind is a word: {word}"
        );
    }
    let mut shown = Vec::new();
    for mark in browser
        .driver()
        .find_all(By::Css("#run-plan-pathway .fui-plangraph-run"))
        .await?
    {
        shown.push(mark.text().await?);
    }
    for state in STATES {
        assert!(
            shown.iter().any(|word| word == state),
            "the twin says {state}: {shown:?}"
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
async fn the_plan_graph_speaks_each_kind_state_and_mark_on_the_drawing_and_in_its_list()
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
