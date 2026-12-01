# Tester email for the day 0.3.1-beta.3 is approved (draft, 2026-11-30; reworded 2026-12-01)

Two templates. Jason sends the first the day Google approves 0.3.1-beta.3 on the closed track. It goes without
codes (Jason, 2026-12-01): a tester who sees Pro tags after the update replies, and Jason answers with the
second, "Reply with a code".

The codes are made in Play Console for `pitplanner_pro`; Jason keeps them outside the repo. `[CODE]` in the
second template is a placeholder: never put a real code in this file.

Check before sending: the redeem steps in the second template are how the app is built, and they are tried
for real in the license test (TASKS T-121, "redeem a promo code on a fresh install"). If that test finds a
different step, change them to match.

## The email

Subject: Pit Planner update, and Pro

```
There's a Pit Planner update on Google Play. If your phone hasn't updated it yet, open Play, find Pit Planner and tap Update.

This one adds Pit Planner Pro. It's a one-time $4.99 that opens the rest of the foods and smokers. You're a tester, so you don't pay.

If you'd already set up the app, Pro should already be on. To check, open Gear and scroll to the bottom. The Pit Planner Pro row should start with "On".

If Pit Planner shows Pro tags after the update, reply to this email and I'll send you a code.

Tell me if anything looks off.
```

## Reply with a code

Jason sends this to a tester who asks. One code per tester, in place of `[CODE]`.

Subject: Your Pit Planner Pro code

```
Here's your code for Pit Planner Pro:

[CODE]

To use it, go to Gear > Pit Planner Pro > Redeem a code. That opens Google Play. Enter the code there, then go back to Pit Planner.

If Pro still isn't on, tap Restore purchase on the same sheet.
```
