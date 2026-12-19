- `SettingSource` gains `set` ("From the command line", a value a
  `--set key=value` argument fixed) and `runtime` ("Changed here", a value
  an operator set in the console), and `SettingSourceBadge` draws both with
  their hints in English and Dutch. A console that drew these two as its
  own outline `Badge` passes the source instead.
