# Pit Planner

Pit Planner plans a cook backward from the time you want to eat, and rings a real alarm at each step. It learns
how fast your own smoker cooks and uses those rates in the next plan.

## Screenshots

<!-- SCREENSHOT: readme-plan | Plan with the Saturday menu, 115% font -->

<img src="docs/guide/plan-main.png" alt="Plan with the menu, the serve time and each food's start time" width="320">

Plan: the menu, the serve time and the steps worked out backward from it.

<!-- SCREENSHOT: readme-live-cook | Live cook with the Saturday menu running, 115% font -->

<img src="docs/guide/cook-live.png" alt="Live cook with the next step, its countdown and a lane for each food" width="320">

Live cook: what is next, how long until it, and the lanes for each food.

<!-- SCREENSHOT: readme-lock-screen-alert | Lock-screen alert for a cook step, status bar cropped -->

<img src="docs/guide/lock-screen-alert.png" alt="A step alert on a locked phone with its Done and +15 min buttons" width="320">

The alert on the lock screen. It rings even when the app is closed.

<!-- SCREENSHOT: readme-cook-finished | Cook finished with the rate card, 115% font -->

<img src="docs/fidelity/rn-15-cook-finished-rate.png" alt="Cook finished with planned and actual times and a rate card" width="320">

Cook finished: the new rate is offered, and you choose whether to use it.

## Install

Pit Planner is on [Google Play](https://play.google.com/store/apps/details?id=io.github.mecheng70.pitplanner).
Android only for now. Google Play updates the app. Steps, and how to move from a GitHub install, are in
[docs/INSTALL.md](docs/INSTALL.md).

## Free and Pro

Free: plan and cook Brisket and Chicken wings on a Pit Boss or on any smoker you enter yourself, with every
alert, your cook history and your own cook rates. Griddle and oven are free too.

Pit Planner Pro is one payment of $4.99 through Google Play, no subscription. It adds Tri-tip, St. Louis ribs,
Baby back ribs, Pork butt, Chicken breasts and Whole turkey, and every other smoker in the picker. Anyone can
open and read a shared plan with Pro foods; Start cook asks for Pro. If you had the app before Pro, you keep
everything.

Good to know: if the phone restarts during a cook, unlock it once. The app puts its alarms back by itself, but
on some phones (seen on a OnePlus) no alert sounds until the first unlock after a restart. More in the
[user guide](docs/USER-GUIDE.md), section 11.

## What's in 0.3.0

- A rebuilt app on the same three tabs, with text that follows your font size
- Your 0.2.0 smokers, rates, plan, history and a running cook come across
- Open a plan someone shared with you, and see what changes if you don't have one of their cookers
- Export my data and Restore from a file, in Gear
- Whole turkey, and tri-tip smoked then seared on the smoker when you have no griddle
- Undo for a step you marked Done by mistake
- Warnings during a cook when the smoker is asked for two temps at once or food will hold too long
- When serve moves for one food, the others move with it
- Done and +15 min right on the lock-screen alert, and alarms that come back after the phone restarts

The full notes are in [docs/release-notes/0.3.0.md](docs/release-notes/0.3.0.md).

## Coming next

Planned, not promised.

- 0.3.x: bug fixes.
- 0.4.0: Home Assistant probe temps, read-only, and a light theme that follows your phone.
- 0.5.0: fish, Chef iQ probes over Bluetooth, and a choice of cooker for shared plans.
- iOS: later.

## Food safety

The app suggests times. A thermometer decides when food is done, so check the temperature before you serve it.
Safe temperatures come from the USDA FSIS
[Safe Minimum Internal Temperature Chart](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart).

## Privacy

There is no account and no server. Pit Planner has no ads and no analytics of its own. Your cookers, plans, cook
rates and history stay on your phone. The app no longer asks GitHub for anything. Pit Planner Pro is bought
through Google Play: Google handles the payment, and Google's billing library inside the app talks to Google to
do it. A plan or your data leaves the phone only when you send a file yourself. If Android
backup is on, your Pit Planner data can come back when you set up a new phone.

Building it yourself: see [docs/DEVELOPING.md](docs/DEVELOPING.md).
