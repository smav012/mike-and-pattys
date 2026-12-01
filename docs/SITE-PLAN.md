# Site plan — menu landing pages and a custom M&P site

Working notes from 2026-11-30. Nothing here is live yet. Verify links and hours
against mikeandpattys.com before building from them.

## 1. Menu landing pages (QR on A-frames / registers)

The A-frames say "View the current menu & sign up for our loyalty program", so
the QR promises two things. Decision: a **fork page** per location, not a
straight redirect to ordering.

Drafts for every location are **generated**, not hand-edited:

```
openings/_drafts/menu-template.html     the page, with {{TOKENS}}
openings/_drafts/menu-locations.json    name, address, hours, order link, icon per location
openings/_drafts/icons/                 location icons exported from the A-frames (Figma REST SVG)
openings/_drafts/build_menu_pages.py    python openings/_drafts/build_menu_pages.py  ->  openings/_drafts/menu-<slug>/index.html
```

Pages: `menu-jamaica-plain`, `menu-bay-village`, `menu-high-street`,
`menu-bow-market`, `menu-lexington`, `menu-newton`. Change the design in the
template, data in the JSON, then re-run the script.

`openings/_drafts/` is not published — the Pages workflow leaves out anything
starting with `_` — but the repo is public, so the source is readable. Preview locally with a static server rooted at `openings/`, e.g.
`python -m http.server 8766 --directory openings`, then open
`/_drafts/menu-jamaica-plain/`.

What's on it, top to bottom:

- **Lockup** — the A-frame header rebuilt in CSS: `M&P Flag_Mint.svg` rotated
  −6.9° with the location icon tucked under its tail. Positions are the
  A-frame group's (1587 × 706) as percentages:
  flag centre 49.97% / 48.95%, width 96.6%; icon left 77.25%, top 44.2%,
  width 22.56%. Icon is inline SVG with `fill="currentColor"` (mint on green).
  Icons come from each `*_AFRAME_NOV 2026` frame; the build strips the
  A-frame background and inverts colours (green ink → mint, mint knockouts →
  green). Pennant width 9.3rem (flag ≈ 9rem, its original size).
  Lexington has no icon yet (pennant only). Newton uses the Flourhouse lockup
  from the FHB A-frame instead of the pennant.
  Bow Market uses `lockup_partner` instead of an icon (its A-frame icon is
  illegible small and the shop is shared with Hotbox): pennant, a thin mint
  rule, then the Hotbox wordmark (`icons/hotbox.svg`, white fills become
  `currentColor`).
- **Location name** — big ExtraComp h1. It's the "is this my shop?" check.
- **Status + hours + address** — status on its own line from Boston time
  using the per-day hours in the JSON ("Open now", "Opens at 7 AM",
  "Closed · opens tomorrow 7 AM"); without JS it shows the JSON's
  `hours_lead`. Address links to Google Maps.
- **Menu & Order** (primary, mint) → the location's own ordering link.
- **★ Join Rewards** (mustard outline, full size) →
  `profile.squareup.com/merchantportal/MLFN6KEBSCFV2/loyalty` (carries the
  merchant ID — see CLAUDE.md content rules).
- **★ Our faves** — Fancy 12, Bfast Grilled Crack 12.5, Mission Bfast Burrito
  14, Classic 6.5, with descriptions copied word-for-word from the Figma
  masters (keep them in sync with `docs/MENUS.md`).
- Other locations link + the usual footer.

No GA tag in the draft on purpose. When it ships it gets the same loader and
`opening_link_click`-style tracking as the opening pages (`link_name`
menu / loyalty / directions), and the printed QR carries `utm_medium=qr`.

To make it a template: tokenise location name, icon SVG, hours (+ open/close
minutes for the script), address, maps query and order link, same as
`openings/_template/`. Then one folder per location (`/menu/<slug>/` or similar — pick
the path once; it gets printed).

### Per-location data (from mikeandpattys.com/hours-and-locations, 2026-11-30)

| Location | Address | Hours | Order link |
|---|---|---|---|
| Bay Village | 12 Church Street, Boston, MA 02116 | Every day 7:30 AM – 2 PM | `mikeandpattys.com/s/order?location=11ed65df691e3447b88dac1f6bbbcc9c` |
| Jamaica Plain | 388 Centre Street, Jamaica Plain, MA 02130 | Every day 8 AM – 2 PM | `mikeandpattys.com/s/order?location=11ebb3595c05a0b4bfbeac1f6bbbcc9c` |
| Somerville (Bow Market) | 5 Bow Market Way, Somerville, MA 02143 | Sun–Thu 8 AM – 9 PM, Fri–Sat 8 AM – 11 PM | `mikeandpattys.com/s/order?location=L53XBTN4HEKNC` |
| High Street Place | 100 High Street, Boston, MA 02110 | Mon–Fri 7 AM – 2 PM, Sat 9 AM – 3 PM, Sun closed | `order.toasttab.com/online/mike-and-pattys-100-high-street-usbpp` (Toast) |
| Newton (Flourhouse) | 140R Adams Street, Newton, MA 02458 | Every day 8 AM – 1:30 PM | `mikeandpattys.com/s/order?location=LCTZGX9FFMH5Y` |
| Lexington | 317 Woburn Street, Lexington, MA 02420 | Every day 7 AM – 2 PM | `mikeandpattys.com/s/order?location=11f045539cb4c7048f6a7cc255b410e8` |

Open questions (also as TODO comments in the generated pages):

- ~~BOW's separate order site showed Newton's pickup address~~ — fixed
  2026-12-01: BOW and Newton now link to the main M&P Square site by location
  id (ids in `docs/MENUS.md`), which shows the right pickup address for each.
  The separate `mike-pattys-bow-market.square.site` still has the wrong
  address if anything else links to it.
- No Hotbox ordering link exists yet for the BOW page's third button.
- Does Square Rewards apply to HSP (Toast)? BOW and Newton now order through
  the main M&P Square site, so they should share its Rewards. The Rewards button links to the main M&P
  loyalty page on every location for now.
- Logan Airport (Terminal C, 5:30 AM – last flight) has no page — no ordering
  link or A-frame.

Ordering: five locations use mikeandpattys.com Square ordering with a location
id; only HSP is elsewhere (Toast). BOW needs a three-way fork
(M&P menu / Hotbox menu / Rewards).

## 2. A custom M&P website, with Square only for checkout

Feasible and common: a hand-built brand site (plain HTML/CSS like the opening
pages) for home, locations, menus, about, catering and jobs; every "Order",
"Rewards" and "Gift cards" button links out to Square (or Toast for HSP).
No Square limits on design — no iframes, no `.svg` upload ban, no 2,000-char
header field.

Menus start as static pages built from the same items as the Figma masters.
Live menus from Square's Catalog API would need a small server holding an
API key — possible later, not needed to start.

### Things to plan before switching anything

1. **The domain.** Today the apex `mikeandpattys.com` A record points at
   Square Online (`199.34.228.171`) and ordering lives at
   `mikeandpattys.com/s/order?location=…`. If the new site takes the apex,
   Square ordering needs its own host (e.g. `order.mikeandpattys.com`) —
   confirm in the Square dashboard how it handles a subdomain first. Every
   existing order link (QR codes, Google Business listings, Instagram bio)
   then needs a redirect. **MX records are not touched** — they're company
   email.
2. **Search.** Keep existing paths (`/jamaica-plain`, `/hours-and-locations`,
   `/bay-village`, `/somerville`, `/high-street`, `/newton`, `/lex`, …) or
   301 them.
3. **Analytics.** The site carries `G-8YPWVHZ04H` itself, like the opening
   pages. Square checkout keeps its own tag; Bow Market's is still empty.
4. **Upkeep.** Hours and menus move out of Square's editor into site files.
   The Figma masters are the source for menu copy.

### Suggested route

Build it at a test address first (a separate subdomain or a Pages preview),
with every button pointing at today's Square links. Once approved, the domain
switch is one planned change with redirects ready.

## Hosting reminder

The monorepo must stay **public** for GitHub Pages on the free plan. Making it
private switches Pages off and every printed QR link 404s — happened
2026-11-30 on the old repo. Pages now deploys from GitHub Actions
(`.github/workflows/pages.yml`, Settings → Pages → Source: GitHub Actions),
custom domain `openings.mikeandpattys.com`, Enforce HTTPS.
