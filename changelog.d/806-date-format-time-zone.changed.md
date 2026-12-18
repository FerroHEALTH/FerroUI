- Breaking: `I18nProvider` takes the person's `timeZone` (an IANA name) and
  `dateFormat` (`medium`, `short` or `iso`) beside `locale`, and `useFormat`
  writes dates and moments in them, so the server render and the browser
  render agree and the choice on Preferences takes effect. `PreferencesPage`
  offers the three formats in the package's words, each shown on a sample
  day, and drops its `dateFormats` prop; `PreferenceValues.dateFormat` is a
  `DateFormat`. A console shares `timeZone` and `dateFormat` with every page,
  passes them to `I18nProvider`, removes `dateFormats`, and maps a saved
  pattern to one of the three formats.
