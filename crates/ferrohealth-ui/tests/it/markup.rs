// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The start tags of rendered HTML read by attribute name, so a render test
//! asserts what an element carries and never the order a template writes
//! it in. Enough of the HTML Living Standard's
//! tokenizer for the library's own output: quoted values and bare names.

use std::collections::BTreeMap;

/// The attributes of one start tag, by name; a bare attribute holds `""`.
pub(crate) type Attributes = BTreeMap<String, String>;

/// The attributes of every `<tag>` start tag in `html`, in document order.
pub(crate) fn tags(html: &str, tag: &str) -> Vec<Attributes> {
    let open = format!("<{tag}");
    let mut found = Vec::new();
    let mut rest = html;
    while let Some(at) = rest.find(&open) {
        rest = &rest[at + open.len()..];
        if !rest.starts_with([' ', '>', '/']) {
            continue;
        }
        let (attributes, after) = attributes(rest);
        found.push(attributes);
        rest = after;
    }
    found
}

/// The attributes at the head of `text` up to the end of the start tag, and
/// the text after it.
fn attributes(mut text: &str) -> (Attributes, &str) {
    let mut read = Attributes::new();
    loop {
        text = text.trim_start_matches([' ', '/']);
        if let Some(after) = text.strip_prefix('>') {
            return (read, after);
        }
        if text.is_empty() {
            return (read, text);
        }
        let end = text.find(['=', ' ', '>', '/']).unwrap_or(text.len());
        let name = text[..end].to_owned();
        text = &text[end..];
        if let Some(quoted) = text.strip_prefix("=\"") {
            let close = quoted.find('"').unwrap_or(quoted.len());
            read.insert(name, quoted[..close].to_owned());
            text = quoted.get(close + 1..).unwrap_or("");
        } else {
            read.insert(name, String::new());
        }
    }
}

/// Whether some `<tag>` in `html` carries every attribute of `wanted` with
/// its value, whatever else it carries and in whatever order.
pub(crate) fn has(html: &str, tag: &str, wanted: &[(&str, &str)]) -> bool {
    tags(html, tag).iter().any(|attributes| {
        wanted
            .iter()
            .all(|(name, value)| attributes.get(*name).map(String::as_str) == Some(*value))
    })
}

/// The start tag of the `tag` whose `name` attribute is `name`.
pub(crate) fn named(html: &str, tag: &str, name: &str) -> Attributes {
    tags(html, tag)
        .into_iter()
        .find(|attributes| attributes.get("name").map(String::as_str) == Some(name))
        .unwrap_or_else(|| panic!("no <{tag} name={name:?}> in {html}"))
}

/// The text inside the element whose start tag carries `marker`, up to
/// the first `</` after it.
pub(crate) fn inside<'a>(html: &'a str, marker: &str) -> &'a str {
    let start = html.find(marker).expect("the marker is drawn");
    let after = &html[start..];
    let open = after.find('>').expect("the start tag ends") + 1;
    let close = after[open..].find("</").expect("the element closes");
    &after[open..open + close]
}

/// The body a browser posts for the form drawn in `html` when no button
/// is pressed (`application/x-www-form-urlencoded`, the HTML Living
/// Standard's form submission): every input with a value but a clear
/// checkbox, each select's chosen option and each text area's text.
pub(crate) fn form_body(html: &str) -> String {
    let decode = |value: &str| {
        value
            .replace("&#34;", "\"")
            .replace("&#39;", "'")
            .replace("&#60;", "<")
            .replace("&#62;", ">")
            .replace("&#38;", "&")
    };
    let mut pairs: Vec<(String, String)> = Vec::new();
    for input in tags(html, "input") {
        let (Some(name), Some(value)) = (input.get("name"), input.get("value")) else {
            continue;
        };
        if input.get("type").map(String::as_str) == Some("checkbox")
            && !input.contains_key("checked")
        {
            continue;
        }
        pairs.push((decode(name), decode(value)));
    }
    for select in tags(html, "select") {
        let name = select.get("name").expect("a select's name");
        let start = html
            .find(&format!("name=\"{name}\""))
            .expect("the select is drawn");
        let drawn = html[start..].split("</select>").next().unwrap_or_default();
        let chosen = drawn
            .split("<option ")
            .find(|option| option.contains(" selected"))
            .and_then(|option| option.split('"').nth(1))
            .expect("one option is chosen");
        pairs.push((decode(name), decode(chosen)));
    }
    for textarea in tags(html, "textarea") {
        let name = textarea.get("name").expect("a text area's name");
        let text = inside(html, &format!("<textarea id=\"{}\"", textarea["id"]));
        pairs.push((decode(name), decode(text.trim_start_matches('\n'))));
    }
    form_urlencoded::Serializer::new(String::new())
        .extend_pairs(pairs)
        .finish()
}

#[test]
fn a_start_tag_reads_its_attributes_by_name_whatever_their_order() {
    let html = r#"<p><th class="a b" scope="col" hidden>x</th><thead></thead><th aria-sort="none" scope="col"></th></p>"#;
    let read = tags(html, "th");
    assert_eq!(2, read.len(), "a <thead> is not a <th>: {read:?}");
    assert_eq!(Some("a b"), read[0].get("class").map(String::as_str));
    assert_eq!(Some(""), read[0].get("hidden").map(String::as_str));
    assert!(has(html, "th", &[("scope", "col"), ("class", "a b")]));
    assert!(has(html, "th", &[("aria-sort", "none"), ("scope", "col")]));
    assert!(!has(html, "th", &[("aria-sort", "none"), ("class", "a b")]));
}
