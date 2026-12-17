// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

//! A decision table's post read back: its fields, columns and rows, the
//! action it asks for, and the console's own fields; and the action
//! applied.
//!
//! The post names every value by its pointer and every column and row by
//! a marker, so the table is rebuilt with no knowledge of the console's
//! document. Anything the form never posts is refused, never guessed: a
//! name under the form's own prefix that it does not draw, a pointer
//! outside the table or at no place it draws, a value posted twice, a
//! value of a column or row with no marker, columns or rows whose indexes
//! leave a gap, and a row missing an entry.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt;

use crate::view::decision_table::{
    ACTION, Action, ActionError, COLUMN, Keys, RESERVED, ROW, Side, TableFocus,
};
use crate::view::tree_form::pointer::{Pointer, PointerError};
use crate::view::tree_form::posted::{NotTrue, settle_checks};
use crate::view::tree_form::{self, CHECK};

/// A posted column: its values by key, in the order posted.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct PostedColumn {
    /// Its values, each the member's key and the value posted.
    pub values: Vec<(String, String)>,
}

/// A posted row: its values by key and its entries.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct PostedRow {
    /// Its values, each the member's key and the value posted.
    pub values: Vec<(String, String)>,
    /// Its input entries, one per input column.
    pub inputs: Vec<String>,
    /// Its output entries, one per output column.
    pub outputs: Vec<String>,
}

impl PostedRow {
    /// The value posted for the member `key`, if any.
    #[must_use]
    pub fn value(&self, key: &str) -> Option<&str> {
        value_of(&self.values, key)
    }

    /// The row's entries of `side`.
    fn entries_mut(&mut self, side: Side) -> &mut Vec<String> {
        match side {
            Side::Input => &mut self.inputs,
            Side::Output => &mut self.outputs,
        }
    }
}

impl PostedColumn {
    /// The value posted for the member `key`, if any.
    #[must_use]
    pub fn value(&self, key: &str) -> Option<&str> {
        value_of(&self.values, key)
    }
}

/// The value of `key` among `values`.
fn value_of<'a>(values: &'a [(String, String)], key: &str) -> Option<&'a str> {
    values
        .iter()
        .find(|(each, _)| each == key)
        .map(|(_, value)| value.as_str())
}

/// A posted table: its own values, its columns and its rows.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct PostedTable {
    /// Its own values, each the member's key and the value posted.
    pub values: Vec<(String, String)>,
    /// The input columns, in order.
    pub inputs: Vec<PostedColumn>,
    /// The output columns, in order.
    pub outputs: Vec<PostedColumn>,
    /// The rows, in order.
    pub rows: Vec<PostedRow>,
}

impl PostedTable {
    /// The value posted for the table's member `key`, if any.
    #[must_use]
    pub fn value(&self, key: &str) -> Option<&str> {
        value_of(&self.values, key)
    }

    /// The columns of `side`.
    #[must_use]
    pub fn columns(&self, side: Side) -> &[PostedColumn] {
        match side {
            Side::Input => &self.inputs,
            Side::Output => &self.outputs,
        }
    }

    fn columns_mut(&mut self, side: Side) -> &mut Vec<PostedColumn> {
        match side {
            Side::Input => &mut self.inputs,
            Side::Output => &mut self.outputs,
        }
    }
}

/// Why a post is not one a decision table draws.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SubmitError {
    /// A name under the form's prefix it does not draw.
    UnknownName,
    /// A name or a marker's pointer that does not read.
    Pointer(PointerError),
    /// An action that does not read.
    Action(ActionError),
    /// A checkbox that posts a value other than `true`.
    CheckValue,
    /// A pointer posted twice, or two actions.
    Twice,
    /// A pointer outside the table or at no place it draws.
    Stray(Pointer),
    /// A value of a column or a row that posted no marker, at this
    /// pointer.
    Orphan(Pointer),
    /// Columns or rows whose indexes leave a gap, at this pointer.
    Gap(Pointer),
    /// A row missing an entry, or holding one past its side's columns, at
    /// this pointer.
    Width(Pointer),
}

impl fmt::Display for SubmitError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::UnknownName => {
                f.write_str("the post names a field the decision table does not draw")
            }
            Self::Pointer(_) => f.write_str("the post names a JSON Pointer that does not read"),
            Self::Action(_) => f.write_str("the post holds an action that does not read"),
            Self::CheckValue => f.write_str("the post holds a checkbox value other than true"),
            Self::Twice => f.write_str("the post names one place twice"),
            Self::Stray(at) => write!(f, "the post's place {at} is no place of the table"),
            Self::Orphan(at) => write!(f, "the post's place {at} has no column or row"),
            Self::Gap(at) => write!(f, "the post's list {at} leaves a gap"),
            Self::Width(at) => write!(f, "the post's row {at} does not hold one entry per column"),
        }
    }
}

impl std::error::Error for SubmitError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Stray(_)
            | Self::Orphan(_)
            | Self::Gap(_)
            | Self::Width(_)
            | Self::UnknownName
            | Self::CheckValue
            | Self::Twice => None,
            Self::Action(cause) => Some(cause),
            Self::Pointer(cause) => Some(cause),
        }
    }
}

/// Why an action cannot be applied to a table.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ApplyError {
    /// No row at this index.
    NoSuchRow(usize),
    /// No column of the side at this index.
    NoSuchColumn(Side, usize),
    /// The row at this index cannot move further that way.
    AtTheEdge(usize),
}

impl fmt::Display for ApplyError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::NoSuchRow(at) => write!(f, "the table has no row {at}"),
            Self::NoSuchColumn(side, at) => {
                write!(f, "the table has no {} column {at}", side.token())
            }
            Self::AtTheEdge(at) => write!(f, "the row {at} cannot move that way"),
        }
    }
}

impl std::error::Error for ApplyError {}

/// A decision table's post: its table, its action and the console's own
/// fields.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Submitted {
    /// The table.
    pub table: PostedTable,
    /// The button pressed, if it was one of the table's own.
    pub action: Option<Action>,
    /// Every field outside the table, in the order posted, such as the
    /// console's request token or the name of its own button.
    pub other: Vec<(String, String)>,
}

/// A place of the table a pointer names.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
enum Spot {
    /// A value of the table's own.
    Own(String),
    /// A value of a column.
    Column(Side, usize, String),
    /// A value of a row.
    Row(usize, String),
    /// An entry of a row.
    Entry(usize, Side, usize),
}

/// What a post holds before it is a table.
#[derive(Default)]
struct Read {
    columns: BTreeSet<(Side, usize)>,
    rows: BTreeSet<usize>,
    checks: Vec<Spot>,
    values: BTreeMap<Spot, (usize, String)>,
    action: Option<Action>,
    other: Vec<(String, String)>,
}

/// The index `token` names, decimal digits alone (RFC 6901 § 4).
fn index_of(token: &str) -> Option<usize> {
    if token.is_empty()
        || !token.bytes().all(|byte| byte.is_ascii_digit())
        || (token.len() > 1 && token.starts_with('0'))
    {
        return None;
    }
    token.parse().ok()
}

/// The place `pointer` names in the table at `at` whose parts fill `keys`.
fn spot(at: &Pointer, keys: &Keys, pointer: &Pointer) -> Option<Spot> {
    if !pointer.starts_with(at) {
        return None;
    }
    let tokens = pointer.tokens().get(at.tokens().len()..)?;
    let side_of = |token: &str| {
        [Side::Input, Side::Output]
            .into_iter()
            .find(|side| keys.columns(*side) == token)
    };
    let entries_of = |token: &str| {
        [Side::Input, Side::Output]
            .into_iter()
            .find(|side| keys.entries(*side) == token)
    };
    match tokens {
        [key] if side_of(key).is_none() && *key != keys.rows => Some(Spot::Own(key.clone())),
        [list, index, key] if *list == keys.rows => Some(Spot::Row(index_of(index)?, key.clone())),
        [list, index, key] => Some(Spot::Column(side_of(list)?, index_of(index)?, key.clone())),
        [list, row, entries, column] if *list == keys.rows => Some(Spot::Entry(
            index_of(row)?,
            entries_of(entries)?,
            index_of(column)?,
        )),
        _ => None,
    }
}

impl Read {
    /// Takes the posted pair `name` and `value`, the `order`th, for the
    /// table at `at` whose parts fill `keys`.
    fn take(
        &mut self,
        (at, keys): (&Pointer, &Keys),
        order: usize,
        name: String,
        value: String,
    ) -> Result<(), SubmitError> {
        let pointer = |text: &str| Pointer::parse(text).map_err(SubmitError::Pointer);
        let place = |text: &str| {
            let read = pointer(text)?;
            spot(at, keys, &read).ok_or(SubmitError::Stray(read))
        };
        match name.as_str() {
            COLUMN => {
                let read = pointer(&value)?;
                let column = read.parent().and_then(|list| {
                    let side = [Side::Input, Side::Output].into_iter().find(|side| {
                        list.last() == Some(keys.columns(*side))
                            && list.parent().as_ref() == Some(at)
                    })?;
                    Some((side, index_of(read.last()?)?))
                });
                let column = column.ok_or_else(|| SubmitError::Stray(read.clone()))?;
                if !self.columns.insert(column) {
                    return Err(SubmitError::Twice);
                }
            }
            ROW => {
                let read = pointer(&value)?;
                let row = read
                    .parent()
                    .filter(|list| {
                        list.last() == Some(keys.rows.as_str())
                            && list.parent().as_ref() == Some(at)
                    })
                    .and_then(|_| index_of(read.last()?));
                let row = row.ok_or_else(|| SubmitError::Stray(read.clone()))?;
                if !self.rows.insert(row) {
                    return Err(SubmitError::Twice);
                }
            }
            CHECK => {
                let spot = place(&value)?;
                self.checks.push(spot);
            }
            ACTION if self.action.is_some() => return Err(SubmitError::Twice),
            ACTION => self.action = Some(value.parse().map_err(SubmitError::Action)?),
            reserved
                if reserved.starts_with(RESERVED) || reserved.starts_with(tree_form::RESERVED) =>
            {
                return Err(SubmitError::UnknownName);
            }
            value_name if value_name.starts_with('/') => {
                let read = pointer(value_name)?;
                let spot = spot(at, keys, &read).ok_or_else(|| SubmitError::Stray(read.clone()))?;
                if self.values.insert(spot, (order, value)).is_some() {
                    return Err(SubmitError::Twice);
                }
            }
            _ => self.other.push((name, value)),
        }
        Ok(())
    }

    /// The count of `indexes`, which run from 0 with no gap, else the
    /// [`SubmitError::Gap`] of the list at `list`.
    fn count(indexes: impl Iterator<Item = usize>, list: &Pointer) -> Result<usize, SubmitError> {
        let mut count = 0_usize;
        for index in indexes {
            if index != count {
                return Err(SubmitError::Gap(list.clone()));
            }
            count = count.saturating_add(1);
        }
        Ok(count)
    }

    /// The table the post holds, at `at` whose parts fill `keys`.
    fn table(&self, at: &Pointer, keys: &Keys) -> Result<PostedTable, SubmitError> {
        let mut table = PostedTable::default();
        for side in [Side::Input, Side::Output] {
            let count = Self::count(
                self.columns
                    .iter()
                    .filter(|(each, _)| *each == side)
                    .map(|(_, index)| *index),
                &at.child(keys.columns(side)),
            )?;
            table
                .columns_mut(side)
                .resize_with(count, PostedColumn::default);
        }
        let rows = Self::count(self.rows.iter().copied(), &at.child(keys.rows.clone()))?;
        table.rows.resize_with(rows, PostedRow::default);
        let mut values: Vec<_> = self.values.iter().collect();
        values.sort_by_key(|(_, (order, _))| *order);
        for (spot, (_, value)) in values {
            let orphan = || SubmitError::Orphan(pointer_of(at, keys, spot));
            match spot {
                Spot::Own(key) => table.values.push((key.clone(), value.clone())),
                Spot::Column(side, index, key) => table
                    .columns_mut(*side)
                    .get_mut(*index)
                    .ok_or_else(orphan)?
                    .values
                    .push((key.clone(), value.clone())),
                Spot::Row(index, key) => table
                    .rows
                    .get_mut(*index)
                    .ok_or_else(orphan)?
                    .values
                    .push((key.clone(), value.clone())),
                Spot::Entry(..) => {}
            }
        }
        for (row, posted) in table.rows.iter_mut().enumerate() {
            let place = at.child(keys.rows.clone()).index(row);
            for side in [Side::Input, Side::Output] {
                let width = self
                    .columns
                    .iter()
                    .filter(|(each, _)| *each == side)
                    .count();
                let entries: Vec<String> = (0..width)
                    .map(|column| {
                        self.values
                            .get(&Spot::Entry(row, side, column))
                            .map(|(_, value)| value.clone())
                            .ok_or_else(|| SubmitError::Width(place.clone()))
                    })
                    .collect::<Result<_, _>>()?;
                *posted.entries_mut(side) = entries;
            }
        }
        if let Some(stray) = self.values.keys().find(|spot| match spot {
            Spot::Entry(row, side, column) => {
                *row >= rows || !self.columns.contains(&(*side, *column))
            }
            Spot::Own(_) | Spot::Column(..) | Spot::Row(..) => false,
        }) {
            return Err(SubmitError::Width(pointer_of(at, keys, stray)));
        }
        Ok(table)
    }
}

impl Submitted {
    /// The decision table post `body` (`application/x-www-form-urlencoded`,
    /// the HTML Living Standard's form submission) of the table at `at`
    /// whose parts fill `keys`, read back.
    ///
    /// A checkbox whose marker is posted with no value reads as `false`.
    /// Columns and rows come in index order and values in the order
    /// posted.
    ///
    /// # Errors
    ///
    /// A [`SubmitError`] for anything the form never posts: a name under
    /// its prefix it does not draw ([`SubmitError::UnknownName`]), a
    /// pointer ([`SubmitError::Pointer`]), an action
    /// ([`SubmitError::Action`]) or a checkbox value
    /// ([`SubmitError::CheckValue`]) that does not read, a place or an
    /// action posted twice ([`SubmitError::Twice`]), a place outside the
    /// table ([`SubmitError::Stray`]), a value of a column or row with no
    /// marker ([`SubmitError::Orphan`]), columns or rows with a gap
    /// ([`SubmitError::Gap`]), and a row that is not one entry per column
    /// ([`SubmitError::Width`]).
    pub fn read(at: &Pointer, keys: &Keys, body: &str) -> Result<Self, SubmitError> {
        let mut read = Read::default();
        form_urlencoded::parse(body.as_bytes())
            .into_owned()
            .enumerate()
            .try_for_each(|(order, (name, value))| read.take((at, keys), order, name, value))?;
        settle_checks(&read.checks, &mut read.values).map_err(|NotTrue| SubmitError::CheckValue)?;
        Ok(Self {
            table: read.table(at, keys)?,
            action: read.action.take(),
            other: std::mem::take(&mut read.other),
        })
    }
}

/// The pointer of the place `spot` in the table at `at` whose parts fill
/// `keys`.
fn pointer_of(at: &Pointer, keys: &Keys, spot: &Spot) -> Pointer {
    match spot {
        Spot::Own(key) => at.child(key.clone()),
        Spot::Column(side, index, key) => at
            .child(keys.columns(*side))
            .index(*index)
            .child(key.clone()),
        Spot::Row(index, key) => at.child(keys.rows.clone()).index(*index).child(key.clone()),
        Spot::Entry(row, side, column) => at
            .child(keys.rows.clone())
            .index(*row)
            .child(keys.entries(*side))
            .index(*column),
    }
}

impl PostedTable {
    /// Applies `action` to the table: an added row or column is empty, with
    /// an empty entry in every place it adds one.
    ///
    /// # Errors
    ///
    /// [`ApplyError::NoSuchRow`] or [`ApplyError::NoSuchColumn`] for an
    /// index past the end, and [`ApplyError::AtTheEdge`] for a Move past
    /// either end.
    pub fn apply(&mut self, action: &Action) -> Result<(), ApplyError> {
        match *action {
            Action::AddRow => {
                let row = PostedRow {
                    values: Vec::new(),
                    inputs: vec![String::new(); self.inputs.len()],
                    outputs: vec![String::new(); self.outputs.len()],
                };
                self.rows.push(row);
            }
            Action::AddColumn(side) => {
                self.columns_mut(side).push(PostedColumn::default());
                for row in &mut self.rows {
                    row.entries_mut(side).push(String::new());
                }
            }
            Action::RemoveRow(at) => {
                if at >= self.rows.len() {
                    return Err(ApplyError::NoSuchRow(at));
                }
                self.rows.remove(at);
            }
            Action::RemoveColumn(side, at) => {
                if at >= self.columns(side).len() {
                    return Err(ApplyError::NoSuchColumn(side, at));
                }
                self.columns_mut(side).remove(at);
                for row in &mut self.rows {
                    let entries = row.entries_mut(side);
                    if at < entries.len() {
                        entries.remove(at);
                    }
                }
            }
            Action::Up(at) => {
                if at >= self.rows.len() {
                    return Err(ApplyError::NoSuchRow(at));
                }
                let above = at.checked_sub(1).ok_or(ApplyError::AtTheEdge(at))?;
                self.rows.swap(above, at);
            }
            Action::Down(at) => {
                let below = at.saturating_add(1);
                if at >= self.rows.len() {
                    return Err(ApplyError::NoSuchRow(at));
                }
                if below >= self.rows.len() {
                    return Err(ApplyError::AtTheEdge(at));
                }
                self.rows.swap(at, below);
            }
        }
        Ok(())
    }
}

impl Action {
    /// Where the focus goes once this action has made `table`: the row or
    /// column it added, the row or column after the one it removed (else
    /// the one before, else the side's Add), or the moved row's Move.
    #[must_use]
    pub fn focus_after(&self, table: &PostedTable) -> TableFocus {
        let rows = table.rows.len();
        match *self {
            Action::AddRow => TableFocus::Row(rows.saturating_sub(1)),
            Action::AddColumn(side) => {
                TableFocus::Column(side, table.columns(side).len().saturating_sub(1))
            }
            Action::RemoveRow(_) if rows == 0 => TableFocus::Action(Action::AddRow),
            Action::RemoveRow(at) => TableFocus::Row(at.min(rows.saturating_sub(1))),
            Action::RemoveColumn(side, at) => match table.columns(side).len() {
                0 => TableFocus::Action(Action::AddColumn(side)),
                count => TableFocus::Column(side, at.min(count.saturating_sub(1))),
            },
            Action::Up(at) => TableFocus::Action(Action::Up(at.saturating_sub(1))),
            Action::Down(at) => TableFocus::Action(Action::Down(at.saturating_add(1))),
        }
    }
}
