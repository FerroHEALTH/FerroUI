// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The template form page: the list of findings inside the record objects
//! with the focus it takes, and the Add menu of an entry's items open.

use std::error::Error;

use ferrohealth_ui::style::Brand;
use thirtyfour::prelude::*;

use super::{CENTRE, escape, focus, hover, press, shot_of, shot_of_view};
use crate::browser::{Browser, until};
use crate::stack::Gallery;

/// The area's states, by the name their images take.
pub(super) const STATES: &[&str] = &["template-form-add-menu", "template-form-findings"];

/// The template form page: the list of findings focused, then the
/// prototype entry's Add menu of items open.
pub(super) async fn template_form(
    browser: &Browser,
    gallery: &Gallery,
    brand: Brand,
    theme: &str,
) -> Result<(), Box<dyn Error>> {
    browser
        .goto(&gallery.url(&format!("/{}/forms/template", brand.key())))
        .await?;
    let findings = browser.element(By::Id("template-form-findings")).await?;
    focus(browser, &findings).await?;
    shot_of(browser, brand, theme, "template-form-findings", &findings).await?;
    let trigger = browser
        .element(By::Css(
            "summary[aria-controls='template-form-c.prototype.0.data.items-add']",
        ))
        .await?;
    press(browser, &trigger).await?;
    let menu = browser
        .element(By::Id("template-form-c.prototype.0.data.items-add"))
        .await?;
    until("the Add menu opens", async || {
        Ok(menu.is_displayed().await?)
    })
    .await?;
    // The section runs taller than the viewport, so the shot is the viewport
    // with the open menu centred in it under its trigger, which keeps the
    // pointer, so no item of the menu is drawn hovered.
    browser
        .driver()
        .execute(CENTRE, vec![menu.to_json()?])
        .await?;
    hover(browser, &trigger).await?;
    shot_of_view(browser, brand, theme, "template-form-add-menu").await?;
    escape(browser).await
}
