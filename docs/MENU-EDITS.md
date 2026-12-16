# Menu edits — review pass, 2026-12-04

Seena's notes on the print menus, triaged. Sorted by **who can answer**, not by
menu, because most notes repeat across locations and all of them land on the
same place: the masters in the Figma file "Menus" (`docs/MENUS.md`). Change a
master once and every menu follows.

Status: **pending Justin's agreement.** Nothing below has been changed yet.

---

## 0. The thing the notes assume, which isn't true yet

The notes ask for consistency across "screens, online ordering, 3rd party
menus, A frames". Those do **not** share a source today:

| Surface | Source of truth |
|---|---|
| Print menus, screens, A-frames | Figma masters |
| mikeandpattys.com menu page | **Square** — `site/data/menu.json` is regenerated from the live Square menu weekly (Mondays) |
| Online ordering | **Square** |
| Toast (High Street Place) | **Toast** — its own list, `site/data/toast-hsp.txt` |
| Third-party apps | Each platform's own dashboard |

So every copy decision below has to be applied in **at least two places**:
Figma *and* Square. Changing a Figma master does not change what a customer
reads when ordering online, and changing Square does not change the printed
menu. HSP is a third, because it is on Toast rather than Square.

Worth deciding now whether that is acceptable, or whether Square should become
the single source that Figma reads from. The second is real work; the first is
a standing cost paid every time copy changes.

---

## 1. Needs Justin — blocking, cannot be done without an answer

1. **"Add bacon" vs "Add even more bacon".** One wording, every item, every
   menu, every location. Seena's note flags Grilled Crack as the odd one out.
   Worth asking whether the variant is deliberate — "even more bacon" reads as
   a joke that only works on an item already full of bacon. If it is
   deliberate, it is a rule ("even more" only where bacon is already in the
   build), not an inconsistency, and should be written down as one.
2. **Rib eye spelling — effectively already settled.** Checked 2026-12-04:
   Square, the HB print menu and the Hot Box A-frame all say **"rib eye"**
   (two words). The only outlier was BOW 2-CL screen 1, which said "ribeye";
   the redesigned screen now matches the other three. So this needs a yes
   rather than a decision — unless Justin prefers "ribeye", which would be a
   change in four places rather than one.
3. **Vermont butter on the cinnamon roll / cookie.** Seena has not seen VT
   butter in the commissary. **Square's own description does not mention it** —
   Milk Bread Cinnamon Roll reads "Cinnamon brown sugar and cream cheese
   frosting". So the Figma copy is claiming an ingredient the live menu does
   not. Kitchen question: is it used? If not, drop it from Figma.
4. ~~**Hot Box wrap: offer "make it a sub +2"?**~~ **Answered — it already
   exists.** The Caesar Wrap carries "swap tortilla for sesame bread +2" in
   Figma. What is still open is whether the same modifier exists in **Square**;
   the sync does not carry modifiers, so the repo cannot tell. See §5.
5. **Pastries on both the front and back of the FHB and HSP menus.** Decide
   which side owns them, then delete the other.
6. **"No more seasonal cookies/muffins" on the FHB back menu** — confirm these
   are discontinued rather than just out of season, then remove.

## 2. Already answered — evidence in hand, no meeting needed

1. **Does Bay sell bottled water? Yes.** Square lists Bottled Water at all five
   ordering locations, Bay Village included. It is missing from the Bay print
   menu, so this is an omission to fix, not a question. **Check the Bay price
   before setting it** — the note assumes 2.50 from the Lex menu, and the
   synced data does not carry prices.
2. **Rib eye** — see above, Square has already picked a spelling.
3. **Cinnamon roll description** — Square's version is written and has no
   Vermont butter in it.
4. **Caesar wrap price has trailing zeros.** Not a decision: `docs/MENUS.md`
   already sets the house rule — prices use the short form, `2.5` and `11.5`,
   never `2.50`. The Caesar wrap simply breaks an existing rule. Fix it.

## 3. Checked in Figma 2026-12-04 — two of these are already done

I audited the masters and every location print menu through the API rather
than by eye. Two notes need no work at all, and the third has a precise cause.

1. **Drink descriptions are DONE. Close this note.** The masters already carry
   them, and every print menu already shows them — `descLayers: 1, hidden: 0`
   on JMP, BAY, HSP, FHB and BOW:
   - Soda Can — "Coca Cola, Diet Coke, Sprite"
   - San Pellegrino — "Lemon, Orange, Blood Orange"
   - Milk — "Chocolate, Strawberry, Coffee"
   - Juice — "Orange, Strawberry Apple, Grape Apple Juice"
   (My earlier note here said Square has no description for these and the copy
   would have to be written fresh. That was wrong about Figma — the Figma
   masters have it. It is still true that **Square itself** has no description
   on these items, so the website and online ordering show bare names. That is
   the remaining half of this note, and it is Square work, not Figma work.)
2. **Pastry descriptions: the master has them; five menus are not showing
   them.**

   *Scope is not inferred.* The review notes ask for this menu by menu — Bay
   ("Cookie/muffin pastries lack descriptions, but they are listed on the Lex
   menu"), then Bow, JMP, HSP, FHB front and FHB back each repeat it. Six
   mentions, exactly the five menus the audit found broken, with **Lex named as
   the reference**. So the job is "make them match Lex", not "write new copy".
   A-frames are out of scope (sandos only, see §4).

   **The FHB BACK is a different item.** Its pastry is the English Muffins
   (4-Pack), not the cookie and muffin on the front, and Square already has
   copy for it: *"4 pack of homemade English muffins. Ingredients: flour, water
   olive oil, sugar, salt and cornmeal"*. That line is a wording decision, not
   an override reset.

   **Settled 2026-12-05: the descriptions stay in.** Seena asked whether the
   print menus need them; the six review mentions above say they were asked
   for, menu by menu, so they stay. `showDescIn()` in the plugin now shows them
   on every M&P print menu instead of LEX alone, so command 6 no longer strips
   them. Screen menus and A-frames are unaffected -- A-frames list sandos only.

   **Order of operations.** Both masters claim Vermont butter, so a reset
   pushes that claim onto five more printed menus — and it is already live in
   Square's Blueberry Muffin description. Ask the kitchen, fix the master if it
   is wrong, *then* reset. Not the other way round. `SIDE / Chocolate Chunk Cookie` (`3854:663`) and
   `SIDE / Blueberry Muffin` (`3854:664`) both carry a description, and there
   is only ONE master of each — no duplicates. LEX's instances have 2 children
   and show the description. **JMP, BAY, BOW, HSP and FHB have 1 child and do
   not**, despite pointing at the same master id. So it is instance state, not
   missing copy, and not a detached instance.
   - **Likely one-click fix:** select the cookie on the BAY menu and *Reset all
     overrides*. If the description appears, the same applies to all five.
   - **Check prices first.** Reset also restores the master's price, so if any
     location prices its cookie or muffin differently, that override is lost.
     Worth a look before doing it in bulk.
3. **Asterisk on "(add egg)"** and **"even more bacon" → "add bacon"** — both
   are now **plugin command 17** (`modifierCopy`), ready to run. Not done
   through the Figma MCP, and it cannot be: Benton will not load there (every
   one of the seven edits failed with *"BentonSans Comp Bold Regular could not
   be loaded"*, exactly as `MENUS.md` warns), and a failed `use_figma` run
   rolls the whole transaction back, so there is nothing partial to clean up.

   Six text layers carry the two strings, all of them masters except one:

   | node | now | after |
   |---|---|---|
   | `853:958` | `add even more bacon 3` | `add bacon 3` |
   | `931:7455` | `add EVEN MORE bacon 3` | `add bacon 3` |
   | `1129:169` | `add EVEN MORE bacon 3 • add avocado 2.5 • add egg 2 • add turkey` | `add bacon 3 • add avocado 2.5 • add egg* 2 • add turkey` |
   | `3795:5014` | `add EVEN MORE bacon 3` — **loose text**, FHB / MP@FH Vertical Menu 9 | `add bacon 3` |
   | `961:3892` | `add bacon 3 • add egg 2 • add cheddar 1` | `add bacon 3 • add egg* 2 • add cheddar 1` |
   | `1518:3502` | `add bacon 3 • add egg 2 • add cheddar 1` | `add bacon 3 • add egg* 2 • add cheddar 1` |

   Fixing those ~5 masters propagates to roughly 18 instances. `3795:5014` is
   loose text and gets fixed on its own.

   Two things the command does deliberately:

   - It edits by **character range** (`deleteCharacters` / `insertCharacters`),
     never by reassigning `.characters`. Reassigning collapses a mixed-style
     line to the style of its first character, and these lines carry per-range
     colour on the bullets and prices.
   - The egg rule fires only on `add egg` followed by a price, a bullet or the
     end of the line — not on prose like "add egg to any sandwich", which would
     otherwise read "add egg* to any sandwich". The asterisk has to sit against
     the price.

   **The asterisk needs something to point at.** Adding `*` without a footnote
   on the same menu is worse than leaving it off — it reads as a typo. Check
   each surface that now carries one for an existing note; where there isn't
   one, it needs writing (the usual form is the consumer advisory about eggs
   cooked to order). That part is not in the command, because the wording is a
   decision, not a find-and-replace.

### Vermont butter: it is in the masters, on both items

Seena's note asked about this. The master descriptions read:

- Chocolate Chunk Cookie — "Local milled flour, **Vermont butter**, Vital Farms eggs…"
- Blueberry Muffin — "Local milled flour, **Vermont butter**, Maine blueberries"

So the claim is live wherever descriptions render (LEX today, and everywhere
else once item 2 is fixed — which would spread an unverified ingredient claim
to five more menus). **Confirm with the kitchen before fixing item 2**, not
after. If it is not used, it is one edit per master and every menu follows.

### Bottled water at Bay

`DRINK / Bottled Water` already exists as a master at **2.5**, so adding it to
the Bay menu is placing an instance, not authoring an item. Still worth
confirming Bay charges 2.5 — the weekly Square sync does not carry prices, so
the repo cannot answer it.

## 3b. Hot Box A-frame QR — DONE 2026-12-04

Placed bottom-right of `4184:3722`: ink modules on the pink ground (9.93:1,
no white plate needed), the **O** from the HOTBOX mark knocked out of the
centre — the same reasoning as `hotbox/static/icon.svg`, the mark being four
scattered letters that mush at small sizes. Built by `tools/qr/make_qr.py`
(new one-off mode: `--url` / `--out-file` / `--colour` / `--center-file`), so
it went through the proven builder and its decode check — it **scans OK**
with the knockout treated as fully blank. Artwork at
`brand/qr/aframe/hotbox-bow.svg`.

Printed URL:
`https://www.eathotbox.com/?utm_source=aframe&utm_medium=qr&utm_campaign=menu_hotbox_bow`

The notes below were the decisions taken before drawing it, kept because the
last one is still open:

The Hot Box A-frame (`4184:3722`) has no QR. M&P's A-frames carry one in the
yellow banner; LEX is the other one still missing it, so this is a pair.

Decisions needed before it can be drawn:

- **Where does it point?** Hot Box now has its own site, so
  `www.eathotbox.com` is the obvious target, and it is a domain M&A controls —
  which satisfies the rule in `docs/MENUS.md`: never point a printed QR at a
  URL you cannot repoint. A deep link to the menu section is better than the
  homepage if one exists.
- **UTMs go on the printed URL itself.** There is no redirect in front of it to
  attach them to later, and an untagged scan lands as `(direct)` and cannot be
  attributed. Use `utm_medium=qr` to match M&P's convention.
- **The tracking does not work out of the box on the Hot Box property.**
  `utm_medium=qr` has no rule in GA4's default channel grouping and shows as
  "Unassigned". M&P solved this with a custom channel group ("Print / QR",
  Medium exactly matches `qr`) on `G-8YPWVHZ04H`. **That group lives on the M&P
  property and does not carry over.** So either the A-frame's QR points at a
  URL whose traffic lands on `G-8YPWVHZ04H`, or the same custom channel group
  has to be created on whichever Hot Box property receives it. Decide this
  alongside the open "which property does Hot Box report to" item in
  `docs/OPEN-ITEMS.md` — the two answers have to agree, and custom channel
  groups do apply retroactively, so this can be fixed after printing if need be.
- **Never reprint to change a destination.** Keep the printed URL on a host
  that can be repointed, the way the opening pages are.

## 3c. Two notes answered by reading the file, 2026-12-04

### "Pastries on both sides" — it isn't duplication

The note reads as if the same pastries are printed twice. They are not:

- **FHB print menu, FRONT** — Chocolate Chunk Cookie, Blueberry Muffin.
- **FHB print menu, BACK** — English Muffins (4-Pack).

Different items. A single-serve pastry at the counter and a 4-pack to take
home are different purchases, and putting the 4-pack on the back with the other
take-home items is right. Nothing to fix unless the intent was that the 4-pack
should be on the front too.

The note also mentions HSP. **HSP has only one print menu frame**, so there are
no "both sides" there and that half of the note does not apply.

### Hot Box already has the wrap option

Confirmed in the file: the Caesar Wrap carries **"swap tortilla for sesame
bread +2"**. No edit needed. Worth checking it is also an option in Square —
the sync does not carry modifiers.

## 3d. Frame ids rot — the plugin had quietly stopped touching most of the file

Found 2026-12-05 while wiring up the pastry descriptions. Figma mints a **new
id whenever a frame is rebuilt**, and ten of the twelve ids hard-coded in
`tools/figma-plugin/code.js` had already gone dead: every A-frame, plus JMP,
BAY and both FHB print menus. Only the two LEX frames still resolved.

A dead id is **silent**. The loops just skipped those menus, so commands 3 and
5 had stopped doing anything to most of the file — including the FHB front
reflow that was sitting in the queue waiting on command 5. It would not have
worked.

Both lists now resolve by **name** (`printFrames()`, `looseTextFrames()`),
which survives a rebuild: 8 M&P print menus and 7 A-frames, verified against
the live file. Hot Box has its own `HB PRINT MENU` and `HOTBOX - AFRAME` on
shared pages and is excluded — those are not M&P surfaces.

Also fixed here: the Chocolate Chunk Cookie master said **"Vital Farm eggs"**.
Every other use in the file says "Vital Farms". It is now consistent — worth
catching, because that copy was about to go onto five more printed menus.

## 4. Scope note

"All menus" in these notes means: JMP, BAY, HSP, BOW, LEX, FHB print menus,
the register screens, the A-frames, and the Hot Box print menu. Per
`docs/MENUS.md` the A-frames list sandos only, so the drinks and pastry notes
do not touch them.

---

# 5. Figma vs Square — measured 2026-12-05

Both menus fetched **live** from Square's own storefront JSON (the same
endpoint `site/sync_menu.py` reads — no login, no API key), then diffed against
the text actually on the Figma frames. Prices are Square's `regular_low`.

Two endpoints, because Hot Box is a **separate Square site** that happens to
share the Bow Market location id:

| | site id | location |
|---|---|---|
| M&P | `260465419236602008` | `L53XBTN4HEKNC` (bow-market) |
| Hot Box | `322825820143721025` | `L53XBTN4HEKNC` |

**First finding, before any item:** `hotbox/data/menu.json` in this repo (dated
2026-12-04 00:56) has **every `desc` empty**. Live Square has descriptions on
every pizza, both subs, both sandwiches and three of the deals. That file is
stale — re-run the Hot Box sync before anything reads it. M&P's
`site/data/menu.json` is current.

## 5a. Prices — every single one matches

Checked all 24 priced items that appear on both sides. **No price mismatch**,
M&P or Hot Box. The one exception is a sub-line, not an item:

| Where | Figma | Square |
|---|---|---|
| Classic, vegan sub-line (BOW print menu) | `Vegan version: 10 total` | Vegan Classic **10.5** |

The burrito's vegan sub-line (`Vegan version: 15 total`) is correct.

## 5b. M&P — BOW print menu vs Square

**On the printed menu, not sold at Bow in Square**

| Item | Note |
|---|---|
| **Hot Tea 3** | Square carries Hot Tea at JP, Bay, LEX and Newton — **not Bow**. Either Square is missing it or the menu shouldn't list it. |
| **San Pellegrino "Blood Orange"** | Square has Lemon, Aranciata and Orange. There is no Blood Orange anywhere. |

**Sold at Bow in Square, missing from the printed menu**

| Item | Price |
|---|---|
| Bottled Water | 2.5 |
| Mexican Coke | 3.5 |
| Root Beer | 3.5 (Katalyst) |
| Sparkling Water | 3 (Saratoga) |
| Grilled Cheese | 9 |
| Kids Grilled Cheese | 6 |
| Kids Happy Meal | 13 |
| English Muffin | 2 |

Bottled Water is the same omission the review notes flagged at **Bay** — it is
missing at **Bow** too, and Square prices it 2.5 at both. That answers the
"check the Bay price first" caveat.

**Name drift**

| Figma | Square |
|---|---|
| Maple Cold Brew | Maple Cream Cold Brew |
| Bfast Grilled Crack | Breakfast Grilled Crack |
| Mission Bfast Burrito | Mission Breakfast Burrito |

The abbreviations are deliberate on a narrow print column — worth writing down
as a rule rather than "fixing".

## 5c. Hot Box — screens, A-frame and print menu vs Square

**On the menus, not on the Hot Box Square site**

| Item | Where in Figma | Note |
|---|---|---|
| **Hot Coffee 4, Iced Coffee 3.5, Hot Tea 3** | 2-CL screen 1 | Hot Box's Square site carries only Cold Brew and Maple Cream Cold Brew. These three are on the **M&P** site. |
| **Specialty Coffees** (Boston Cream Pie 7, Salted Caramel 7, Basic Spice 7.25) | 2-CL screen 1 | Same — M&P items on a Hot Box screen. |
| **Hash Brown 3, Loaded Hash Brown 6** | 2-CL screen 1 | Same. |
| **Blueberry Muffin 4** | 2-CL screen 1 | Same — Hot Box's Square has only the cookie under Sweets. |
| **BUFFALO dipping sauce 0.75** | A-frame, 2-CL screen 5 | Square has Honey Mustard, Ranch and Blue Cheese. **There is no Buffalo dipping sauce.** |
| **SEASONAL 14** | HB print menu | No Square item by that name. |

Bow sells both brands from one counter, so a customer standing at the screen
can get all of these. But a customer **ordering online from eathotbox.com
cannot**, and that is what the screen implies. Either widen the Hot Box
Square site or mark those lines as in-store only.

**On the Hot Box Square site, on no menu at all**

| Item | Price | Note |
|---|---|---|
| **Tomato Pie** | 10 | "our classic tomato pie, just tomato sauce and garlic (vegan)" — the only vegan pizza, and it is on no printed or screen menu. |
| BOGO Cheese | 12 | 2 cheese pizzas for the price of 1 |
| Roni Pizza Deal | 21 | second Roni half price |
| Soda & Sauce | 4 | |
| Singles Combo | — | pizza + can + side of sauce |
| Mexican Coke / Root Beer / Sparkling Water | 3.5 / 3.5 / 3 | in Hot Box's own Drinks category |

The four deals are sold online and invisible in store. Tomato Pie is the
bigger miss — a vegan option nobody standing at the counter can see.

**Name drift**

| Figma | Square |
|---|---|
| RONI 2.0 | Roni Pizza |
| Fries | French Fries |
| CLASSIC / SPICY PICKLE / BBQ CHICKEN … | Classic **Pizza** / Spicy Pickle **Pizza** / BBQ Chicken **Pizza** |

Square repeats "Pizza" on every item inside a category already called South
Shore Bar Pizza. Dropping it there would match Figma and read better online.

**Square typo to fix**

- `San pellegrino sparkling water` — lower-case p, no capitals, and it is the
  only San Pellegrino written as a sentence. Should be **San Pellegrino
  Sparkling Water**.

**Descriptions — Square is ahead of Figma here**

Every Hot Box pizza, sub, sandwich and three deals have a live Square
description, and they match the Figma copy almost word for word. Two nits,
both inside Figma rather than against Square:

- screen 4 says "oven roasted chicken"; the A-frame, screen 5 and Square all
  say "oven-roasted".
- Square's Buffalo Chicken has an Oxford comma before "and scallions"; Figma
  does not. Pick one.

## 5d. Descriptions in Square — corrected 2026-12-05

**An earlier version of this section was wrong** and is replaced here. It
listed the sodas, San Pellegrino, the juices and Milk as "missing
descriptions". They are not. Those lines in Figma are **flavour lists**, and
they exist only because the print menu collapses several Square items into one
line:

| Figma prints | Square sells |
|---|---|
| Soda Can 3 — *Coca Cola, Diet Coke, Sprite* | Coke Can, Diet Coke Can, Sprite Can |
| San Pellegrino 3.5 — *Lemon, Orange, Blood Orange* | Lemon, Aranciata, Orange |
| Milk 5 — *Chocolate, Strawberry, Coffee* | Chocolate / Strawberry / Coffee Milk |
| Juice 4.5 — *Orange, Strawberry Apple, Grape Apple* | three separate juices |

In Square the flavour **is** the item name. Nothing to add. Do not "fix" these.

What is actually wrong is **inconsistency between siblings**:

| Item | Square today | The inconsistency |
|---|---|---|
| Chocolate Chunk Cookie | *(empty)* | Blueberry Muffin has full copy. Figma has the cookie's — paste it. |
| Salted Caramel, Boston Cream Pie | *(empty)* | Basic Spice has a full paragraph. No Figma copy for these two; needs writing. |
| Orange Juice | "12 oz orange juice" | A size, not a description. `clean_desc()` in `sync_menu.py` strips pure-size strings, so it renders blank regardless. |
| Strawberry Apple Juice | *(empty)* | Grape Apple Juice names the brand ("Red Jacket"). |
| Bottled Water | *(empty)* | Sparkling Water says Saratoga, Root Beer says Katalyst, the milks say Our Family Farms. Water is the only drink with no brand. |

Dipping sauces are deliberately left alone — a ranch dipping sauce describes
itself.

**Typo in the Figma master**, found while checking this: `SIDE / Chocolate
Chunk Cookie` reads "Vital **Farm** eggs" (no s). Everywhere else in both
menus it is "Vital Farms". Fix the master before copying the line into Square,
or the typo travels.

**Correction to §1.3 / the Vermont butter question:** Square's **Blueberry
Muffin** description *does* say "local milled flour, vermont butter, maine
blueberries". So the claim is already live to customers, not just sitting in
Figma. The Milk Bread Cinnamon Roll still does not mention it. The kitchen
question stands, but it is now a question about the **live menu**, not only
about print.
