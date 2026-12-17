// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The decision table page: the list of findings with the focus it takes,
//! and an entry with a finding focused in its grid.

use std::error::Error;

use ferrohealth_ui::style::Brand;
use thirtyfour::prelude::*;

use super::{focus, shot_of};
use crate::browser::Browser;
use crate::stack::Gallery;

/// The area's states, by the name their images take.
pub(super) const STATES: &[&str] = &["decision-table-entry", "decision-table-findings"];

/// The decision table page: the list of findings focused, then the
/// refused entry focused in its grid.
pub(super) async fn decision_table(
    browser: &Browser,
    gallery: &Gallery,
    brand: Brand,
    theme: &str,
) -> Result<(), Box<dyn Error>> {
    browser
        .goto(&gallery.url(&format!("/{}/forms/table", brand.key())))
        .await?;
    let findings = browser.element(By::Id("decision-table-findings")).await?;
    focus(browser, &findings).await?;
    shot_of(browser, brand, theme, "decision-table-findings", &findings).await?;
    let entry = browser
        .element(By::Css(
            "input[name='/decision_tables/0/rows/2/input_entries/1']",
        ))
        .await?;
    focus(browser, &entry).await?;
    let grid = browser.element(By::Id("decision-table-box")).await?;
    shot_of(browser, brand, theme, "decision-table-entry", &grid).await
}
