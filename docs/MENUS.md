# Menus — Figma menu system notes

Working memory for the M&P menu standardization in the Figma file **"Menus"**
(print menus, register screens, A-frames). Written 2026-11-24, updated 2026-12-04. Prefer this over
re-deriving; verify node ids still exist before relying on them.

**File key: `bdrughnBgSFvhkIRMp1wjM`**
(`https://www.figma.com/design/bdrughnBgSFvhkIRMp1wjM/Menus`). This doc carried
node ids but never the file itself, which cost a search.

## How the file is organized

- **Master page** (`** MASTER MENU ITEMS **`, node `928:3400`) is the source of
  truth for every item. Sectioned: Badges (1), Sandos (20), Lunch (4),
  Sides & Pastries (9), Drinks (19), Specialty Iced Coffee (4), plus a
  "NOT MASTERS – old frame + stray instances (safe to delete)" section that can
  be cleared.
- Every live menu uses **instances** of those masters. Change copy or price on
  the master and every menu follows. Don't type item copy into a menu directly.
- Masters are auto-layout: a "Title and Price" row (title + price, BASELINE
  aligned), description, modifier line, optional yellow "Tag" chip.
- **NEW badge** is a component, `BADGE / NEW` (`3869:151`). It sits ABSOLUTE in
  the title row with left padding (66) on the row, so the price baseline still
  lines up. All 11 old copies were replaced with it.
- **Hotbox items stay on BOW only.** Catering pages are out of scope.

## Format rules

- Prices use the short form: `2.5`, `11.5` — never `2.50`.
- Avocado add-on is **2.5 everywhere** (Patty Melt was 2; fixed 2026-11-24).
- Sausage and chorizo add-ons are **3** (confirmed 2026-11-30 — masters say 3).
- Fancy is **12** (now on its master).
- Descriptions say "Vital Farms fried egg(s)" — "pasture-raised" lives on the
  Vital Farms sticker and Maple Clucker's line, not in item copy.
- Loaded Hash Brown uses the short copy: "Topped with melted cheddar, Monterey
  and Gruyère, sour cream, bacon and scallions".
- Name aliases settled: Chips → Potato Chips, Our Family Farms Milk → Our
  Family Farm Milk, Apple Grape Juice → Grape Apple Juice.

## Print sizes

- 8.5×11 with 0.125" bleed = **630×810 pt** (612×792 trim + 9 pt each side).
  Guides at the trim and at a 0.25" safe margin. JMP and BAY print menus are set
  up this way.
- LEX print (front/back) is 810×630 = 11.25×8.75 in, already includes bleed.
- A-frames are 24×36 (frame 3084×4594).

## Where each location stands

| Menu | State |
|---|---|
| JMP / BAY print | Clean, 630×810 with bleed, all items linked |
| LEX print + 2 registers | Rebuilt with auto-layout columns (sandos, lunch, sides & pastries) |
| BOW sandos + favorites screens | Linked; favorites keep their all-caps style; lunch items 560 wide |
| Screen concepts A (hero split) / C (price board) | On the JMP page; C has SPACE_BETWEEN prices and an 88 px "★ OUR FAVES" bar |
| FHB vertical screens | Linked 2026-11-30: 11 sandos, coffees, specialty iced coffees, English Muffins. Breads, teas, Muffins/Cookies stay local text. Section rules straightened. Fave stars + OUR FAVES key (label in Mike's Green — mustard vanishes on mint) |
| LEX Screen 2 | Reflowed 2026-11-30: one type scale (names 30, prices 24, subtitles 18, headers 48); left = Coffee & Tea + Drinks strip under a rule; right = Sides & Pastries + Retail. All title/price rows BASELINE (instance overrides) |
| A-frames | Per-location `*_AFRAME_NOV 2026` frames, see below |

Still unlinked: LEX coffee/tea lists, BOW iced coffee + specialty paragraphs.
Sparkling Water was removed from LEX Screen 2 (had no price).
BAY drinks list is a different size from JMP's.

## A-frames

Page `M&P - AFRAME MENUS`. Live set: `JMP / BAY / HSP / BOW / LEX / FHB -
AFRAME_NOV 2026`. Each lists **that location's** sandos, two columns, faves
marked with a mustard Fave Star (`Fave / <ITEM>` wrapper, star ABSOLUTE in the
left margin; size ≈ 24.8 × item scale, x ≈ −35.9 × scale) and an OUR FAVES
key in the bottom-right panel.

**Faves = Fancy, Bfast Grilled Crack, Mission Bfast Burrito, Classic.**

Cross-checked against each location's own menu pages on 2026-11-30:
JMP/BAY/HSP/BOW matched (BAY has no McLustin). Fixed: FHB had McLustin (not
sold there) → swapped to Grilled Cheese; LEX was missing Grilled Cheese → added,
column gaps tightened to 75 in both columns so it clears the OUR FAVES panel.

Lockup: the location icon sits under the pennant's tail (see SITE-PLAN.md for
the exact proportions). Still to fix on **LEX**: it carries the BOW MARKET icon
as a placeholder and has no QR in the yellow banner.

**A-frames still missing a QR: LEX and HOTBOX** (`4184:3722`). See
`docs/MENU-EDITS.md` section 3b — the Hot Box one needs its destination and GA
property settled first, because `utm_medium=qr` only resolves on a property
that carries the "Print / QR" custom channel group.

Lexington icon: drafts in `Projects/M&A/Icons/Lexington/` (tricorn, lantern,
Eggy-in-tricorn). Seena's own tricorn is `lex-tricorn.svg`. Nothing chosen yet.

Earlier exploration frames (`A-FRAME – SANDOS …draft`) can be deleted.

## QR decision

Point the printed QR at a URL on a domain M&P controls, with UTMs on the
printed URL (`utm_medium=qr`). Because the A-frames promise menu **and**
loyalty, the plan is a small per-location fork page (Menu & Order / Join
Rewards) — see `SITE-PLAN.md`.

## The local plugin

Figma's MCP server can't load the Benton fonts, so any text change made from
Claude fails. Text work runs through a local dev plugin that Seena runs in Figma
desktop: **"M&P Screen Styles"**, at
`tools/figma-plugin/` in this repo (`code.js` + `manifest.json`); the original
lives at `Projects/M&A/Figma Plugins/M&P Screen Styles/` until Figma is
pointed at the repo copy.

**Keep the two copies in sync.** Figma loads the OneDrive folder, so a command
added only there never reaches the repo (and the other machine), and vice versa:
on 2026-12-08 the Windows copy was missing 17-18 while the repo was missing the
egg fix. Edit the repo copy, then copy `code.js` + `manifest.json` over.

**Lato (Hot Box) and Noto Sans (print, A-frame fine print) DO load through the
MCP**, so those can be edited directly. Only Benton needs the plugin.

| # | Command | Notes |
|---|---|---|
| 1–4 | screen styles, text fixes, print fixes, finish masters | already run |
| 5 | Reflow text | **run any time layout looks off** |
| 6 | Drinks / sides fix | already run |
| 7 | BOW + LEX linking, new masters | already run |
| 8 | NEW badge + sides fixes | already run |
| 9 | Copy audit | already run |
| 10 | Avocado 2.5 | already run |
| 11 | A-frame flow: labels, prices, columns | re-run after edits to the early A-frame drafts |
| 12 | FHB: short prices + reflow | already run |
| 13 | LEX: short prices + reflow | already run |
| 14 | LEX screen 2: one type scale (30 / 24 / 18) | re-run after adding items to LEX Screen 2 |
| 15 | LEX register + print: even text sizes | makes copies, originals untouched |
| 16 | FHB print back: catering panel text | adds text only |
| 17 | Modifier copy: add bacon / add egg* | see manifest |
| 18 | LEX back: drinks baselines on the grid | see manifest |
| 19 | Egg advisory: new wording | already run 2026-12-08; swaps the old sentence, keeps each layer's font |
| 20 | Loaded Hash Brown: one wording everywhere | master add-on spacing + resets FHB's own description / line break to the master copy; non-breaking spaces inside each add-on so lines only wrap at the bullets; then reflows. Ran 2026-12-09 (14 instances verified), re-run for the no-wrap change |

Command 11 re-measures loose labels, keeps each price on its title line (a
title too long for its column fills the space left of the price and wraps),
and makes equal-count columns end on the same line.

## Gotchas (cost real time)

- **Layout edits from the API leave text geometry stale** until the plugin
  re-measures with fonts loaded. A screenshot right after an API edit lies;
  run 5 (or 11 on A-frames) before judging.
- **Scaled instances read `textStyleId` as empty**, and applying a text style
  to scaled instance text resets the instance to 1x. That's why "Print" text
  styles were abandoned in favour of WRAP/FILL title rows.
- `frame.rescale` turns child instances FIXED — set them back to FILL after.
- Vectors set to SCALE constraints stretch when an instance's width changes
  (the stretched NEW stickers). Pin them MIN/MIN.
- A nested auto-layout frame in the title row breaks BASELINE price alignment.
  Use an ABSOLUTE badge + row padding instead.
- `maxWidth` **can't be overridden on an instance's sublayer** — size titles
  with FILL/fixed width from the plugin instead.
- Switching an auto-layout frame from horizontal to vertical keeps its old
  fixed size on the new axis — set it back to hug or content gets cut off
  (the faves panel did this).
- The reflow skips non-auto-layout components (badges) and nested instances;
  touching those produced 39 harmless errors once.
- `counterAxisAlignItems` **can** be overridden on an instance sublayer
  (used for BASELINE prices on LEX Screen 2); `maxWidth` can't.
- FHB screens are frames rotated −90°. New upright content needs its
  `relativeTransform` set from the inverse of the frame's absolute transform.
- `outlineStroke()` drops the outline far from the source (~7,700 px away);
  move it back before any boolean op. Boolean subtract follows **layer
  order**, not array order — the bottom-most layer is the one cut.
- The MCP screenshot service caches renders; if a screenshot shows an old
  state, request it again at a different `maxDimension`.

## Hot Box at Bow — the colour rules (measured 2026-12-04)

Hot Box surfaces at Bow are pink-ground with red as an ACCENT. The rule that
matters:

- **Red can never carry text on pink.** Measured `#fe030c` on `#fcb9ba` =
  **2.44:1**, which fails at every size — the 11px legal line and the 60px
  header alike. Every word on 2-CL screens 2 and 3 was set this way.
  This is the same rule as "OG Green can never carry text" for M&P and
  "pink on red 2.79, never" for Hot Box. Red and pink are not a text pair in
  either direction.
- **Type on pink is INK `#231f20` — 9.93:1.** Red is for the wordmark, rules,
  oval plates and section bars.
- **A red section bar carries WHITE type at 4.3:1**, which passes large-text
  only, so bar labels must stay >=24px bold. They are 32px Lato Black.
- Brand values are `#ee202e` red, `#fac3c1` pink, `#231f20` ink. The Bow
  screens had drifted to `#fe030c` / `#fcb9ba` / `#fe1419`; corrected
  2026-12-04 across all five live Hot Box surfaces.
- **Hot Box is Lato, M&P is Benton.** This also decides tooling: Benton cannot
  load through the Figma MCP, so Benton text needs the local plugin, while
  Lato text can be set directly from the MCP.

Live Hot Box surfaces (the catering frames are OLD and out of scope):

| Surface | Node |
|---|---|
| BOW 2-CL screen 1 (redesign) | `4286:642` |
| BOW 2-CL screen 2 | `2178:5944` |
| BOW 2-CL screen 3 | `4034:17657` |
| BOW 11-2 screen 3 | `2797:1887` |
| HB PRINT MENU | `4171:3297` |
| HOTBOX A-frame | `4184:3722` |

The HOTBOX wordmark + rule assembly is `2178:5945` on screen 2 — clone it
rather than rebuilding it.

## Square is the price source (checked 2026-11-27)

Live ordering menus, five locations with online ordering:

| Location | Square `location=` id |
|---|---|
| Newton @ Flourhouse | `LCTZGX9FFMH5Y` |
| Jamaica Plain | `L90YWXKZSV29C` |
| Lexington | `L7YN27ECN5BZ7` |
| Bow Market | `L53XBTN4HEKNC` |
| Bay Village | `LFX8SKYCCVBZT` |

Read one with `https://www.mikeandpattys.com/s/order?location=<id>`.
**HSP and Logan are not in the picker** — no online ordering, so Figma is the
only source for them.

**Online is authoritative for PRICES, not for what is on the menu.** The JMP
print menu carries BOOZY THINGS (cider, lager, mimosa) that cannot appear
online because alcohol is not orderable. BAY's Square has no hash browns,
chips or iced coffee, yet they are on its printed menu. Never drop an item
merely because Square does not list it — ask instead.

All five sell the **same sandos**, with one exception: **BAY has no McLustin**.
Variation between locations is in sides, coffee and drinks.

Vegan Classic, Vegan Breakfast Burrito and Patz Turkey Jr. are **modifiers on
the parent sando**, not separate items — they belong in the mustard tag chip.
Masters with no live counterpart (Thicc, Nutella Fluff, Maple Clucker, OG
Burger, OG Clucker, Patty Melt, Savage Burger, Chicken Wrap) are discontinued.

## Working on menus from the MCP

- **Print instances are RESCALED, not resized.** On the JMP print menu sandos
  run at **0.3624** (title 52 -> 18.8437) but drinks at **0.327**; LEX is
  **0.42**. There is no single print factor — measure the menu you are on. A
  new instance merely resized to the column width keeps screen-size type.
- **`rescale()` works without fonts loaded** — it scales `fontSize` and throws
  nothing. With the `fontSize` setter blocked, it is the way to resize type.
- **`setTextStyleIdAsync()` also works without fonts loaded**, as does
  `setRangeTextStyleIdAsync()` for part of a string. This is the fix for
  off-brand text: applying a preset sets the face *and* the size.
- **But `rescale()` after applying a style DETACHES it.** You cannot have both
  a style link and a size that differs from the style. A screen with its own
  scale (Logan) needs its own style set, and `createTextStyle()` **can't** take
  a Benton `fontName` without the font loaded — so new styles are plugin work.
- **`resetOverrides()` works without fonts** and is the quickest repair for
  text someone retyped in the wrong face: it restores the master's font and
  copy. It fixed 18 of 21 Lato nodes on BOW 11-2 Screen 2 in one call.
- **You cannot add a child to an instance.** To hang a Faves star beside an
  item, wrap the instance in a hug frame and add the star as a sibling with
  `layoutPositioning = 'ABSOLUTE'` and a negative x.
- **Size cannot be overridden on an instance sublayer.** Rescale the instance
  itself, not its inner row.
- **Accessing `findAllWithCriteria` on a TEXT node THROWS** rather than
  returning undefined, so `typeof n.findAllWithCriteria !== 'function'` does
  not guard it. Gate on `node.type`. Where text inside instances matters,
  prefer a manual recursive walk.
- A freshly added instance reports `layoutSizingHorizontal` as FIXED while its
  siblings are FILL, and its description keeps a stale width. Set FILL
  explicitly; the stale width clears on reflow (command 5).

## Measuring before changing

- **Compare painted extents, not bounding boxes.** A hamburger built from
  absolutely-positioned pseudo-elements, or a hung star, paints outside its
  own box; a rect-vs-rect overlap test cannot see it.
- **Never infer a container by walking up the tree and then deleting it.**
  On BAY Screen 1 that walk ran past the intended row to a frame-level group
  holding every sando, and removing it wiped the screen. Require the walk to
  *find* the expected parent and skip the item otherwise. A result that looks
  wrong (an instance 1958 px wide on a 1920 frame) is a stop signal.
- `tools/audit-menu.js` reports type-size drift, style linkage, painted-extent
  overflow and item rosters per frame. Point `TARGETS` at any page.

### Settled sizes, for the audit to measure against

| | Sandos | Line items (sides + drinks) |
|---|---|---|
| JMP print | 19.47 | 10.57 |
| BAY print | 18.84 | 9.25 |
| LEX front | 21.84 | 15.14 |
| JMP Draft 1 | 52 | — |
| JMP Draft 3 | 39.52 | — |

Each print menu should carry exactly two item sizes: one for sandos, one for
every line item. Headings are a third.

## The sync drops items silently when Square renames a category

`site/sync_menu.py` reads only an item's **first** category and looks that name
up in `menu-rules.json`. A name it does not recognise is not an error — the item
is just skipped. So a rename in Square makes menu lines disappear from the site
with no warning and no failed build.

This happened on 2026-12-03, after Square's own AI reorganised the categories:

| Square renamed it to | rules expected | what vanished |
|---|---|---|
| `Kids' Menu` | `Kid's Menu` | the entire Kids section (apostrophe moved) |
| `Pastries & Sweets` | `Pastries` | 5 pastries |
| `Seeded Subs`, `Wraps & Burgers` | *(new categories)* | Smash Burger |
| `Merch & Retail` | `Merch`, `Retail` | nothing — but 10 retail items nearly leaked onto the menu |

Only Smash Burger and the Kids items were fully lost; Steak Bomb, Philly
Cheesesteak and Caesar Wrap survived because Lexington still files them under
`Lunch Specials`. **An item carried by several shops masks a rename at one of
them**, so a missing line is not the first symptom you see.

Old names are kept in `from` alongside the new ones. They cost nothing and cover
a revert.

**When the menu looks wrong, compare live category names against the rules
before touching anything else:**

```
python3 site/sync_menu.py --check     # fetch and report, write nothing
```

`--check` prints the section and item counts. A drop in the **section** count is
the loud signal — a section only disappears when every one of its categories
stopped matching.

## Two site-only knobs: `hide` and `section_override`

Both exist so the site can read correctly without editing Square, because Square
also drives online ordering and the POS. Reach for these before changing a
category upstream.

- **`hide`** drops a line the shops need but customers should not browse —
  Water Cup, Side Egg, Side Bacon. The item stays ringable in Square.
- **`section_override`** has the final say on placement, applied after
  `group_as`. A grouped line inherits its *first member's* category, which is
  wrong when no member sits where the line belongs: Peach and Green Iced Tea are
  both filed under Coffee & Tea in Square, so `Bottled Iced Tea` landed among the
  espresso drinks with no member order that could fix it.

An override naming a section that does not exist **exits 1** rather than being
skipped. That is deliberate — a silently ignored rule is what let the category
rename above go unnoticed.

Note `Iced Tea` (made to order) stays in Coffee & Tea and is a different line
from `Bottled Iced Tea`. Do not merge them.

### A plain item takes its section from the first shop read

An item carried by several shops is created once (`items.setdefault`), so its
section comes from whichever location the sync reads first — `jamaica-plain`
today — and any other shop filing it differently is discarded without a warning.

Checked on 2026-12-03: no item currently has shops disagreeing, and the whole
Cold Brew / Hot Tea family is `Coffee & Tea` at all five shops, so none of them
needs a `section_override`. But recategorising one line at one shop is enough to
move it on the site, or to change nothing at all, depending on which shop. If a
line looks misplaced, check it at every shop before assuming the rules are wrong.
