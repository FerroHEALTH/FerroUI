- Breaking: `PreferencesPage` takes `sections: { id, legend, content }[]` in
  place of `children`, and draws each as a fieldset of its own with its
  legend, after Language and region, so a product's choices are a named
  group rather than part of Appearance. A console moves its `children` into a
  section with the legend its canvas gives.
