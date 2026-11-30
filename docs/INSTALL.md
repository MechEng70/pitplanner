# Installing Pit Planner

Pit Planner is an Android app. You get it from Google Play, like any other app. It takes about a minute.

## Install

1. On your phone, open Google Play and search for "Pit Planner". Or open this page on your phone:
   https://play.google.com/store/apps/details?id=io.github.mecheng70.pitplanner
2. Tap "Install", then "Open".

## Updates

Google Play updates the app, the same as your other apps. Pit Planner does not check for updates itself. To
update by hand, open the Pit Planner page in Google Play and tap "Update".

Your smokers, cook rates, plan and history are kept through an update.

## Moving from a GitHub install

If you installed an earlier version from GitHub (0.2.0, 0.3.0 or a test build), install Pit Planner from Google
Play over it. Do not uninstall first. It is the same app, signed with the same key, so your smokers, cook
rates, plan and history stay.

## First run

Setup has three short steps:

1. **Welcome to Pit Planner:** pick Fahrenheit or Celsius, and pounds or kilograms. Tap Continue.
2. **What do you cook on?** Pick your smoker model, and turn on Griddle, and Oven for holding food, if you
   have them. You need a smoker or a griddle to continue. You can change all of this later in Gear.
3. **Make sure alerts get through:** see below. Then tap Finish setup.

## Allow the alerts

Pit Planner rings at each step of a cook: fire the smoker, wrap, pull. Some of those come at 6 AM with the
phone asleep. Android only lets that happen if you allow it.

On the last Setup step, tap Allow on each row until it shows as on:

- **Notifications:** shows each step on your lock screen.
- **Alarms and reminders:** rings at the exact time, not "around then".
- **No battery limits:** keeps overnight alerts from being delayed. Allow opens Pit Planner's App info.
  From there open the app's battery setting and pick no restrictions, then go back to Pit Planner. The
  names depend on your phone. On most phones: App battery usage, then the words Allow background usage (not
  the switch), then Unrestricted. On a OnePlus: Battery usage, then Allow background activity.

Some phones show a fourth row, **Full-screen alerts**, which wakes the screen for overnight steps. Allow
that too.

Then tap "Send a test alert in 10 sec" and lock the phone. It should ring.

You can finish Setup without these, and the app asks again when you start a cook. To see them later, open
Gear and tap Alerts.

If alerts come late or not at all, check the battery settings for Pit Planner in your phone's settings.

### "Pit Planner has a new look"

Version 0.3.0 was rebuilt from the ground up. The first time you open it after updating from 0.2.0, it
moves your old data across and shows this notice once, with one of three lines:

- **"Your smokers, cook rates, plan and history came over."** Everything moved. Nothing to do.
- **"Some of your old settings couldn't be read. Check Gear before your next cook."** Most things moved.
  Open Gear and check that your smoker and other cookers look right.
- **"Your old data couldn't be brought over. Set up your smoker in Gear to start."** The old data could not
  be read. Set up your smoker again in Gear.

If your oven's holding temperature in 0.2.0 was set below 140F, the notice has one more line: **"Oven hold
raised to 140F, the safe minimum."** Nothing to do. (In Celsius it reads 60C.)

Tap OK to close it.

## If something goes wrong

**Google Play will not install or update the app.** Check that your phone has free storage and that the
Google Play app is up to date, then try again. Do not uninstall Pit Planner: that erases your smokers, cook
rates and history.

**Pit Planner is not in the search.** Open the Play link above on your phone. If it still does not show, write
to the address below.

If it still will not install, email pitplanapp@gmail.com with the version you have (it is at the bottom of
Gear) and what the phone said.
