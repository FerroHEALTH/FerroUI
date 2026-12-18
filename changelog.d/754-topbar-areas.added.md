- The top bar takes a console's areas (`view::shell::TopBar::areas`, each
  a `view::shell::Area` of its words, its link and whether the page is in
  it): from 64 rem up a row of links after the lockup in a `<nav>` named
  "Areas", the current one marked `aria-current="page"` and drawn as the
  sidebar draws its page; below 64 rem one menu button
  (`view::action_menu::Trigger::Area`) that shows the current area and
  lists the areas in its menu, the bottom sheet below 40 rem. Breaking:
  `TopBar` gains the `areas` field (pass `Vec::new()` for none) and
  `Trigger` the `Area` variant.
