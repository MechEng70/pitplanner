# Pit Planner mockups

PNG exports (390x844 at 2x) of the mockup canvas: https://claude.ai/artifact/HTLvrL9LnmkuoPLip1v9dz

The canvas is the live, editable version. These PNGs are a snapshot for the repo and for Claude Code to look at while building. Re-export after changing the canvas.

`source/` holds the canvas artboard files (.dc.html) and layout (canvas.json) as of this export. They need the canvas runtime to render; open the canvas link to view or edit them.

Numbered in flow order: first launch (01-03), Plan (04-11), Cook (12-15), Gear (16-20).

Where the app has moved on from a picture here (the picture is not redrawn):

- `10-chicken-details.png`: the Prep row (the brine options) is gone from Food details (T-089, 2026-11-30).

## Palette mockups (2026-12-03, T-087)

Pictures 21 to 29 are not on the canvas. They show palette A "Charcoal and Amber" in dark and light, and the
new Colors and Mode picker, for Jason's review. Same size as the others (390x844 at 2x). The values are in
`docs/proposals/2026-12-03-palettes.md`.

| Picture | Shows | Made from |
|---|---|---|
| `21-plan-a-dark.png`, `22-plan-a-light.png` | Plan | `Main.dc.html` (picture 05) |
| `23-live-cook-a-dark.png`, `24-live-cook-a-light.png` | Live cook | `Cook.dc.html` (picture 12) |
| `25-gear-a-dark.png`, `26-gear-a-light.png` | Gear, scrolled to the App group, with the new Colors row | `Pit.dc.html` (picture 16); the App group is redrawn as the app has it today |
| `27-cook-options-a-dark.png`, `28-cook-options-a-light.png` | The Cook options sheet | `Controls.dc.html` (picture 13) |
| `29-gear-colors-a-dark.png` | New: the Colors and Mode picker, B and C with a Pro tag | new |

`source/palettes/` holds one plain HTML file per picture (no canvas runtime needed). Every color is a CSS
variable in the file's `:root` block, named as the tokens and roles of the palettes file; the markup is the
canvas artboard's with each color replaced by its role, not a recolored picture. To redraw a screen in another
set, replace the `:root` block. To export:

```
google-chrome --headless=new --hide-scrollbars --force-device-scale-factor=2 --window-size=390,844 \
  --screenshot=docs/mockups/21-plan-a-dark.png docs/mockups/source/palettes/21-plan-a-dark.html
```

What differs from the canvas pictures on purpose: accent as text and icon uses `accentText`; the "rest" label
on the hold bar is the secondary text shade, as the app draws it; in A light the bars carry the proposed 1 dp
darker edge; the Pro row's avatar uses the proposed `onGoldContainer`.
