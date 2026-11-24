# Pit Planner Pro: notes for Friday's discussion (2026-11-27)

Started Monday 2026-11-23 evening; Jason asked to finish the discussion on Friday ("this is my first app").
Nothing is designed or built. This page holds what is settled so far and what is still open.

## What Jason said (2026-11-23)

- **Why Pro:** to cover the store fees (Apple's developer program, $99 a year; Google Play, $25 once). Not to
  make money.
- **Beta testers get Pro forever.**
- **The first version on the Play Store will have some limitations** (free tier); which ones is Friday's topic.
- **GitHub:** hide Pro there and publish only the free app.
- He wants to see free versus Pro as a picture.
- Pro on Android and the unlock on iOS: one model for both, or not, is open.

## What the project already says (found 2026-11-23)

- Nothing in SPEC, TASKS or ROADMAP is about a paid tier. The only mention: T-107 (plan changes update a
  running cook) "0.5.0 or a future Pro version" (Jason, 2026-11-23).
- The repo is public and every APK is on GitHub Releases for free. A paywall holds only through Google Play
  Billing and Apple's in-app purchase; anyone can build from public source.
- 0.3.0 is in people's hands for free (Jason, his testers). Gating something they use today takes it away.
- iOS: any digital unlock must use Apple's in-app purchase; the $99 program is needed anyway for other
  people's iPhones (BACKLOG, iOS row).

## Claude's proposals so far (for Jason to correct)

- One one-time "Pro" purchase on both stores (the user sees the same thing). A subscription is not worth it
  for covering fees. At $4.99 after the stores' 15% small-business cut, about 24 sales a year covers Apple.
- Free keeps everything 0.3.0 does. Pro is new features: Home Assistant and live probe temps (0.4.0), Chef iQ
  over Bluetooth, T-107 (update the running cook), the full-screen timeline (T-040), the light theme (T-087).
- Jason's examples to weigh against that: free limited to brisket with Pro unlocking every food; a limit on
  adding smokers.

## Open for Friday

1. Pro only for new features, or something people use today behind it (foods, more than one smoker)?
2. How testers keep Pro forever (Play: a promo code or a tester list; iOS: TestFlight builds or codes).
3. How Pro stays off GitHub: approaches to lay out once the free/Pro line is set (a private module or repo
   for Pro code; the public repo carries only the free app; or Pro gated by store billing alone with the code
   public). The answer decides how much code has to be hidden.
4. The picture of free versus Pro (Claude draws it once the list is set).
5. The hooks in the code: one entitlement check (`isPro`) behind `src/platform/`, so a Pro feature asks one
   place; store billing on Android first, iOS later behind the same interface.
