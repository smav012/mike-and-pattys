# Site plan — menu landing pages and a custom M&P site

Working notes from 2026-11-30. Nothing here is live yet. Verify links and hours
against mikeandpattys.com before building from them.

## 1. Menu landing pages (QR on A-frames / registers)

The A-frames say "View the current menu & sign up for our loyalty program", so
the QR promises two things. Decision: a **fork page** per location, not a
straight redirect to ordering.

Pages for every location are **generated**, not hand-edited:

```
locations/_menu/menu-template.html     the page, with {{TOKENS}}
locations/_menu/menu-locations.json    name, address, hours, order link, icon per location
locations/_menu/icons/                 location icons exported from the A-frames (Figma REST SVG)
locations/_menu/build_menu_pages.py    python locations/_menu/build_menu_pages.py  ->  locations/<slug>/index.html
```

**Published path (decided 2026-12-01): `locations.mikeandpattys.com/<slug>/`**,
beside the opening pages. Slugs: `jamaica-plain`, `bay-village`,
`high-street`, `bow-market`, `lexington`, `newton`. Once a slug is on a
printed QR it never changes. Change the design in the template, data in the
JSON, then re-run the script and commit the generated pages.

Preview locally with a static server rooted at `locations/`, e.g.
`python -m http.server 8766 --directory locations`, then open `/jamaica-plain/`.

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

**GA:** same loader and property (`G-8YPWVHZ04H`) as the opening pages. Clicks
fire `menu_link_click` with `link_name` (menu / loyalty / directions /
locations), `destination_url` and `opening_location` = slug. Those params are
the custom dimensions already registered for the opening pages, so reports
work with no GA setup.

### QR URLs (print these exactly)

UTMs go on the printed URL itself — there is no redirect to add them later.
`utm_medium=qr` already has its channel rule in GA (see `locations/docs/GA-SETUP.md`).

| Location | A-frame QR |
|---|---|
| Jamaica Plain | `https://locations.mikeandpattys.com/jamaica-plain/?utm_source=aframe&utm_medium=qr&utm_campaign=menu_jamaica_plain` |
| Bay Village | `https://locations.mikeandpattys.com/bay-village/?utm_source=aframe&utm_medium=qr&utm_campaign=menu_bay_village` |
| High Street Place | `https://locations.mikeandpattys.com/high-street/?utm_source=aframe&utm_medium=qr&utm_campaign=menu_high_street` |
| Bow Market | `https://locations.mikeandpattys.com/bow-market/?utm_source=aframe&utm_medium=qr&utm_campaign=menu_bow_market` |
| Lexington | `https://locations.mikeandpattys.com/lexington/?utm_source=aframe&utm_medium=qr&utm_campaign=menu_lexington` |
| Newton | `https://locations.mikeandpattys.com/newton/?utm_source=aframe&utm_medium=qr&utm_campaign=menu_newton` |

For a QR on another surface (register, table tent) change `utm_source`
(`register`, `table`) and keep the rest, so the campaign stays per location.
Don't print any of these until `docs/DOMAIN-SWITCH.md` is done and the URL
loads on a phone.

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
custom domain `locations.mikeandpattys.com` (after the switch in
`docs/DOMAIN-SWITCH.md`; `openings.mikeandpattys.com` until then), Enforce HTTPS.
