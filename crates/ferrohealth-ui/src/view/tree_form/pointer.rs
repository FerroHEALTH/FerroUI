// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! The JSON Pointer (RFC 6901) that names each place of a tree form: a
//! field, a node and a list of children.

use std::fmt;
use std::str::FromStr;

/// A JSON Pointer (RFC 6901): the reference tokens from the document's
/// root to one value, held unescaped.
///
/// It is written with `~` as `~0` and `/` as `~1` in each token (RFC 6901
/// § 3) and read back the same way (§ 4), so a pointer and its text agree
/// for every token, the empty token and multi-byte text included.
///
/// # Examples
///
/// ```
/// use ferrohealth_ui::view::tree_form::pointer::Pointer;
///
/// let id = Pointer::root().child("plans").index(0).child("a/b");
/// assert_eq!("/plans/0/a~1b", id.to_string());
/// assert_eq!(Ok(id), "/plans/0/a~1b".parse());
/// ```
#[derive(Debug, Clone, Default, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Pointer {
    tokens: Vec<String>,
}

/// Why a text is no JSON Pointer.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PointerError {
    /// A pointer that is not empty starts with `/` (RFC 6901 § 3).
    NoLeadingSlash,
    /// A `~` is followed by something other than `0` or `1` (RFC 6901
    /// § 3).
    BadEscape,
}

impl fmt::Display for PointerError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::NoLeadingSlash => {
                f.write_str("a JSON Pointer that is not empty starts with a slash")
            }
            Self::BadEscape => f.write_str("a tilde in a JSON Pointer is followed by 0 or 1"),
        }
    }
}

impl std::error::Error for PointerError {}

impl Pointer {
    /// The pointer to the whole document, the empty text.
    #[must_use]
    pub const fn root() -> Self {
        Self { tokens: Vec::new() }
    }

    /// This pointer with the member `token` after it.
    #[must_use]
    pub fn child(&self, token: impl Into<String>) -> Self {
        let mut tokens = self.tokens.clone();
        tokens.push(token.into());
        Self { tokens }
    }

    /// This pointer with the array index `index` after it, written in
    /// decimal with no leading zero (RFC 6901 § 4).
    #[must_use]
    pub fn index(&self, index: usize) -> Self {
        self.child(index.to_string())
    }

    /// The reference tokens, unescaped, from the root.
    #[must_use]
    pub fn tokens(&self) -> &[String] {
        &self.tokens
    }

    /// Whether this is the pointer to the whole document.
    #[must_use]
    pub fn is_root(&self) -> bool {
        self.tokens.is_empty()
    }

    /// The pointer to the value that holds this one; `None` for the root.
    #[must_use]
    pub fn parent(&self) -> Option<Self> {
        let (_, parent) = self.tokens.split_last()?;
        Some(Self {
            tokens: parent.to_vec(),
        })
    }

    /// The last reference token; `None` for the root.
    #[must_use]
    pub fn last(&self) -> Option<&str> {
        self.tokens.last().map(String::as_str)
    }

    /// The last reference token read as an array index: `0`, or a digit
    /// from 1 to 9 followed by digits (RFC 6901 § 4); `None` for any other
    /// token and for the root.
    #[must_use]
    pub fn last_index(&self) -> Option<usize> {
        let last = self.last()?;
        let canonical = last == "0"
            || (last.starts_with(|first: char| matches!(first, '1'..='9'))
                && last.bytes().all(|byte| byte.is_ascii_digit()));
        if canonical { last.parse().ok() } else { None }
    }

    /// Whether `prefix` names this value or one that holds it, token by
    /// token, so `/a/1` holds `/a/1/b` and never `/a/10`.
    #[must_use]
    pub fn starts_with(&self, prefix: &Self) -> bool {
        self.tokens.starts_with(&prefix.tokens)
    }

    /// The pointer `text` reads as (RFC 6901 § 3 and § 4).
    ///
    /// # Errors
    ///
    /// [`PointerError::NoLeadingSlash`] for a text that is neither empty
    /// nor starts with `/`, and [`PointerError::BadEscape`] for a `~` not
    /// followed by `0` or `1`.
    pub fn parse(text: &str) -> Result<Self, PointerError> {
        if text.is_empty() {
            return Ok(Self::root());
        }
        let rest = text.strip_prefix('/').ok_or(PointerError::NoLeadingSlash)?;
        let tokens = rest
            .split('/')
            .map(unescape)
            .collect::<Result<Vec<_>, _>>()?;
        Ok(Self { tokens })
    }
}

/// The token `escaped` reads as: `~1` is `/` and `~0` is `~`, read from
/// left to right, so `~01` is `~1` (RFC 6901 § 4).
fn unescape(escaped: &str) -> Result<String, PointerError> {
    let mut out = String::with_capacity(escaped.len());
    let mut chars = escaped.chars();
    while let Some(c) = chars.next() {
        if c == '~' {
            match chars.next() {
                Some('0') => out.push('~'),
                Some('1') => out.push('/'),
                _ => return Err(PointerError::BadEscape),
            }
        } else {
            out.push(c);
        }
    }
    Ok(out)
}

impl fmt::Display for Pointer {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        for token in &self.tokens {
            f.write_str("/")?;
            for c in token.chars() {
                match c {
                    '~' => f.write_str("~0")?,
                    '/' => f.write_str("~1")?,
                    c => write!(f, "{c}")?,
                }
            }
        }
        Ok(())
    }
}

impl FromStr for Pointer {
    type Err = PointerError;

    fn from_str(text: &str) -> Result<Self, Self::Err> {
        Self::parse(text)
    }
}

#[cfg(test)]
mod tests {
    use super::{Pointer, PointerError};

    #[test]
    fn every_example_of_rfc_6901_section_5_reads_back_as_written() {
        for text in [
            "", "/foo", "/foo/0", "/", "/a~1b", "/c%d", "/e^f", "/g|h", "/i\\j", "/k\"l", "/ ",
            "/m~0n",
        ] {
            let pointer = Pointer::parse(text).expect("an RFC 6901 example");
            assert_eq!(text, pointer.to_string());
        }
        assert_eq!(
            vec![String::from("a/b")],
            Pointer::parse("/a~1b").expect("a pointer").tokens()
        );
        assert_eq!(
            vec![String::from("m~n")],
            Pointer::parse("/m~0n").expect("a pointer").tokens()
        );
        assert_eq!(
            vec![String::new()],
            Pointer::parse("/").expect("a pointer").tokens()
        );
    }

    #[test]
    fn a_tilde_is_read_before_the_slash_it_might_seem_to_make() {
        assert_eq!(
            vec![String::from("~1")],
            Pointer::parse("/~01").expect("a pointer").tokens()
        );
        assert_eq!("/~01", Pointer::root().child("~1").to_string());
    }

    #[test]
    fn a_text_with_no_leading_slash_or_a_bare_tilde_is_refused() {
        assert_eq!(Err(PointerError::NoLeadingSlash), Pointer::parse("plans/0"));
        assert_eq!(Err(PointerError::NoLeadingSlash), Pointer::parse("#/plans"));
        assert_eq!(Err(PointerError::BadEscape), Pointer::parse("/a~"));
        assert_eq!(Err(PointerError::BadEscape), Pointer::parse("/a~2"));
    }

    #[test]
    fn multi_byte_tokens_read_back_whole() {
        let pointer = Pointer::root().child("naam é").child("日本");
        assert_eq!(Ok(pointer.clone()), pointer.to_string().parse());
    }

    #[test]
    fn a_prefix_holds_token_by_token() {
        let item = Pointer::parse("/a/1/b").expect("a pointer");
        assert!(item.starts_with(&Pointer::parse("/a/1").expect("a pointer")));
        assert!(item.starts_with(&Pointer::root()));
        assert!(
            !Pointer::parse("/a/10")
                .expect("a pointer")
                .starts_with(&Pointer::parse("/a/1").expect("a pointer"))
        );
    }

    #[test]
    fn only_a_canonical_array_index_reads_as_one() {
        let at = |text: &str| Pointer::parse(text).expect("a pointer").last_index();
        assert_eq!(Some(0), at("/a/0"));
        assert_eq!(Some(12), at("/a/12"));
        assert_eq!(None, at("/a/01"));
        assert_eq!(None, at("/a/-"));
        assert_eq!(None, at("/a/b"));
        assert_eq!(None, at(""));
        assert_eq!(
            Some(Pointer::parse("/a").expect("a pointer")),
            Pointer::parse("/a/0").expect("a pointer").parent()
        );
        assert_eq!(None, Pointer::root().parent());
    }
}
