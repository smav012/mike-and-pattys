# Menus — Figma menu system notes

Working memory for the M&P menu standardization in the Figma file **"Menus"**
(print menus, register screens, A-frames). Written 2026-11-24, updated 2026-11-30. Prefer this over
re-deriving; verify node ids still exist before relying on them.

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
