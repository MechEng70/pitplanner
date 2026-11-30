# Proposal: Pit Planner Pro, a one-time $4.99 purchase

Mockups only (Jason's decisions of 2026-11-30). Nothing in `docs/mockups/`, SPEC, TASKS or `src/` is changed.
Each PNG is 390x844 at 2x with its `.html` source next to it (plain HTML, no canvas runtime). Render with
`google-chrome --headless=new --force-device-scale-factor=2 --window-size=390,844 --screenshot=out.png file.html`.

Every picture comes in two font scales, 115% and 130%. The `-115` and `-130` HTML files are the same page.
Only `--s` on `:root` differs (1.15 or 1.30), and every font size is `calc(<size>px * var(--s))`. Controls keep
their minimum heights and grow with their text. Icons, avatars and the 48 pt targets do not scale, as on Android.
No status bar is drawn.

The pictures follow the built screens where they differ from the approved mockups: `docs/guide/plan-add-food.png`,
`setup-picker.png`, `plan-main.png`, `gear-main-end.png` and the screen code.

## Decided (Jason, 2026-11-30)

- Pro is a one-time $4.99 in-app purchase on Google Play. No subscription.
- Free foods: Brisket and Chicken wings. Tri-tip, St. Louis ribs, Baby back ribs, Pork butt, Chicken breasts and
  Whole turkey are Pro. They show dimmed in Add food, and a tap opens the upgrade sheet.
- Free smokers: the three Pit Boss models and "Not listed? Enter it yourself". Other makes are Pro. Same picker in
  Setup and Gear. Griddle and oven are free. No limit on the number of smokers.
- A shared plan with Pro foods: a free user sees all of it. Start cook asks for Pro.
- Cook history and learned cook rates stay free.
- Gear's "Buy me a bag of pellets" row goes. A Pro row takes its place.

## Pictures

| File | Shows |
| --- | --- |
| `01-add-food-locked-115.png`, `-130` | Add food in the app's order: Beef (Brisket, Tri-tip), Pork (St. Louis ribs, Baby back ribs, Pork butt), Chicken (Chicken breasts, Chicken wings), Turkey (Whole turkey). Brisket and Chicken wings as today. The six Pro foods dimmed, a "Pro" tag where the chevron was. |
| `02-upgrade-sheet-115.png`, `-130` | The upgrade sheet after a tap on Tri-tip, over the dimmed Add food sheet. |
| `03-picker-locked-115.png`, `-130` | Pick your smoker. Pit Boss 820, Pit Boss Sportsman 850 and Pit Boss 850 as today. The other makes from `data/cookers.json` dimmed with the tag (Traeger Pro 780, Ironwood, Woodridge Pro, Weber Searwood, recteq Bullseye, Z Grills 700, Yoder YS640s, then Kamado under the fade). "Not listed? Enter it yourself" as today. |
| `04-shared-plan-pro-foods-115.png`, `-130` | Plan after a free user opened a shared plan: Brisket (free), Tri-tip and Pork butt (Pro). All rows in full with their times. The Pro rows have the tag after the name. Tiles and Start cook as usual. Scrolled to the end, as in `plan-main.png`. |
| `05-start-cook-asks-pro-115.png`, `-130` | The sheet after Start cook on that plan. |
| `06-gear-pro-row-115.png`, `-130` | Gear, scrolled to the end. The App card ends with "Pit Planner Pro" where "Buy me a bag of pellets" was. Free state. |
| `07-gear-pro-on-115.png`, `-130` | The same row once Pro is owned. |
| `08-restore-none-115.png`, `-130` | The upgrade sheet after Restore purchase found nothing. A note above the buttons. All buttons stay. |
| `09-offline-115.png`, `-130` | The upgrade sheet when Google Play can't be reached. A note above the buttons. The buy button reads "Get Pro" with no price. |

## Words in the pictures

- Food and smoker tag: "Pro"
- Upgrade sheet lead line: "Tri-tip is a Pro food."
- Upgrade sheet title: "Pit Planner Pro"
- Lines: "All 8 foods: tri-tip, both ribs, pork butt, chicken breasts and whole turkey" / "Every smoker in the picker" / "Brisket, chicken wings, cook history and your cook rates stay free"
- Buttons: "Get Pro, $4.99" / "Restore purchase" / "Redeem a code"
- Small print: "One payment through Google Play. No subscription."
- Restore found nothing: "No purchase found on this Google account."
- Offline: "Can't reach Google Play. Try again when you're online." Buy button: "Get Pro"
- Start cook sheet: title "This plan has Pro foods", line "Tri-tip and pork butt need Pit Planner Pro.", buttons "Get Pro, $4.99" / "Restore purchase" / "Not now"
- Gear row, free: "Pit Planner Pro" / "All foods and every smoker, $4.99"
- Gear row, owned: "Pit Planner Pro" / "On. Thank you."

## Kit parts used

- The "Pro" tag is the kit's smallest chip: `Chips` with `small` and not selected (28 pt pill, radius 14, 1 pt
  outline border, caption 12, soft text). It is drawn as a label, not a control. The kit has no lock icon and no
  tag or badge part, so nothing new was drawn. `StatusChip` was not used: it has a status dot and is for cook state.
- Dimmed rows: the title and line in the tertiary text color, the avatar at 45% opacity. The tag stays at full
  strength so it reads.
- Add food: `Sheet` (flush, tall), `SearchField`, `GroupLabel`, `ListRow` with `Avatar` and the tag as `trailing`.
- Picker: `Sheet` (tall) with `DashedButton` in the footer, `SearchField`, `Chips` (scroll), `GroupLabel`, `PickRow`.
- Plan: the built screen's `Card` rows, `SelectField`, `Tiles` (equal), outline `Button`, primary `Button` footer.
- Sheets: `Sheet`, primary `Button`, outline `Button`, text `Button`, `InfoBox` for the two notes, `Check` icons
  for the three lines.
- Gear: `GroupCard`, `ListRow`, `IconAvatar` (tone `gold`) with avatar text "pro", `FootLine`.

## Font scale

Checked at 115% and 130% in the HTML. Nothing is cut off, nothing overlaps, and no number, price or time is split.
Where text wraps it wraps between words. Numbers at 130%:

- Upgrade sheet: the first line ("All 8 foods: ...") uses 323 of its 326 pt per line, so 3 pt to spare. The sheet
  is 539 pt tall, 599 pt with the restore note and 623 pt with the offline note. It can be 820 pt tall, so
  nothing scrolls.
- Start cook sheet: "Tri-tip and pork butt need Pit Planner Pro." uses 356 of 358 pt, one line. With a slightly
  wider font it goes to two lines, which is fine.
- Add food: Tri-tip's line "Smoke and sear, or brisket-style" needs two lines in the 236 pt left beside the tag.
  "brisket-style" is kept whole. See the next section: the built row cuts this line today.
- Plan: "2.5 lb, smoke then sear" uses 173 of 176 pt, one line. The tag (46 x 28 pt at 130%) sits after the name
  and drops to its own line when the name is long. "Chicken breasts" plus the tag would not fit on one line at
  130%. The date wraps to two lines ("Sat, Dec 5 at" / "5:00 PM"), as it would today.
- Gear: the free row's line wraps at 130% ("All foods and every smoker," / "$4.99"). The price stays whole. One
  line at 115%.
- Picker: every name fits beside the tag. The longest, "Traeger Woodridge Pro", uses 213 of 292 pt.

## Where the built screens would need to change

1. Add food (`FoodPick.tsx`): `ListRow` cuts its line to one line unless `wrap` is set. At 130% Tri-tip's line
   would end in "..." beside the tag. The Pro rows need `wrap`.
2. Picker (`PickRow` in `src/components/kit/setup.tsx`): it has no trailing slot, only the selected check. The tag
   needs one.
3. Plan card (`PlanScreen.tsx`): the name is one `Text` today. With the tag it becomes a row of the name and the
   tag that wraps.
4. Sheet footer: the kit's `Sheet` footer is a row (two buttons share it). These sheets stack three buttons and
   the small print in a column. That needs a column footer, or the buttons go at the end of the body.
5. Lead line: the kit's `Sheet` has a title only. "Tri-tip is a Pro food." sits under the title as the first body
   line, not above it.
6. Gear's avatar text (`AvatarText` in `GearScreen.tsx`) is green and 17 bold ("hr", "new"). The "pro" avatar
   needs the gold tone, and it is drawn at 14 so it stays inside the 40 pt circle at 130%. At 17 x 1.3 it would
   touch the edge.
7. The version line reads "Pit Planner 0.3.1": Pro ships in 0.3.1 (Jason, 2026-11-30; the main session changed it from a placeholder and rendered the four Gear pictures again).

## Open questions for Jason

1. Owned row (07): drawn with no chevron, not tappable, like Home Assistant. Options: (a) as drawn, (b) tappable,
   opening a small sheet with Restore purchase.
2. Offline (09): "Get Pro" is drawn as on, so a tap tries again. Options: (a) as drawn, (b) off until Play answers.
3. Gear row icon: drawn as a gold avatar with the text "pro", like "hr" and "new". Options: (a) as drawn, (b) keep
   the cup icon, (c) another icon (the kit has no lock or star).
4. Picker with the Kamado, drum and other groups: only Pit Boss is free, so most of the list is dimmed tags. Options:
   (a) as drawn, a tag on every Pro row, (b) a tag on the group label instead of each row.
5. The tag style: drawn as the plain outline small chip. Options: (a) as drawn, (b) the selected small chip
   (ember fill), which stands out more but looks like the "Ready by" and "All" chips that are selections.
