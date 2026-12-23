- A chart writes the value it is pointed at with every digit it has, in the
  page's language (#1062). It rounded to three decimals in the browser's
  language, so a laboratory result of 0.0004 read "0".
- `useFormat().number` writes the exact number too, and `numberWriter(locale)`
  does the same outside React. Round a figure you calculated yourself before
  you pass it on.
