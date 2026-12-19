- `AuthLayout size` (`'sm'`, the default at login-03's 24 rem, `'md'` at
  28 rem or `'lg'` at 32 rem) sets the width of a page without a signed-in
  user, for a card that holds more than a sign-in: a consent or a launch
  picker draws at `lg`, and FerroSMART's sign-in, signed-out,
  session-expired and step-up pages at `md`. `SignInPage`, `SignedOutPage`,
  `SessionExpiredPage` and `SignInStoppedPage` take `size` and pass it on.
