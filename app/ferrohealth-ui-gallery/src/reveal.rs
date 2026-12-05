// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The gallery's pretend reveal request, which each Reveal leads to.
//!
//! It answers with the page that draws the identifier revealed, as a
//! console's own reveal page answers with the record again. No
//! specification governs this: our own design.

use axum::extract::Path;
use axum::response::{IntoResponse, Redirect, Response};
use ferrohealth_ui::style::Brand;
use http::StatusCode;

/// The path of the reveal request, which each Reveal leads to as
/// `/reveal/<brand>/<key>` ([`reveal_request`]).
pub const REVEAL_ROUTE: &str = "/reveal";

/// The address of the reveal request of the identifier `key` on `brand`'s
/// pages.
///
/// It is a request of its own, so a second Reveal on the page a reveal
/// drew asks again; a link to that page itself would only move to its
/// fragment.
#[must_use]
pub fn reveal_request(brand: &str, key: &str) -> String {
    format!("{REVEAL_ROUTE}/{brand}/{key}")
}

/// Answers the reveal request of the identifier `key` with the page that
/// draws it revealed, and a brand or key the gallery does not have with
/// `404`.
pub async fn answer(Path((brand, key)): Path<(String, String)>) -> Response {
    let Some(brand) = Brand::parse(&brand) else {
        return StatusCode::NOT_FOUND.into_response();
    };
    match revealed_at(brand.key(), &key) {
        Some(page) => Redirect::to(&page).into_response(),
        None => StatusCode::NOT_FOUND.into_response(),
    }
}

/// The page that draws the identifier `key` of `brand` revealed, at the
/// fragment of its section, when the gallery has that identifier.
#[must_use]
pub fn revealed_at(brand: &str, key: &str) -> Option<String> {
    if key == crate::pages::clinical::SUBJECT_KEY {
        Some(format!("/{brand}/clinical?reveal={key}#subject"))
    } else if crate::pages::records::reveals(key) {
        Some(format!("/{brand}/forms?reveal={key}#identifiers"))
    } else {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::{reveal_request, revealed_at};

    #[test]
    fn a_reveal_request_answers_with_the_page_that_draws_the_identifier() {
        assert_eq!("/reveal/ferropix/ssn", reveal_request("ferropix", "ssn"));
        assert_eq!(
            Some(String::from("/ferropix/forms?reveal=ssn#identifiers")),
            revealed_at("ferropix", "ssn")
        );
        assert_eq!(
            Some(String::from("/ferroehr/clinical?reveal=subject#subject")),
            revealed_at("ferroehr", "subject")
        );
        assert_eq!(
            None,
            revealed_at("ferropix", "nothing"),
            "an unknown key is no page"
        );
    }
}
