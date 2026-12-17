// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! Every page with its script modules refused: its content is all there
//! and its links and forms still lead where they lead.
//!
//! The browser is refused every script module of the library
//! (`/ferrohealth-ui/<version>/scripts/`), the loader among them, as on a
//! page whose modules have not loaded or will not. The interaction
//! contract's floor is what this holds: complete server-rendered HTML, and
//! a link or a form behind every important action (no specification
//! governs this: our own design). A refused module is the one browser error
//! a page may log here.

use std::error::Error;

use ferrohealth_ui::style::Brand;
use serde_json::json;
use thirtyfour::prelude::*;

use crate::browser::{Browser, Keystroke, until, with_browser};
use crate::journeys::{PAGES, SIGN_INS, window};
use crate::journeys_enabled;
use crate::stack::Gallery;

/// The address pattern of the library's script modules.
const MODULES: &str = "*/ferrohealth-ui/*/scripts/*";

/// Refuses the browser every script module.
pub(crate) async fn withhold_the_modules(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let cdp = browser.driver().cdp();
    cdp.send_raw("Network.enable", json!({})).await?;
    cdp.send_raw("Network.setBlockedURLs", json!({ "urls": [MODULES] }))
        .await?;
    Ok(())
}

/// Fails on any browser error other than a refused module, naming `step`.
async fn only_the_modules_refused(browser: &Browser, step: &str) -> Result<(), Box<dyn Error>> {
    let others: Vec<String> = browser
        .console_errors()
        .await?
        .into_iter()
        .filter(|entry| !entry.contains("/scripts/"))
        .collect();
    if others.is_empty() {
        return Ok(());
    }
    Err(format!(
        "the browser logged {} error(s) other than the withheld modules during {step}:\n{}",
        others.len(),
        others.join("\n")
    )
    .into())
}

/// Leaves the page for a blank one, so a refused module logs its refusal
/// before the journey ends or never; then fails on any error but a refused
/// module, naming `step`.
pub(crate) async fn leave(browser: &Browser, step: &str) -> Result<(), Box<dyn Error>> {
    browser.goto("about:blank").await?;
    only_the_modules_refused(browser, step).await
}

/// The trimmed text of the element `by` names, waiting for it.
async fn text_of(browser: &Browser, by: By) -> Result<String, Box<dyn Error>> {
    Ok(browser.element(by).await?.text().await?.trim().to_owned())
}

/// The tables page's plain change says the value before and its word in
/// the server HTML.
async fn plain_change_floor(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let was = browser
        .element(By::Css("del.fui-change-plain"))
        .await?
        .prop("textContent")
        .await?
        .unwrap_or_default();
    assert!(
        was.contains("was") && was.contains("30s"),
        "a plain change says the value before and its word: {was}"
    );
    Ok(())
}

/// Reaches each view of the code page's document pane through its link,
/// and its other format through the format's link.
async fn document_views(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let highlighted = browser.element(By::Id("document-highlighted")).await?;
    let raw = browser.element(By::Id("document-raw")).await?;
    assert!(
        !raw.is_displayed().await?,
        "the raw view waits for its link"
    );
    browser
        .element(By::Css(".fui-document-switch a[data-view='raw']"))
        .await?
        .click()
        .await?;
    until("the raw view shows by its link", async || {
        Ok(raw.is_displayed().await? && !highlighted.is_displayed().await?)
    })
    .await?;
    let rendered = browser.element(By::Id("document-rendered")).await?;
    browser
        .element(By::Css(".fui-document-switch a[data-view='rendered']"))
        .await?
        .click()
        .await?;
    until("the rendered view shows by its link", async || {
        Ok(rendered.is_displayed().await? && !raw.is_displayed().await?)
    })
    .await?;
    browser
        .element(By::XPath(
            "//nav[contains(@class, 'fui-segmented')]/a[text() = 'XML']",
        ))
        .await?
        .click()
        .await?;
    browser
        .element(By::Css("#document-highlighted .fui-tok-tag"))
        .await?;
    for button in browser
        .driver()
        .find_all(By::Css(".fui-document button"))
        .await?
    {
        assert!(
            !button.is_displayed().await?,
            "no control in the pane that works only with script shows"
        );
    }
    copy_waits(browser, "document-copy").await
}

/// Scrolls the element `by` names to the middle of the viewport, clear of
/// the sticky top bar, and clicks it.
async fn press(browser: &Browser, by: By) -> Result<(), Box<dyn Error>> {
    let element = browser.element(by).await?;
    browser
        .driver()
        .execute(
            "arguments[0].scrollIntoView({block: 'center'});",
            vec![element.to_json()?],
        )
        .await?;
    element.click().await?;
    Ok(())
}

/// Checks that the overlays page's confirmation trigger is there and its
/// More opens with no script.
async fn more_opens(browser: &Browser) -> Result<(), Box<dyn Error>> {
    browser
        .element(By::Css("button[commandfor='reload-set']"))
        .await?;
    let more = browser
        .element(By::Css("summary[aria-controls='overlays-more']"))
        .await?;
    more.click().await?;
    let item = browser
        .element(By::XPath(
            "//div[@id = 'overlays-more']//a[@role = 'menuitem']",
        ))
        .await?;
    assert!(item.is_displayed().await?, "More opens with no script");
    more.click().await?;
    Ok(())
}

/// Checks that the item whose answer opens in a new window is a plain form
/// post: with no script it shows in its open menu, and choosing it opens
/// the answer in a new window while the page stays (#685).
async fn launch_opens(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let more = browser
        .element(By::Css("summary[aria-controls='alone-more']"))
        .await?;
    more.scroll_into_view().await?;
    more.click().await?;
    let launch = browser
        .element(By::Css(
            "#alone-more form[target='_blank'][rel='noopener'] button[type='submit']",
        ))
        .await?;
    assert!(
        launch.is_displayed().await?,
        "the launch item shows with no script"
    );
    let page = browser.driver().current_url().await?;
    let home = browser.driver().window().await?;
    let before = browser.driver().windows().await?;
    launch.click().await?;
    let mut opened = None;
    until("the launch opens a new window with no script", async || {
        let now = browser.driver().windows().await?;
        opened = now.into_iter().find(|handle| !before.contains(handle));
        Ok(opened.is_some())
    })
    .await?;
    assert_eq!(
        page,
        browser.driver().current_url().await?,
        "the page stays where it was"
    );
    let opened = opened.ok_or("no new window")?;
    browser.driver().switch_to_window(opened).await?;
    browser.driver().close_window().await?;
    browser.driver().switch_to_window(home).await?;
    more.click().await?;
    Ok(())
}

/// Checks that the side panel's opener is a link to its content's route,
/// and the button that opens it in place waits for its module.
async fn side_panel_floor(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let link = browser
        .element(By::Css("main a[href$='/overlays/access']"))
        .await?;
    assert!(link.is_displayed().await?, "the opener is a link");
    let button = browser
        .element(By::Css(
            "button[commandfor='access'][aria-controls='access']",
        ))
        .await?;
    assert!(
        !button.is_displayed().await?,
        "the panel's button waits for its module"
    );
    Ok(())
}

/// Checks that a setting's key reads as text and its copy button waits
/// for the scripts.
async fn key_hint_floor(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let key = browser
        .element(By::Css(".fui-key-hint.is-text code"))
        .await?;
    let text = key.prop("textContent").await?.unwrap_or_default();
    assert!(!text.is_empty(), "the key reads as text");
    let hint = browser.element(By::Css("button.fui-key-hint")).await?;
    assert!(
        hint.attr("hidden").await?.is_some(),
        "the key's copy button waits for its module"
    );
    Ok(())
}

/// Checks that the Copy button `id` waits hidden, its text on the page.
async fn copy_waits(browser: &Browser, id: &str) -> Result<(), Box<dyn Error>> {
    let copy = browser.element(By::Id(id)).await?;
    assert!(!copy.is_displayed().await?, "{id} waits for its module");
    Ok(())
}

/// Checks that each line chart shows its colour key to a sighted reader,
/// one key per series it draws.
async fn colour_key(browser: &Browser) -> Result<(), Box<dyn Error>> {
    browser.element(By::Css("main svg")).await?;
    let charts = browser
        .driver()
        .find_all(By::Css("figure.fui-chart:has(.fui-legend)"))
        .await?;
    assert_eq!(2, charts.len(), "the page draws two line charts");
    for chart in charts {
        let series = chart.find_all(By::Css("[data-series-lines]")).await?;
        let keys = chart.find_all(By::Css(".fui-legend-key")).await?;
        assert_eq!(
            series.len(),
            keys.len(),
            "the colour key names every series"
        );
        assert!(!keys.is_empty(), "a chart has a key");
        for key in keys {
            assert!(key.is_displayed().await?, "a sighted reader sees the key");
        }
    }
    Ok(())
}

/// Checks the forms page's date fields with no script: a date field
/// is its typed text with the calendar disabled and saying to type the
/// date (R23), and a range shows its From and To fields in its button's
/// place (R22).
async fn date_fields(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let from = browser.element(By::Id("audit-from")).await?;
    assert_eq!(Some(String::from("2026-10-14")), from.prop("value").await?);
    let calendar = from.find(By::XPath("following-sibling::button")).await?;
    assert!(!calendar.is_enabled().await?, "the calendar is disabled");
    assert!(
        calendar
            .attr("aria-label")
            .await?
            .is_some_and(|name| name.starts_with("Type the date")),
        "the calendar's name says to type the date"
    );
    assert!(
        browser
            .element(By::Id("audit-range-from"))
            .await?
            .is_displayed()
            .await?
    );
    assert!(
        browser
            .element(By::Id("audit-range-to"))
            .await?
            .is_displayed()
            .await?
    );
    Ok(())
}

/// Checks the forms page with no script: the combobox's native select,
/// the editor's text and the date fields.
async fn forms_content(browser: &Browser) -> Result<(), Box<dyn Error>> {
    // The combobox's native select stands until its module runs,
    // so finding it proves the modules were withheld.
    browser.element(By::Css("select#choose-system")).await?;
    let draft = browser.element(By::Id("gallery-draft")).await?;
    let held = draft.prop("value").await?.unwrap_or_default();
    assert!(!held.is_empty(), "the editor shows its text");
    // The editor takes keys and shows what was typed (#356).
    draft.send_keys("# typed").await?;
    let typed = draft.prop("value").await?.unwrap_or_default();
    assert!(typed.contains("# typed"), "the editor takes keys: {typed}");
    let ink = draft.css_value("color").await?;
    assert!(
        !ink.contains("rgba(0, 0, 0, 0)") && ink != "transparent",
        "the editor shows its own text: {ink}"
    );
    date_fields(browser).await?;
    masked_field(browser).await
}

/// Checks the masked identifier with no script: it stays masked, and
/// its eye is disabled and says why.
async fn masked_field(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let input = browser.element(By::Id("edge-identifier")).await?;
    input.send_keys("123456782").await?;
    assert_eq!(Some(String::from("password")), input.attr("type").await?);
    let eye = browser
        .element(By::Css("#edge-identifier + button"))
        .await?;
    assert!(!eye.is_enabled().await?, "the eye is disabled");
    assert!(
        eye.attr("aria-label")
            .await?
            .is_some_and(|name| name.starts_with("The text stays masked")),
        "the eye's name says the field stays masked"
    );
    Ok(())
}

/// Checks that the tab of Your preferences at `page` offers its
/// preferences as plain forms, each posted by its Save button.
async fn preferences_content(browser: &Browser, page: &str) -> Result<(), Box<dyn Error>> {
    let control = match page {
        "/preferences" => "form.fui-preference-form input[type='radio'][name='theme']",
        "/preferences/language" => "form.fui-preference-form select[name='week-start']",
        _ => "form.fui-preference-form select[name='hints']",
    };
    browser.element(By::Css(control)).await?;
    let save = browser
        .element(By::Css("form.fui-preference-form button[type='submit']"))
        .await?;
    assert!(
        save.is_displayed().await?,
        "a preference posts through its Save button with no script"
    );
    if page == "/preferences/language" {
        browser
            .element(By::Css("form.fui-menu-form input[name='language']"))
            .await?;
    }
    browser
        .element(By::Css("button[commandfor='preferences-reset']"))
        .await?;
    Ok(())
}

/// Chooses the compact density on Your preferences through its Save button,
/// then resets every preference through the confirmation.
async fn preferences_post_and_reset(
    browser: &Browser,
    gallery: &Gallery,
) -> Result<(), Box<dyn Error>> {
    browser.goto(&gallery.url("/ferrofed/preferences")).await?;
    press(
        browser,
        By::XPath("//label[contains(@class, 'fui-choice-card')][input[@value = 'compact']]"),
    )
    .await?;
    let save = browser
        .element(By::XPath(
            "//form[contains(@class, 'fui-preference-form')][.//input[@value = 'compact']]//button[@type = 'submit']",
        ))
        .await?;
    browser.click_and_load(&save).await?;
    browser
        .at(&gallery.url("/ferrofed/preferences?saved=density"))
        .await?;
    browser.element(By::Css("output.fui-setting-saved")).await?;
    browser
        .element(By::Css(r#"html[data-density="compact"]"#))
        .await?;
    press(browser, By::Css("button[commandfor='preferences-reset']")).await?;
    let confirm = browser
        .element(By::XPath(
            "//dialog[@id = 'preferences-reset']//button[@type = 'submit']",
        ))
        .await?;
    until("the reset dialog opens", async || {
        Ok(confirm.is_displayed().await?)
    })
    .await?;
    browser.click_and_load(&confirm).await?;
    browser
        .element(By::Css(
            r#"html[data-density="comfortable"][data-theme="system"]"#,
        ))
        .await?;
    Ok(())
}

/// Checks that the file line's How configuration works opens its
/// informational dialog with no script, and that Close closes it.
async fn file_line_opens_its_dialog(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let how = browser
        .element(By::Css(
            ".fui-settings-panel-intro button.fui-link-button[command='show-modal']",
        ))
        .await?;
    how.scroll_into_view().await?;
    how.click().await?;
    let dialog = browser.element(By::Id("how-configuration")).await?;
    until("the file line opens the dialog", async || {
        Ok(dialog.is_displayed().await?)
    })
    .await?;
    dialog
        .find(By::Css("button[command='close']"))
        .await?
        .click()
        .await?;
    until("Close closes it", async || {
        Ok(!dialog.is_displayed().await?)
    })
    .await
}

/// Checks what the page template at `page` must show with no script.
async fn templates_content(browser: &Browser, page: &str) -> Result<(), Box<dyn Error>> {
    match page {
        "/templates/list" | "/templates/list-tabs" => {
            let rows = browser
                .driver()
                .find_all(By::Css(".fui-worklist tbody tr"))
                .await?;
            assert_eq!(5, rows.len(), "the list shows its five locations");
        }
        "/templates/list-many" => {
            browser.element(By::Css(".fui-filter-chip a[href]")).await?;
            browser.element(By::Css(".fui-list-foot a[href]")).await?;
        }
        "/templates/list-empty" => {
            browser
                .element(By::Css(".fui-transform-empty a[href]"))
                .await?;
        }
        "/templates/detail" => {
            browser.element(By::Css(".fui-crumbs a[href]")).await?;
            browser.element(By::Css(".fui-stepper a[href]")).await?;
        }
        "/templates/settings" => {
            key_hint_floor(browser).await?;
            browser.text("p", "Set in").await?;
            file_line_opens_its_dialog(browser).await?;
        }
        "/templates/settings-managed" => {
            browser.element(By::Css(".fui-revision-compact")).await?;
        }
        "/templates/about" => {
            browser.element(By::Css("a[download]")).await?;
            copy_waits(browser, "about-copy").await?;
            let shown = text_of(browser, By::Css(".fui-self-description")).await?;
            assert!(!shown.is_empty(), "the self-description shows");
        }
        "/templates/bad-request" | "/templates/forbidden" | "/templates/not-found" => {
            browser
                .element(By::Css(".fui-status-page a.fui-button-primary[href]"))
                .await?;
        }
        other => return Err(format!("no content check for the page {other:?}").into()),
    }
    Ok(())
}

/// Checks that the clinical reading draws a coded value as an inline M2
/// coding with its code and terminology.
async fn clinical_codings(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let coded = text_of(
        browser,
        By::Css(".fui-reading .fui-coding.fui-coding-inline"),
    )
    .await?;
    assert!(
        coded.contains("238") && coded.contains("openehr"),
        "a coded value is an M2 coding with its code and system: {coded}"
    );
    Ok(())
}

/// Checks what the terminology page must show with no script: the
/// version select opens its menu of links, and every Remove and Add of the
/// repeatable rows is a submit button of the form around it.
async fn terminology_content(browser: &Browser) -> Result<(), Box<dyn Error>> {
    // NOTE: console-ui.md §1: a `<details>` opens with no script, and each root is a link.
    let select = browser
        .element(By::Css("summary.fui-version-select"))
        .await?;
    select.click().await?;
    let root = browser
        .element(By::Css(
            "#fhir-version a[role='menuitemradio'][href$='?fhir=R5']",
        ))
        .await?;
    assert!(
        root.is_displayed().await?,
        "the version menu opens with no script"
    );
    select.click().await?;
    let buttons = browser
        .driver()
        .find_all(By::Css(
            "form [data-repeat='remove'], form [data-repeat='add']",
        ))
        .await?;
    assert!(
        buttons.len() >= 4,
        "the composer's and the editor's rows post"
    );
    for button in buttons {
        assert_eq!(
            Some(String::from("submit")),
            button.attr("type").await?,
            "Remove and Add post the form"
        );
    }
    browser
        .element(By::Css(".fui-root-matrix td.is-none"))
        .await?;
    Ok(())
}

/// Checks what the overlays page must show with no script: the More
/// menu and the side panel open, and the legend's opener waits hidden.
async fn overlays_content(browser: &Browser) -> Result<(), Box<dyn Error>> {
    more_opens(browser).await?;
    let copy = browser
        .element(By::Css("#alone-more button[data-fui-copy]"))
        .await?;
    assert!(
        copy.attr("hidden").await?.is_some(),
        "the copy item, which needs its script, waits hidden"
    );
    launch_opens(browser).await?;
    side_panel_floor(browser).await?;
    let opener = browser.element(By::Id("open-shortcuts")).await?;
    assert!(
        !opener.is_displayed().await?,
        "the legend's opener, which needs its script, waits hidden"
    );
    browser.element(By::Css(".fui-shortcut-hint kbd")).await?;
    Ok(())
}

/// The topology's floor (`console-ui.md` §1): the zoom waits for the
/// script and says why, and the quick looks, the views and the List twin
/// are there as links.
async fn topology_floor(browser: &Browser) -> Result<(), Box<dyn Error>> {
    let zoom = browser.element(By::Css("button[data-zoom='in']")).await?;
    assert!(zoom.attr("disabled").await?.is_some(), "the zoom waits");
    assert!(
        zoom.attr("title").await?.is_some_and(|why| !why.is_empty()),
        "it says why"
    );
    browser
        .element(By::Css(".fui-tnode-info a[href*='look=node-b']"))
        .await?;
    browser
        .element(By::Css(".fui-view-switch a[href*='view=list']"))
        .await?;
    let rows = browser
        .driver()
        .find_all(By::Css(".fui-topology-list [role='treeitem']"))
        .await?;
    assert!(!rows.is_empty(), "the List twin holds the graph");
    Ok(())
}

/// The overview's floor: its first keyboard tab's panel shows, the phone's
/// tab select waits, and every binder tab is a link.
async fn overview_floor(browser: &Browser) -> Result<(), Box<dyn Error>> {
    assert!(
        browser
            .element(By::Id("answer-panel-0"))
            .await?
            .is_displayed()
            .await?,
        "the first keyboard tab's panel shows"
    );
    // NOTE: console-ui.md §1: the phone's tab select waits disabled, and
    // every binder tab is a link to its own route.
    let select = browser.element(By::Css(".fui-tabs-select select")).await?;
    assert!(
        select.attr("disabled").await?.is_some(),
        "the tab select cannot work yet"
    );
    browser
        .element(By::Css(
            "nav.fui-tabs a[href='?tab=commit'][data-tab='commit']",
        ))
        .await?;
    Ok(())
}

/// Checks the tree form page, the template form page or the decision
/// table page at `page` with the modules refused.
async fn tree_forms_floor(browser: &Browser, page: &str) -> Result<(), Box<dyn Error>> {
    match page {
        "/forms/template" => crate::template_form::floor(browser).await,
        "/forms/table" => crate::decision_table::floor(browser).await,
        "/forms/tree" => crate::tree_form::floor(browser).await,
        other => Err(format!("no content check for the form page {other:?}").into()),
    }
}

/// Checks what a brand's page at `page` must show with no script,
/// beyond its heading and its navigation.
async fn page_content(browser: &Browser, page: &str) -> Result<(), Box<dyn Error>> {
    match page {
        "" => overview_floor(browser).await?,
        "/forms" => {
            forms_content(browser).await?;
            crate::records::identifiers_floor(browser).await?;
        }
        "/tables" => {
            browser.text("output", "1-25 of 137").await?;
            let rows = browser
                .driver()
                .find_all(By::XPath("(//table)[1]/tbody/tr"))
                .await?;
            assert_eq!(25, rows.len(), "the first table shows its page");
            crate::records::worklist_floor(browser).await?;
            plain_change_floor(browser).await?;
        }
        "/code" => {
            let shown = text_of(browser, By::Id("document-highlighted")).await?;
            assert!(!shown.is_empty(), "the document pane shows its document");
            document_views(browser).await?;
            copy_waits(browser, "file-copy").await?;
            let removed = browser
                .element(By::Css(".fui-linediff .fui-diff-removed"))
                .await?
                .prop("textContent")
                .await?
                .unwrap_or_default();
            assert!(
                removed.contains("removed") && removed.contains("version: 1.2.0"),
                "the line diff draws its removed line and its word: {removed}"
            );
        }
        "/configuration" => crate::configuration::config_floor(browser).await?,
        "/find" => find_page_in_flow(browser).await?,
        "/configuration/provisioned" => crate::configuration::provisioned_floor(browser).await?,
        "/operations" => {
            // NOTE: console-ui.md §5: a text area carries its text in the server HTML, so
            // Run posts the input with no script.
            let input = browser.element(By::Id("pair-answered-input")).await?;
            assert!(
                input
                    .prop("value")
                    .await?
                    .is_some_and(|text| text.contains("ctx/language")),
                "the input pane's editor holds its text"
            );
            browser
                .element(By::Css("#pair-answered-run[type='submit']"))
                .await?;
            let raw = text_of(browser, By::Css(".fui-hl7-raw")).await?;
            assert!(raw.starts_with("MSH|"), "the raw message shows: {raw}");
        }
        "/clinical" => {
            // NOTE: console-ui.md §1: At a time, the switch and the builder are links
            // and forms, so each works with no script.
            let subject = text_of(browser, By::Css("#subject .fui-subject")).await?;
            assert!(
                subject.contains("demo.hospital.mrn"),
                "the subject line names the namespace: {subject}"
            );
            clinical_codings(browser).await?;
            browser
                .element(By::Css(
                    "form.fui-at-time[method='get'] button[type='submit']",
                ))
                .await?;
            browser
                .element(By::Css("#results nav.fui-segmented a[aria-current='true']"))
                .await?;
            browser
                .element(By::Css(
                    "#query button[type='submit'][name='remove'][value='c1']",
                ))
                .await?;
        }
        "/terminology" => terminology_content(browser).await?,
        "/overlays" => overlays_content(browser).await?,
        "/federation" => topology_floor(browser).await?,
        "/charts" => {
            colour_key(browser).await?;
            crate::widgets::busy_flow_unfolds(browser, false).await?;
            crate::plan_graph::floor(browser).await?;
        }
        "/layouts" => {
            let items = browser
                .driver()
                .find_all(By::Css("#gallery-tree [role='treeitem']"))
                .await?;
            assert!(!items.is_empty(), "the tree shows its items");
            crate::widgets::help_switch_journey(browser).await?;
        }
        form if form.starts_with("/forms/") => tree_forms_floor(browser, form).await?,
        "/trees" => trees_content(browser).await?,
        "/preferences" | "/preferences/language" | "/preferences/keyboard" => {
            preferences_content(browser, page).await?;
        }
        templates if templates.starts_with("/templates/") => {
            templates_content(browser, templates).await?;
        }
        other => return Err(format!("no content check for the page {other:?}").into()),
    }
    Ok(())
}

#[tokio::test(flavor = "multi_thread")]
async fn every_page_keeps_its_content_with_the_modules_refused() -> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        withhold_the_modules(browser).await?;
        browser.goto(&gallery.url("/")).await?;
        browser.text("p", "Choose a brand").await?;
        for brand in Brand::ALL {
            browser
                .element(By::Css(format!("a[href='/{}']", brand.key())))
                .await?;
        }
        only_the_modules_refused(browser, "the front page").await?;
        for brand in Brand::ALL {
            for &page in PAGES {
                let path = format!("/{}{page}", brand.key());
                browser.goto(&gallery.url(&path)).await?;
                let heading = text_of(browser, By::Css("main h1")).await?;
                assert!(!heading.is_empty(), "{path} has a heading");
                let current = browser
                    .element(By::Css("#sidebar a[aria-current='page']"))
                    .await?;
                // A section's entry (Your preferences) marks each of its tabs.
                let marked = current.attr("href").await?.unwrap_or_default();
                assert!(
                    marked == path || path.starts_with(&format!("{marked}/")),
                    "the navigation marks {path}, not {marked}"
                );
                browser.element(By::Css("footer")).await?;
                page_content(browser, page).await?;
                only_the_modules_refused(browser, &path).await?;
            }
            for variant in SIGN_INS {
                let path = format!("/sign-in/{}/{variant}", brand.key());
                browser.goto(&gallery.url(&path)).await?;
                browser.element(By::Css(".fui-sign-in h1")).await?;
                browser
                    .element(By::Css(
                        ".fui-sign-in a.fui-button-primary, .fui-sign-in button.fui-button-primary",
                    ))
                    .await?;
                if variant != "provider" {
                    let notice = text_of(browser, By::Id("sign-in-notice")).await?;
                    assert!(!notice.is_empty(), "{path} names its state");
                }
                if variant == "basic" || variant == "locked" {
                    let form = browser
                        .element(By::Css(".fui-sign-in form[method='post']"))
                        .await?;
                    form.find(By::Css("input[autocomplete='username']")).await?;
                    form.find(By::Css("input[autocomplete='current-password']"))
                        .await?;
                } else {
                    assert!(
                        browser
                            .driver()
                            .find_all(By::Css("input[type='password']"))
                            .await?
                            .is_empty(),
                        "{path} holds no password field"
                    );
                }
                only_the_modules_refused(browser, &path).await?;
            }
        }
        // The page the gallery does not serve answers 404, which the browser
        // logs beside the withheld bundle.
        browser.goto(&gallery.url("/nowhere")).await?;
        browser.element(By::Css("a[href='/']")).await?;
        browser.goto("about:blank").await?;
        let others: Vec<String> = browser
            .console_errors()
            .await?
            .into_iter()
            .filter(|entry| !entry.contains("/scripts/") && !entry.contains("/nowhere - "))
            .collect();
        assert!(others.is_empty(), "the 404 page logged {others:?}");
        Ok(())
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn links_lead_on_with_the_modules_refused() -> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        withhold_the_modules(browser).await?;
        // The navigation's links load their page and mark it.
        browser.goto(&gallery.url("/ferrobridge")).await?;
        browser.follow("Tables and paging").await?;
        browser.at(&gallery.url("/ferrobridge/tables")).await?;
        browser
            .element(By::Css(
                "#sidebar a[aria-current='page'][href='/ferrobridge/tables']",
            ))
            .await?;
        // The link pager is links, and the sortable header a GET form.
        browser
            .element(By::XPath(
                "//nav[@aria-label = 'Pages of the mapping files']//a[contains(., 'Next')]",
            ))
            .await?
            .click()
            .await?;
        browser.text("output", "26-50 of 137").await?;
        browser
            .element(By::XPath("(//table)[1]//th[contains(., 'Lines')]//button"))
            .await?
            .click()
            .await?;
        browser
            .element(By::XPath(
                "//th[@aria-sort = 'ascending' and contains(., 'Lines')]",
            ))
            .await?;
        // The brand switch, in the navigation since the sixth brand, is links
        // to the same page.
        browser
            .element(By::Css("#sidebar a[href='/ferrofed/tables']"))
            .await?
            .click()
            .await?;
        browser.at(&gallery.url("/ferrofed/tables")).await?;
        // A concept is a link, and the server draws it selected.
        browser.goto(&gallery.url("/ferroehr/layouts")).await?;
        browser
            .element(By::Css("a[href='/ferroehr/layouts?concept=SYN-110']"))
            .await?
            .click()
            .await?;
        browser
            .at(&gallery.url("/ferroehr/layouts?concept=SYN-110"))
            .await?;
        browser.text("h2", "SYN-110").await?;
        // A tree folds by its toggle's link, and the server reads the level.
        browser
            .goto(&gallery.url("/ferroterm/trees?open=SF-1000&concept=SF-1000"))
            .await?;
        browser
            .element(By::Css(
                "#trees-deep a.fui-tree-toggle[aria-label='Expand Finding of the skin']",
            ))
            .await?
            .click()
            .await?;
        browser.text("a", "Rash").await?;
        browser
            .element(By::Css(
                "#trees-deep a.fui-tree-toggle[aria-label='Collapse Finding of the skin']",
            ))
            .await?;
        // The side panel's opener leads to its content's own page.
        browser.goto(&gallery.url("/ferrofed/overlays")).await?;
        browser
            .element(By::Css("main a[href='/ferrofed/overlays/access']"))
            .await?
            .click()
            .await?;
        browser
            .at(&gallery.url("/ferrofed/overlays/access"))
            .await?;
        browser.text("h1", "Access").await?;
        browser.text("dd", "Synthetic operator").await?;
        leave(browser, "the links").await
    })
    .await
}

/// The trees page with no script: every tree draws its items, the
/// concept browser's toggles are links, and the edit's actions are submit
/// buttons of its form.
async fn trees_content(browser: &Browser) -> Result<(), Box<dyn Error>> {
    for tree in [
        "trees-deep",
        "trees-long",
        "trees-directory",
        "trees-directory-edit",
        "trees-paths",
    ] {
        let items = browser
            .driver()
            .find_all(By::Css(format!("#{tree} [role='treeitem']")))
            .await?;
        assert!(!items.is_empty(), "the tree {tree} shows its items");
    }
    browser
        .element(By::Css("#trees-deep a.fui-tree-toggle[href*='open=']"))
        .await?;
    browser.text("li", "Reading the children").await?;
    browser
        .element(By::Css(
            "form #trees-directory-edit button[type='submit'][name='rename'][value='follow-up']",
        ))
        .await?;
    Ok(())
}

/// Follows a hit of the find page and saves through the docked bar, both
/// drawn by the server.
async fn answer_and_dock(browser: &Browser, gallery: &Gallery) -> Result<(), Box<dyn Error>> {
    // The find page lists the hits in the page, each a link.
    browser
        .goto(&gallery.url("/ferrofed/find?q=synthetic-00"))
        .await?;
    browser
        .element(By::Css(
            "main .fui-find-results a.fui-hit[href$='synthetic-001.model.yml']",
        ))
        .await?
        .click()
        .await?;
    browser
        .at(&gallery.url("/ferrofed/tables?q=synthetic-001.model.yml"))
        .await?;
    // The docked bar's decisions submit the form they name.
    browser
        .goto(&gallery.url("/ferrofed/forms?dock=missing"))
        .await?;
    browser
        .element(By::Id("dock-reason"))
        .await?
        .send_keys("Synthetic night thresholds")
        .await?;
    browser
        .element(By::Css("button[value='save']"))
        .await?
        .click()
        .await?;
    browser
        .text("output", "Saved: the settings apply at once.")
        .await?;
    // Discard leaves the form with its required field emptied (#357).
    browser
        .goto(&gallery.url("/ferrofed/forms?dock=idle"))
        .await?;
    browser
        .element(By::Id("long-field-1"))
        .await?
        .clear()
        .await?;
    browser
        .element(By::Css("button[value='discard']"))
        .await?
        .click()
        .await?;
    until("Discard leaves the form", async || {
        Ok(browser
            .driver()
            .current_url()
            .await?
            .as_str()
            .contains("decision=discard"))
    })
    .await?;
    Ok(())
}

/// Checks the find page draws its results in the page: under its heading,
/// in the flow, with no search panel open over them.
async fn find_page_in_flow(browser: &Browser) -> Result<(), Box<dyn Error>> {
    browser
        .element(By::Css("main .fui-find-results a.fui-hit"))
        .await?;
    let (below, flowing, overlaid): (bool, bool, bool) = browser
        .driver()
        .execute(
            r"const heading = document.querySelector('main h1').getBoundingClientRect();
            const results = document.querySelector('main .fui-find-results');
            const panel = document.querySelector('.fui-search-results');
            return [results.getBoundingClientRect().top >= heading.bottom,
              getComputedStyle(results).position === 'static',
              !!panel && panel.checkVisibility()];",
            vec![],
        )
        .await?
        .convert()?;
    assert!(below, "the results start under the page's heading");
    assert!(flowing, "the results are in the flow");
    assert!(!overlaid, "no panel opens over the find page");
    Ok(())
}

#[tokio::test(flavor = "multi_thread")]
async fn forms_post_and_submit_with_the_modules_refused() -> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        withhold_the_modules(browser).await?;
        browser
            .driver()
            .cdp()
            .send_raw(
                "Emulation.setEmulatedMedia",
                json!({ "features": [{ "name": "prefers-color-scheme", "value": "light" }] }),
            )
            .await?;
        // The search box is a GET form to the find page, which lists the
        // results in the page under its heading, never as an overlay.
        browser.goto(&gallery.url("/ferrofed/tables")).await?;
        let search = browser.element(By::Id("gallery-search")).await?;
        search.send_keys("synthetic-007").await?;
        browser.press_and_load(&Keystroke::enter()).await?;
        browser
            .at(&gallery.url("/ferrofed/find?q=synthetic-007"))
            .await?;
        find_page_in_flow(browser).await?;
        answer_and_dock(browser, &gallery).await?;
        // The user menu opens as a popover, its theme posts, and the page
        // comes back in the choice; so does the density on Your preferences,
        // posted by its Save button.
        browser.goto(&gallery.url("/ferrofed")).await?;
        browser
            .element(By::Css("button[popovertarget='user-menu']"))
            .await?
            .click()
            .await?;
        let dark = browser
            .element(By::Css("#user-menu button[name='theme'][value='dark']"))
            .await?;
        until("the user menu opens", async || {
            Ok(dark.is_displayed().await?)
        })
        .await?;
        browser.click_and_load(&dark).await?;
        browser
            .element(By::Css(r#"html[data-theme="dark"]"#))
            .await?;
        preferences_post_and_reset(browser, &gallery).await?;
        // The sidebar's Collapse posts, and the page comes back as the rail.
        let collapse = browser
            .element(By::XPath("//button[@name = 'sidebar' and @value = 'rail']"))
            .await?;
        browser.click_and_load(&collapse).await?;
        browser
            .element(By::Css("#sidebar.fui-sidebar-rail"))
            .await?;
        // Sign out posts and leads to the signed-out card.
        browser
            .element(By::Css("button[popovertarget='user-menu']"))
            .await?
            .click()
            .await?;
        let out = browser
            .element(By::XPath(
                "//*[@id = 'user-menu']//button[contains(., 'Sign out')]",
            ))
            .await?;
        until("the user menu opens again", async || {
            Ok(out.is_displayed().await?)
        })
        .await?;
        out.click().await?;
        browser
            .at(&gallery.url("/sign-in/ferrofed/signed-out"))
            .await?;
        // A history filter's range posts its From and To fields as typed.
        browser.goto(&gallery.url("/ferropix/forms")).await?;
        let from = browser.element(By::Id("audit-range-from")).await?;
        from.clear().await?;
        from.send_keys("2026-10-01").await?;
        let to = browser.element(By::Id("audit-range-to")).await?;
        to.clear().await?;
        to.send_keys("2026-10-07").await?;
        browser
            .element(By::XPath(
                "//form[@id = 'date-range']//button[@type = 'submit']",
            ))
            .await?
            .click()
            .await?;
        browser
            .at(&gallery.url("/ferropix/forms?from=2026-10-01&to=2026-10-07#date-range"))
            .await?;
        leave(browser, "the forms").await
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn the_code_editor_posts_its_draft_unchanged_with_the_modules_refused()
-> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        withhold_the_modules(browser).await?;
        browser.goto(&gallery.url("/ferrobridge/forms")).await?;
        let draft = browser.element(By::Id("gallery-mapping")).await?;
        assert_eq!(
            Some(String::from(ferrohealth_ui_gallery::data::DRAFT_TEXT)),
            draft.prop("value").await?,
            "the server wrote the draft into its text area, markup and all"
        );
        let check = browser
            .element(By::XPath(
                "//form[.//textarea[@id = 'gallery-mapping']]//button[@type = 'submit']",
            ))
            .await?;
        browser.click_and_load(&check).await?;
        browser.at(&gallery.url("/draft")).await?;
        browser.element(By::Id("received")).await?;
        let received = browser
            .driver()
            .execute(
                "return document.getElementById('received').textContent;",
                Vec::new(),
            )
            .await?;
        assert_eq!(
            Some(ferrohealth_ui_gallery::data::DRAFT_TEXT),
            received.json().as_str(),
            "the server received the draft unchanged"
        );
        leave(browser, "the code editor's post").await
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn an_action_answer_is_drawn_on_its_page_with_the_modules_refused()
-> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        withhold_the_modules(browser).await?;
        browser.goto(&gallery.url("/ferrobridge/forms")).await?;
        browser
            .element(By::Id("answer-note"))
            .await?
            .send_keys("three little words")
            .await?;
        let check = browser
            .element(By::Css("#answer-form button[type='submit']"))
            .await?;
        browser.click_and_load(&check).await?;
        assert_eq!(
            "The note has 3 words.",
            text_of(browser, By::Id("note-answer")).await?,
            "the page the form was drawn on shows the function's answer"
        );
        assert_eq!(
            Some(String::from("three little words")),
            browser
                .element(By::Id("answer-note"))
                .await?
                .prop("value")
                .await?,
            "the posted note is kept in its field"
        );
        browser.at(&gallery.url("/ferrobridge/forms")).await?;
        let field = browser.element(By::Id("answer-note")).await?;
        field.clear().await?;
        let check = browser
            .element(By::Css("#answer-form button[type='submit']"))
            .await?;
        browser.click_and_load(&check).await?;
        assert_eq!(
            "The note is empty.",
            text_of(browser, By::Id("note-answer")).await?,
            "a refusal is drawn on the page too"
        );
        leave(browser, "the answered action").await
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn popovers_open_with_the_modules_refused() -> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        withhold_the_modules(browser).await?;
        // The user menu is a popover the browser opens.
        browser.goto(&gallery.url("/ferrofed")).await?;
        browser
            .element(By::Css("button[popovertarget='user-menu']"))
            .await?
            .click()
            .await?;
        let menu = browser.element(By::Id("user-menu")).await?;
        until("the user menu opens", async || {
            Ok(menu.is_displayed().await?)
        })
        .await?;
        // A confirmation dialog is a modal dialog its trigger opens, and
        // Escape closes.
        browser.goto(&gallery.url("/ferrofed/overlays")).await?;
        browser
            .element(By::Css("button[commandfor='reload-set']"))
            .await?
            .click()
            .await?;
        let dialog = browser.element(By::Id("reload-set")).await?;
        until("the confirmation opens", async || {
            Ok(dialog.is_displayed().await?)
        })
        .await?;
        browser
            .driver()
            .action_chain()
            .send_keys(Key::Escape)
            .perform()
            .await?;
        until("Escape closes the confirmation", async || {
            Ok(!dialog.is_displayed().await?)
        })
        .await?;
        // The popover form is a modal dialog its trigger opens.
        browser
            .element(By::Css("button[commandfor='save-query']"))
            .await?
            .click()
            .await?;
        let form = browser.element(By::Id("save-query")).await?;
        until("the popover form opens", async || {
            Ok(form.is_displayed().await?)
        })
        .await?;
        // On a narrow screen the drawer is a popover the menu button opens,
        // and its links still lead on.
        window(browser, 600, 900).await?;
        browser.goto(&gallery.url("/ferroehr")).await?;
        browser
            .element(By::XPath("//button[@aria-label = 'Menu']"))
            .await?
            .click()
            .await?;
        let nav = browser.element(By::Id("sidebar")).await?;
        until("the drawer opens", async || Ok(nav.is_displayed().await?)).await?;
        browser.follow("Documents").await?;
        browser.at(&gallery.url("/ferroehr/code")).await?;
        leave(browser, "the popovers").await
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn a_listing_filters_sorts_and_pages_with_the_modules_refused() -> Result<(), Box<dyn Error>>
{
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        withhold_the_modules(browser).await?;
        browser.goto(&gallery.url("/ferropix/tables")).await?;
        let find = browser.element(By::Id("gallery-find")).await?;
        find.send_keys("synthetic-01").await?;
        browser.press_and_load(&Keystroke::enter()).await?;
        until("the filter is in the URL", async || {
            Ok(browser
                .driver()
                .current_url()
                .await?
                .as_str()
                .contains("q=synthetic-01"))
        })
        .await?;
        browser.text("output", "1-10 of 10").await?;
        browser
            .element(By::XPath("(//table)[1]//th[contains(., 'Lines')]//button"))
            .await?
            .click()
            .await?;
        until("the sort keeps the filter", async || {
            let url = browser.driver().current_url().await?;
            Ok(url.as_str().contains("sort=lines") && url.as_str().contains("q=synthetic-01"))
        })
        .await?;
        browser
            .element(By::XPath(
                "//th[@aria-sort = 'ascending' and contains(., 'Lines')]",
            ))
            .await?;
        let before = browser.driver().current_url().await?;
        let next = By::XPath(
            "//nav[@aria-label = 'Pages of the mapping files, in the page']//button[contains(., 'Next')]",
        );
        let next = browser.element(next).await?;
        browser.click_and_load(&next).await?;
        browser.text("output", "26-50 of 137").await?;
        let after = browser.driver().current_url().await?;
        assert!(
            !after.as_str().contains("page=") && after.path() == before.path(),
            "the session pager posts and the URL names no position: {after}"
        );
        leave(browser, "the listing").await
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn every_item_of_more_works_with_the_modules_refused() -> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        withhold_the_modules(browser).await?;
        // A form button inside the menu posts.
        browser.goto(&gallery.url("/ferrobridge")).await?;
        press(browser, By::Css("summary[aria-controls='overview-more']")).await?;
        press(
            browser,
            By::XPath(
                "//button[@role = 'menuitem' and contains(., 'Switch to the compact density')]",
            ),
        )
        .await?;
        browser
            .element(By::Css(r#"html[data-density="compact"]"#))
            .await?;
        // A link inside the menu leads on.
        browser.goto(&gallery.url("/ferrobridge/overlays")).await?;
        press(browser, By::Css("summary[aria-controls='overlays-more']")).await?;
        press(
            browser,
            By::XPath("//a[@role = 'menuitem' and contains(., 'Open the document')]"),
        )
        .await?;
        browser.at(&gallery.url("/ferrobridge/code")).await?;
        // The destructive item opens its confirmation.
        browser.goto(&gallery.url("/ferrobridge/overlays")).await?;
        press(browser, By::Css("summary[aria-controls='overlays-more']")).await?;
        press(
            browser,
            By::XPath("//button[@role = 'menuitem' and contains(., 'Delete the file')]"),
        )
        .await?;
        let dialog = browser.element(By::Id("delete-file")).await?;
        until("the confirmation opens", async || {
            Ok(dialog.is_displayed().await?)
        })
        .await?;
        // A choice of the listbox posts too.
        browser.goto(&gallery.url("/ferrobridge/overlays")).await?;
        press(browser, By::Css("summary[aria-controls='language-list']")).await?;
        press(
            browser,
            By::XPath("//div[@id = 'language-list']//button[@role = 'option' and @lang = 'qps']"),
        )
        .await?;
        browser.element(By::Css(r#"html[lang="qps"]"#)).await?;
        leave(browser, "the menus").await
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn the_skip_link_moves_the_focus_to_the_main_area_with_the_modules_refused()
-> Result<(), Box<dyn Error>> {
    if !journeys_enabled() {
        return Ok(());
    }
    let gallery = Gallery::start().await?;
    with_browser(async |browser| {
        withhold_the_modules(browser).await?;
        browser.goto(&gallery.url("/ferrobridge/tables")).await?;
        crate::skip::the_skip_link_reaches_main(browser).await?;
        leave(browser, "the skip link").await
    })
    .await
}
