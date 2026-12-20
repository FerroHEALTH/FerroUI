- With scripts off, `Checkbox`, `Switch`, `RadioGroupItem` and the `ChoiceField`
  card draw the state of their native input under `@media (scripting: none)`, so
  a label click on a server-rendered page shows what was chosen. The
  `choice-checked`, `choice-unchecked`, `in-choice-checked` and
  `in-choice-unchecked` variants in `ferrohealth.css` read that input, and the
  checkbox and radio indicators stay in the markup, hidden while unchecked.
  With scripts on the controls look and behave as before.
