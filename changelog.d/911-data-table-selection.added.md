- `DataTable selection={{ selected, onChange, label, actions }}`
  (`DataTableSelection`): a checkbox per row, named by `label(row)`, and
  one for the page, checked when every row of the page is picked and mixed
  when some are. `selected` holds row ids, so rows picked on another page
  stay picked. While any row is picked, a bar under the toolbar shows the
  count ("3 selected") and `actions`; a picked row is marked. Replace a
  select column composed from `Checkbox` and selection actions put in
  `filters` with it.
