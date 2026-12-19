- `SignInPage provider` is optional. Without it the page draws the basic
  form alone, with no provider button and no "or", and its Sign in button
  is the primary one. The props (`SignInMethods`) require `provider`,
  `basic` or both. A product configured with the basic form and no OpenID
  provider passes `basic` alone. `SignInProvider` and `BasicSignIn` name
  the two. The agent kit's `console-sign-in` skill says so; copy it again.
