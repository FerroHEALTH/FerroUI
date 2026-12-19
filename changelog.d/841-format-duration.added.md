- `useFormat().duration(seconds)` and `durationWriter(locale)` write a lag
  or a wait as one unit, the largest that is at least one, rounded down, in
  the page's language ("4 min", "2 sec", "3 hr"). A console that wrote
  its own duration words uses it instead.
