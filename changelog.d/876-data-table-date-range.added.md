- `DataTableDateRange({ title, value, onChange, clearLabel })` filters a
  data table by a range of days. It is a dashed toolbar button in the
  facet's look that names the chosen days and opens shadcn's `Calendar` in
  range mode, with Monday first and the calendar in Dutch on a Dutch page.
  `value` is a `DayRange` `{ from, to }` of ISO days or `null`. Replace a
  pair of native From and To date inputs with it.
- `Calendar`, shadcn's calendar over `react-day-picker` 10.0.3 (MIT), a new
  dependency of the package.
- `useFormat().dayRange(from, to)`, `dayRangeWriter(locale, dateFormat)` and
  `utcDay(day)` write and read ranges of ISO days.
