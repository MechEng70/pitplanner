# Pit Planner mockups

PNG exports (390x844 at 2x) of the mockup canvas: https://claude.ai/artifact/HTLvrL9LnmkuoPLip1v9dz

The canvas is the live, editable version. These PNGs are a snapshot for the repo and for Claude Code to look at while building. Re-export after changing the canvas.

`source/` holds the canvas artboard files (.dc.html) and layout (canvas.json) as of this export. They need the canvas runtime to render; open the canvas link to view or edit them.

Numbered in flow order: first launch (01-03), Plan (04-11), Cook (12-15), Gear (16-20).

Where the app has moved on from a picture here (the picture is not redrawn):

- `10-chicken-details.png`: the Prep row (the brine options) is gone from Food details (T-089, 2026-11-30).

## Palette mockups (2026-12-03, T-087)

Pictures 21 to 31 are not on the canvas. They show palette A "Charcoal and Amber" in dark and light, the
new Colors and Mode picker and the step alarm, for Jason's review. Same size as the others (390x844 at 2x). The values are in
`docs/proposals/2026-12-03-palettes.md`.

| Picture | Shows | Made from |
|---|---|---|
| `21-plan-a-dark.png`, `22-plan-a-light.png` | Plan | `Main.dc.html` (picture 05) |
| `23-live-cook-a-dark.png`, `24-live-cook-a-light.png` | Live cook | `Cook.dc.html` (picture 12) |
| `25-gear-a-dark.png`, `26-gear-a-light.png` | Gear, scrolled to the App group, with the new Colors row | `Pit.dc.html` (picture 16); the App group is redrawn as the app has it today |
| `27-cook-options-a-dark.png`, `28-cook-options-a-light.png` | The Cook options sheet | `Controls.dc.html` (picture 13) |
| `29-gear-colors-a-dark.png` | New: the Colors and Mode picker, B and C with a Pro tag | new |
| `22b-plan-a-light.png`, `24b-live-cook-a-light.png`, `26b-gear-a-light.png`, `28b-cook-options-a-light.png` | The same four A light screens with the cooler neutrals (Jason, 2026-12-03: background #f4f5f7, not #f6f5f2). 22, 24, 26 and 28 are the first, warm draw, kept until he approves | as 22, 24, 26, 28 |
| `30-alarm-a-dark.png`, `31-alarm-a-light.png` | The step alarm: the app as an overnight alert opens it, at the step's time (6:20 AM, "Fire the smoker to 225F, 1 min overdue", Behind). 31 uses the cooler neutrals | `Cook.dc.html`, redrawn from the built screen (the emulator picture `tools/device/out/alpha3-2026-12-03/alarm-fullscreen-a-dark-115.png`) |

`source/palettes/` holds one plain HTML file per picture (no canvas runtime needed). Every color is a CSS
variable in the file's `:root` block, named as the tokens and roles of the palettes file; the markup is the
canvas artboard's with each color replaced by its role, not a recolored picture. To redraw a screen in another
set, replace the `:root` block. To export:

```
google-chrome --headless=new --hide-scrollbars --force-device-scale-factor=2 --window-size=390,844 \
  --screenshot=docs/mockups/21-plan-a-dark.png docs/mockups/source/palettes/21-plan-a-dark.html
```

The step alarm has no screen of its own in the app. Between 10 PM and 7 AM a step's alert wakes the screen and
opens the app where it was left; pictures 30 and 31 show the Cook tab, where a cook leaves it. Its words are
the built screen's: the overline "At 6:20 AM" and the title with ", 1 min overdue" in the warning color, the
status "Behind", Done and Adjust. The alert itself on the lock screen (picture 14) is drawn by Android in the
phone's own light or dark; only its icon's tint is the app's accent. On a phone with a screen lock the app
does not draw over the lock screen, so the lock screen's alert is what shows first there; that was not
checked on a locked phone today.

What differs from the canvas pictures on purpose: accent as text and icon uses `accentText`; the "rest" label
on the hold bar is the secondary text shade, as the app draws it; in A light the bars carry the proposed 1 dp
darker edge; the Pro row's avatar uses the proposed `onGoldContainer`.
