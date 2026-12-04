# CLAUDE.md — hotbox/

Hot Box: the designed site at **www.eathotbox.com** (this folder, Netlify) and
the Square ordering site at **order.eathotbox.com**, which `static/square/
header-bar.js` dresses to match. Two hosts, one apparent site.

Everything below was measured against the live Square site on the date noted.
Prefer it over re-deriving — most of it cost a wrong conclusion first.

## Brand

Red `#ee202e`, Ink `#231f20`, Paper `#fdedeb`, Pink `#fac3c1`. Display and body
are both **Lato** — deliberately not M&P's Benton, so the brands read as
siblings rather than interchangeable. The two sites share the layout system
(grid, spacing, square corners), not the display face.

**Contrast, measured.** Against Red: white **4.30:1** (AA for LARGE text only,
≥18.66px bold), ink **3.79:1** (never type; fine as a button FIELD, UI needs
3:1), pink **2.79:1** (never, at any size). White on ink is **14.6:1**.

That one number drives most decisions here. Anything small on red is wrong, so
the nav links are 19px/900, the "Order now" button is an ink field with white
type, and both pickup strips are **ink, not a tint of red** — their type is
14px.

## The pickup strip

Both hosts carry the same slim utility bar **above** the nav row, matching
M&P's `.pickup` / `.strip`:

- `templates/base.html` → `.pickup`, static (one shop, nothing to choose).
- `static/square/header-bar.js` → `.strip`, which reads Square's own
  fulfilment row and restates it.

Build the strip **before** the bar row in markup. M&P does, and it is what
makes the two sites line up.

## Square's DOM — what actually holds

Square Online is a Vue app with hashed class names. CLAUDE.md in `locations/`
already says it: *an element's presence proves nothing; only computed state
does.* These are the Hot Box specifics.

- **Never `display:none` an element you intend to click.** The switcher works
  by clicking Square's own `.site-wide-fulfillment__edit`, and Square's modal
  **does not survive being opened from a `display:none` trigger** — it mounts
  and tears itself down ~2s later. Measured 2026-12-04: dialog count went
  `0 → 2 → 0` with no further input. Square's fulfilment block is hidden with
  the **visually-hidden clip pattern** instead, which keeps it rendered,
  clickable and readable (`syncStrip` reads its text).
- **The confirm button has TWO labels.** "Confirm location" when the selection
  differs from the current shop; **"View menu"** when it already matches —
  which is every real first visit here, there being one shop. Matching only
  the first silently did nothing.
- **The selected Pickup/Delivery segment is marked by a hashed class only.**
  No `aria-selected`, no stable class, so it cannot be targeted. `syncSegments`
  reads **which panel is mounted** instead: `.location-selector__wrapper`
  exists on pickup and not on delivery. Behaviour, not a name.
- **Opening the delivery chooser is two steps**, not one:
  `.site-wide-fulfillment__edit` → schedule panel → `.fulfillment-location-button`
  → the Pickup/Delivery modal. Square mounts the second a frame or two later,
  so it needs polling, not a single query.
- **`.fulfillment-location-button` keeps Square's own muted grey** on whatever
  field you give it. Give it a fill and you get grey on that fill. Style it the
  way M&P does: transparent, brand hairline, text *and* icon paths forced.

## DELIVERY IS REAL — do not hide the popup

Square's first-visit "Select location" popup is **auto-confirmed** (one shop,
so it is a dead end) but **never suppressed**. Its Delivery tab is the only
route to delivery on this site — checked live, it opens a real address form
with working inputs. Hiding the popup outright removes an ordering channel
silently. The strip's **"Pickup / Delivery"** switcher reopens it on demand.

`askedEver` is a latch and is **never cleared**. An earlier version reset it on
"no modal open", which went false during the two-step journey above, so
`autoConfirm` dismissed the very popup the customer had just asked for. Square
forces its popup once, at load; anything after a switcher click is deliberate.

## Loading

The footer is held until `body > .loading-view` is gone **and**
`body > .app-container` exists (`hb-ready`), so it cannot appear alone above an
empty page. A 10s failsafe releases it regardless — a route that never mounts
`.app-container` should get a footer rather than none.

## Other

- `static/square/header-bar.js` is **pure ASCII on purpose** — it is injected
  into a third-party page. Keep it that way; check with `.isascii()`.
- Square's custom header field accepts only `<script>`, `<noscript>`, `<meta>`
  as root tags (2,000 char cap), so all CSS is injected by that one script.
  The whole install is one line:
  `<script src="https://www.eathotbox.com/square/header-bar.js" defer></script>`
- **A double hyphen is illegal inside an XML comment.** A `--` in a comment in
  `static/icon.svg` made Chrome refuse the file outright, as a broken image.
- The tab icon and the home-screen icon are **different artwork on purpose**:
  the HOTBOX mark is four scattered letters and is an unreadable mush at 16 and
  32px. `icon.svg` / `favicon.ico` use the O lifted from it. Don't "unify" them
  without rendering both at 16px first.
- `static/og/share.png` is rebuilt from `tools/og-share.html` — the command is
  in that file's header. `--virtual-time-budget` is not optional: Lato comes
  from Google Fonts and without it the screenshot lands before the face does.
- Analytics is **GTM** (`GTM-NLG2FVX8`), not a gtag loader. Do not add a second
  loader. `docs/HOTBOX-GA.md`.
