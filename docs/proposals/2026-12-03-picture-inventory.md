# Pictures in the six color sets: inventory and plan (2026-12-03)

T-130, planned for 0.4.0. Docs only: nothing is built. Counted read only by a Sonnet agent in both repos
(`pitplanner` on `main`, `pitplanner-site` as on disk, never edited); the main session wrote the plan and the
estimates. Counts are by command; the commands are at the end.

## Decided (Jason, 2026-12-03)

- With 0.4.0 the website gets a palette switcher (A, B, C) next to its light and dark switch. The site's own
  colors and all its screenshots change with it: all 6 sets (A, B, C x light, dark). Not before 0.4.0 ships (B
  and C are Pro).
- The store listing keeps A dark (Play shows one set). The user guide in the repo keeps A dark (his to
  confirm).
- Shipped pictures come from the rig, never by recoloring screenshots. Why: anti-aliased edges and
  semi-transparent layers do not map, one dark color plays two roles in light mode, and dark to light is an
  inversion.

## Headline

- App repo: 88 tracked pictures outside `legacy/` (79 before today's 9 palette mockups). Site repo: 17 served,
  20 more on disk that are not served.
- App screenshots in use: 26 in the app repo (21 guide, 5 fidelity; README shows 4 of them) and 15 on the
  site. They are 27 different screens and states.
- **All 6 sets: the site's 15 screenshots, so 90 files** (14 states shot 6 times, the hero is a crop of one).
- **A dark only: the 26 guide pictures, the store listing's (count not in the repo), and `og.png`.** They are
  all redone once anyway: every picture today shows the dropped brown and orange.
- No redo: 29 mockups, 23 proposal pictures, 1 third-party chart, the site's 20 review shots, `legacy/`.
- Today no single command makes the pictures: 17 of the 26 come straight from a rig run and are copied by
  hand, 8 are retaken by hand with the rig's helpers or a release APK, 1 is fully by hand. The rig never sets
  light or dark.
- Size: about 5 agent sessions (range 4 to 7), about 10 to 14% of a week. Waits on T-087.

## 1. Every picture

Screenshots are 1080x2248 PNG: emulator `pitplanner` (1080x2376), 115% font, seeded data, status bar cropped
by `tools/device/crop.py`. "Rig" names the `tools/device/run.sh` test; the rig writes to
`tools/device/out/<scale>/` (git-ignored) and a person copies and renames the file. Sets: **6** all six,
**A** A dark only, **no** not redone.

### App repo, `docs/guide/` (21 pictures, 5.08 MB; all in `docs/USER-GUIDE.md`)

| File | Screen and state | Also used | Made today | KB | Sets |
|---|---|---|---|---|---|
| `setup-welcome.png` | Setup 1 of 3: units, Fahrenheit and pounds picked | site | rig `setup` | 135 | 6 |
| `setup-cookers.png` | Setup 2 of 3: Pit Boss Sportsman 850, griddle, oven | site | rig `setup` | 205 | 6 |
| `setup-picker.png` | Pick your smoker sheet, Pro tags on other makes | | rig `setup`, retaken from the release APK | 189 | A |
| `plan-empty.png` | Plan, empty, "What are we cooking?" | | rig `plan`, seed empty | 140 | A |
| `plan-main.png` | Plan, 3 foods, fire 6:20 AM, no conflicts, Start cook | site (and its hero, a crop), README | rig seed tomorrow, retaken by hand | 188 | 6 |
| `plan-add-food.png` | Add food sheet with Pro tags (free install) | site has an older one without Pro tags | rig `plan-sheets`, retaken from the release APK | 199 | 6 |
| `plan-food-details.png` | Brisket details sheet, 12 lb, result bar | site | rig `food-details` | 166 | 6 |
| `plan-temp-menu.png` | Smoker temp menu over Plan, 225F ticked | site | rig `plan-sheets`, seed mockup | 169 | 6 |
| `plan-conflicts.png` | Conflicts sheet, wings at 225F and 350F | site | rig `plan-sheets`, seed clash | 212 | 6 |
| `start-check.png` | "Alerts may not ring" sheet, one permission off | | by hand with the rig's helpers | 216 | A |
| `cook-live.png` | Live cook, on plan, next "Check the brisket", lanes | site, README | rig seed cooking, retaken by hand (all alerts on) | 227 | 6 |
| `lock-screen-alert.png` | Locked emulator, clock, one step alert, wallpaper | README | by hand, release build (the rig refuses non-app windows) | 1164 | A |
| `gear-main.png` | Gear, top: cookers, your numbers | | rig `gear`, retaken by hand | 202 | A |
| `gear-main-end.png` | Gear, end: App group, Pro on, version line | | by hand, release APK upgraded from beta.2 | 188 | A |
| `pro-add-food.png` | Add food with Pro tags (same state as `plan-add-food.png`) | | by hand, release APK, clean install | 199 | A |
| `pro-upgrade-sheet.png` | Pit Planner Pro sheet, "Tri-tip is a Pro food." | | by hand, release APK | 188 | A |
| `pro-gear-row.png` | Gear, end, free install: the Pro row, version line | | by hand, release APK | 192 | A |
| `history-main.png` | Cook history: rate card, one cook | site | rig `history` | 207 | 6 |
| `history-cook.png` | One saved cook open in a sheet | | rig `history` | 207 | A |
| `shared-plan.png` | Open shared plan sheet | site | rig `shared` | 217 | 6 |
| `debug-send.png` | Alarm tests screen, Send to developer | | rig `followups` | 268 | A |

### App repo, `docs/fidelity/` (5 pictures, 1.08 MB; all in the guide)

| File | Screen and state | Also used | Made today | KB | Sets |
|---|---|---|---|---|---|
| `rn-03-setup-alerts.png` | Setup 3 of 3: alerts, all on | site | rig `setup` | 244 | 6 |
| `rn-12-live-warned.png` | Live cook, ahead, alerts-off and conflict banners | | rig `live-warnings`, seed warned | 254 | A |
| `rn-13-cook-options.png` | Cook options sheet | site | rig `cook-options` | 226 | 6 |
| `rn-15-cook-finished-rate.png` | Cook finished, rate card "Use 0.74 / Keep 0.75" | site, README | rig `cook-finished`, seed finished-blend | 217 | 6 |
| `rn-18-griddle.png` | Griddle sheet over Gear | | rig `gear` | 144 | A |

### App repo, the rest

| Group | Files | What | Used | Made | Sets |
|---|---|---|---|---|---|
| `docs/mockups/*.png` | 29, 780x1688 (20 canvas, 9 added 2026-12-03) | Design mockups; 01 to 20 in the dropped palette | no doc embeds them; SPEC names the folder | 01 to 20 exported from the canvas by hand; 21 to 29 rendered from `source/palettes/*.html` | no (01 to 20 stay as the record of layout) |
| `docs/proposals/**.png` | 23 (5 temp-step, 18 Pro plan) | Proposal mockups | their own READMEs | rendered from the HTML beside each | no |
| `docs/screenshots/pitboss_001.jpg` | 1, 3168x1440 | The Pit Boss app's temp chart, not Pit Planner | not embedded | by hand on a phone | no |
| `assets/` and `assets/brand/` | 9 | Icon layers, two splash files (not referenced), brand SVGs and avatar | `app.config.ts`, the site's `icon.png` | brand art | open (sizing question 3) |
| Store listing | 0 in the repo | Phone screenshots and the feature graphic live in Play Console | Play | by Jason; count not known | A |
| Rig output `tools/device/out/` | not listed | git-ignored working files | no embed or link from any doc; about 20 plain path mentions in HANDOFF and ROADMAP | rig | no |
| `legacy/` | 51 | the 0.2.0 app | reference only | | no |

### Site repo (17 served, 505 KB; all on `index.html`)

Screenshots are 540 wide lossy WebP, half the size of a guide picture, shown 190 to 270 px wide. Checked by
pixels: 12 are a guide or fidelity picture at half size. The converter and its settings are not recorded
anywhere. One set (dark) serves both site themes today.

| File | Screen and state | Source | Loads | KB | Sets |
|---|---|---|---|---|---|
| `img/hero-plan.webp` (540x1083) | Plan, 3 foods | `plan-main.png`, a sliver cut under the title | eager | 25 | 6 |
| `img/setup-welcome.webp` | Setup 1 of 3 | guide | lazy | 21 | 6 |
| `img/setup-cookers.webp` | Setup 2 of 3 | guide | lazy | 30 | 6 |
| `img/setup-alerts.webp` | Setup 3 of 3 | fidelity `rn-03` | lazy | 38 | 6 |
| `img/plan-main.webp` | Plan, 3 foods | guide | lazy | 26 | 6 |
| `img/plan-add-food.webp` | Add food, **out of date**: no Pro tags, a Turkey group | an older rig picture; the site's `pro-site` branch replaces it | lazy | 26 | 6 |
| `img/plan-food-details.webp` | Brisket details | guide | lazy | 23 | 6 |
| `img/plan-temp-menu.webp` | Smoker temp menu | guide | lazy | 21 | 6 |
| `img/plan-conflicts.webp` | Conflicts sheet | guide | lazy | 29 | 6 |
| `img/cook-live.webp` | Live cook | guide | lazy | 33 | 6 |
| `img/lock-screen-alert.webp` (540x496) | Two alerts in the notification shade, with Done and +15 min | **not found**: it is not the guide's lock-screen picture | lazy | 9 | 6 |
| `img/cook-options.webp` | Cook options sheet | fidelity `rn-13` | lazy | 31 | 6 |
| `img/cook-finished-rate.webp` | Cook finished, rate card | fidelity `rn-15` | lazy | 34 | 6 |
| `img/history-main.webp` | Cook history | guide | lazy | 29 | 6 |
| `img/shared-plan.webp` | Open shared plan | guide | lazy | 32 | 6 |
| `og.png` (1200x630) | Brand card with an older Plan screen in a phone frame | composed by hand | link previews only | 66 | A |
| `icon.png` (1024x1024) | The app icon, shown at 96 px and as the favicon | `assets/icon-only.png` | eager | 32 | open |
| `review-shots/` | 20 page captures of the site, 21 MB | ignored by git, not served | | | no |

## 2. Which sets

| Sets | Pictures | Files to make |
|---|---|---|
| All 6 | the site's 15 screenshots (14 states and the hero crop) | 90 |
| A dark | the guide's 26 (14 of them are the same captures as the site's A dark), the store listing's, `og.png` | 26, plus the store's, plus 1 |
| Open | the icon (app and site) | question 3 |
| None | mockups, proposal pictures, the Pit Boss chart, review shots, `legacy/` | 0 |

The rig run: 27 states. 14 are shot in all 6 sets and 13 in A dark only: 97 captures a release (84 and 13).

## 3. The capture plan

One command per release, on the emulator: `tools/device/shots.sh --version <x>` (new). It reads a table,
shoots, converts, names and writes a manifest. Nothing is copied by hand.

- **The table, `tools/device/shots.tsv`:** one row per state: its name, the rig steps that reach it (the seed
  link, the taps), which sets (6 or A dark), and where it goes (guide, site, store). The 27 rows above.
- **Same data and state in each set.** The seeds are fixed already. The clock is not: Live cook shows "Now"
  and "in 1 hr 13 min" from the real time. The run needs the rig's pinned clock (`build-0.3.2-rig-clock`), set
  to one instant for the whole run.
- **Setting the set.** Palette: a dev-only link that sets Colors (new, with T-087). Mode: the app on System
  and `adb shell cmd uimode night yes|no`, which also turns the notification shade and the bars. Order: for
  each palette, reach each state once, shoot dark, flip to light, shoot again. A sheet stays open across the
  flip, so both modes show the same state. Three passes, not six.
- **The 9 pictures made by hand today become rig steps.** This is most of the work: the lock screen and the
  site's notification shade (the rig refuses non-app windows today; a step that allows it for these two), the
  three Pro pictures and the Gear version line (a release-type build, a free and a Pro state), the
  permission-off sheet, and the three plain hand retakes (Plan, Live cook, Gear top).
- **Status bar cropped,** as today (`crop.py`), on every picture, the lock screen included.
- **Site files:** half size, WebP, with the converter and its settings written in the script (not recorded
  today). The hero crop is a step of the script.
- **Names change when the picture changes.** A site file is `<state>.<set>.<hash>.webp`, the hash being the
  first 8 hex digits of the file's SHA-256, for example `plan-main.b-light.3f9c2e1b.webp`. A changed picture
  gets a new name; an unchanged one keeps its name and its cache. The script writes `shots.json` (state and
  set to file name) and the site reads names only from it. Old files stay on the site for one release, so a
  page cached for 4 hours still finds its pictures, then they are deleted. No file is ever replaced under its
  name. `style.css` and the script keep the `?v=` rule they have.
- **Guide files** keep plain names (`docs/guide/plan-main.png`): GitHub shows the repo's file, no cache
  between. They are written by the same run, A dark.
- **Store:** the run writes the A dark pictures at full size to a folder outside the repo for Jason to upload.
- **Checks in the script:** every row made, every file the size expected, no picture equal to the same state
  in another set (a failed switch), the manifest complete (90 site names).

## 4. The site plan

- **Colors as variables per palette and mode.** Today: 11 variables, dark in `:root`, light by
  `data-theme="light"` and by the system setting when nothing is saved, plus 4 hard-coded colors (the timeline
  demo's bars, the phone frame). Plan: the same variables in 6 blocks, chosen by `data-palette` (a, b, c) and
  `data-theme`; the hard-coded bar colors become variables. The values come from the app's role table, so the
  site and the app can not drift.
- **One palette switcher next to the theme switch:** three swatch buttons (A, B, C), the choice saved in
  `localStorage` beside `theme`, set on the root element by the head script before the first paint, as the
  theme is today. Hidden until the script runs, as the theme button is. The privacy page gets the same head
  script (today it ignores a saved theme).
- **Only the chosen set's images load.** Each picture is an `<img>` with no source and a `<noscript>` copy. The
  script fills in the one file for the saved palette and mode from `shots.json` (inlined in the page). The 14
  lazy pictures are below the fold, so nothing is fetched before the script has named them. The hero is
  written by an inline script where it stands, so the browser never starts on the wrong set. On a switch only
  the pictures on screen load again; the rest load when scrolled to.
- **JS off shows A in the system's mode:** the `<noscript>` copy is a `<picture>` with A light for
  `prefers-color-scheme: light` and A dark otherwise, and the CSS falls back to A the same way. One file per
  picture loads.
- **Weight.** Today: the pictures are 406 KB (15 WebP, 27 KB on average); a first load is 84 KB (HTML 18, CSS
  9, hero 25, icon 32); the whole page scrolled to the end is 465 KB. With 6 sets: about 2.4 MB of pictures on
  the server (range 2.2 to 2.7, light pictures not measured yet), 90 files. A first load grows by 6 to 8 KB
  (five more variable blocks about 1.5 KB, the script about 1.5 KB, the names of 90 files about 4 KB) to about
  91 KB; the whole page in one set stays about 470 KB. A switch costs the pictures on screen, 50 to 110 KB.
  Not part of this, but cheap: the 1024 px icon shown at 96 px is 32 KB of the first load.
- **`og.png`:** one picture, A dark, redrawn by hand with the new Plan.
- The site's own palette today is the ember look that was dropped; its A values replace it at the same time.

## 5. Optional, internal only: recoloring today's pictures for a preview

The question: could a script turn today's dark site screenshots into B dark and C dark well enough for Jason
to preview the site switcher before 0.4.0? Never published, never committed to the site repo.

**It could, for dark to dark.** The app is flat color: 35 token values, no gradients, no photos. Dark to dark
is a one-to-one swap, because in the three dark sets every token still has one value whatever its role.

- **Source:** the 1080 px PNGs in `docs/guide/` and `docs/fidelity/`, not the site's WebP (half size and
  lossy: every edge is already a mix of several colors plus noise). Recolor, then halve and convert.
- **Flat pixels:** a pixel equal to an old token becomes the new token.
- **Anti-aliased edges:** an edge pixel is a mix of two tokens, the shape over what is behind it. For each
  pixel that is not a token, take the two token colors that dominate its 5x5 neighborhood, solve for the share
  of each that best gives the pixel, and write the same share of the two new colors. Mixed in sRGB values, as
  Android draws.
- **Semi-transparent layers** (the scrim over a screen, the band on the lanes, a dimmed avatar): these are
  flat areas in a known mix. Each mix is added to the table as its own color, old and new computed the same
  way.
- **Check:** today's picture recolored to A dark against a real A dark shot of the same state from alpha.3.
  That gives an error number before anyone looks at B or C.
- **What it can not do:** light mode (a dark color plays two roles in light: accent as fill and as text, the
  label on a bar; dark to light is an inversion, and light-on-dark edges do not read the same as dark-on-light);
  the lock screen and the notification shade (wallpaper and system UI); the site's out-of-date Add food and
  its notification picture (no lossless source); a pixel where three colors meet (rare, a small fringe).
- **Size:** half a session, a script outside both repos, the preview site as a local copy.

**The reviewer's view: not needed, there is a real way that costs about the same.** B dark and C dark fit in
today's 35 tokens, as A dark does in alpha.3. A throwaway branch with `tokens.ts` set to B dark, then C dark,
and one rig run each at 115% gives real pictures of the 17 states the rig shoots directly: no fringe to
inspect, and it is the same road the shipped pictures take. The dev build reloads the colors from Metro, so
there is no build between the two. Use the recolor script only if emulator time is the limit. Either way the
preview has the three dark sets only; light waits for T-087.

## 6. Size and what it waits on

| Part | Size | Who |
|---|---|---|
| The table, the one command, pinned clock, palette and mode switching, WebP step, hashed names and manifest, the checks | L, 2 sessions | a Fable or Opus agent (rig work), tests first |
| The 9 hand pictures as rig steps (lock screen and shade, Pro and version states, the permission-off sheet) | M to L, 1 to 2 sessions | a Fable agent |
| The site: 6 variable blocks from the role table, the switcher, the image loading, the privacy page, a JS-off check | M, 1 to 1.5 sessions | an Opus agent, in the site repo, on Jason's word |
| The runs: 97 captures, reading every picture once, the guide and README in A dark, the store folder | main session, emulator time not measured (three passes of today's run) | main session |
| `og.png` in A dark | S, by hand | main session |

**About 5 agent sessions (range 4 to 7), about 10 to 14% of a week's usage.** Confidence: medium on the rig,
low on the lock screen steps (the rig has never shot a non-app window).

Waits on:

- **T-087 built:** light mode, the three palettes, and a dev way to set Colors. Nothing here can be shot
  before it, except A dark.
- The rig's pinned clock (`build-0.3.2-rig-clock`) on `main`.
- 0.4.0 shipped, before the site shows B and C.
- Jason: the guide keeps A dark (to confirm); how many store screenshots there are and whether a feature
  graphic exists; the icon (question 3); where the site's notification picture came from, or a yes to shoot a
  new one.

## How it was counted

```
git ls-files | grep -iE '\.(png|jpe?g|webp|gif|svg|avif|ico)$' | grep -vE '^(legacy|node_modules|android)/' | wc -l   # 79, 88 with today's mockups
git ls-files legacy | grep -iE '\.(png|jpe?g|webp|gif|svg|avif|ico)$' | wc -l      # 51
grep -c '<img' docs/USER-GUIDE.md                                                # 26
grep -rnE 'tools/device/out' README.md docs --include='*.md'                      # path mentions, no embeds
grep -n 'uimode\|night\|dark' tools/device/*                                      # nothing: the rig sets no mode
# site: git ls-files; find review-shots -name '*.png' | wc -l (20); stat -c %s for bytes; PIL for sizes
# site pictures against the guide: each guide PNG halved (LANCZOS) and compared, mean difference under 2 of 255
```

Not found, with what was searched: the WebP converter (both repos and their commit messages for `cwebp`,
`magick`, `convert`, `webp`); the source of the site's notification picture; any store listing asset (file
names and the words "store listing", "feature graphic", "screenshot" in the docs); the site's cache headers
(the 4 hours is from a site commit message, not fetched). Of the 20 canvas mockups only 01 and 05 were opened
for this count.
