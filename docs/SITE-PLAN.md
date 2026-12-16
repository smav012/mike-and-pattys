# Site plan — menu landing pages and the new M&P site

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
  Lexington has no icon yet (pennant only). Newton uses the M&P Flourhouse Bakery
  logo (`icons/mp-flourhouse.svg`, pennant + FLOURHOUSE BAKERY) and no visible
  name (`hide_name`) since the logo names it. Its QR uses the Flourhouse F. Flourhouse's
  guide (FH_DesignGuide_Aug2024.pdf): M&P Green, M&P Mint and FH Pink only —
  OG Green is M&P-only; Benton Sans for type; the Flourhouse (Albra) face is
  for the logo alone.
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
- **★ Our faves** — Fancy, Bfast Grilled Crack, Mission Bfast Burrito
  and Classic, with no prices (they live in Square), descriptions copied word-for-word from the Figma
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

Print menus (added 2026-12-09) carry a **Rewards** QR, one per location, on
`https://www.mikeandpattys.com/rewards/?utm_source=print_menu&utm_medium=qr&utm_campaign=rewards_<location>`
with `<location>` = `jamaica_plain`, `bay_village`, `high_street`, `bow_market`,
`lexington`, `newton` (FHB). Layer name in Figma: `QR rewards <loc>`. Copying a
menu frame copies its QR, so swap it for the new location's code. The FHB back
catering QR predates this and is `catering?utm_source=fhb&utm_medium=qr`.

The domain is live (2026-12-01). Scan a proof on a real phone before printing.

### Per-location data (from mikeandpattys.com/hours-and-locations, 2026-11-30)

| Location | Address | Hours | Order link |
|---|---|---|---|
| Bay Village | 12 Church Street, Boston, MA 02116 | Every day 7:30 AM – 2 PM | `order.mikeandpattys.com/?location=LFX8SKYCCVBZT` |
| Jamaica Plain | 388 Centre Street, Jamaica Plain, MA 02130 | Every day 8 AM – 2 PM | `order.mikeandpattys.com/?location=L90YWXKZSV29C` |
| Somerville (Bow Market) | 5 Bow Market Way, Somerville, MA 02143 | Sun–Thu 8 AM – 9 PM, Fri–Sat 8 AM – 11 PM | `order.mikeandpattys.com/?location=L53XBTN4HEKNC` |
| High Street Place | 100 High Street, Boston, MA 02110 | Mon–Fri 7 AM – 2 PM, Sat 9 AM – 3 PM, Sun closed | `order.toasttab.com/online/mike-and-pattys-100-high-street-usbpp` (Toast) |
| Newton (Flourhouse) | 140R Adams Street, Newton, MA 02458 | Every day 8 AM – 2 PM | `order.mikeandpattys.com/?location=LCTZGX9FFMH5Y` |
| Lexington | 317 Woburn Street, Lexington, MA 02420 | Every day 7 AM – 2 PM | `order.mikeandpattys.com/?location=L7YN27ECN5BZ7` |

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

## 2. New mikeandpattys.com, with Square only for ordering

Planning started 2026-12-01. Nothing built yet.

### Why

The Square Online site is hard to keep right and it shows:

- `/menu` says "Items will be added here once imported..." — the menu page is
  empty.
- Hours disagree between pages: `/somerville` says 8 AM – 2 PM every day,
  `/hours-and-locations` says Sun–Thu 8–9 PM, Fri–Sat 8–11 PM; `/catering-1`
  still lists LEX and JP at old hours.
- Location pages bury address, hours and the order button under a hero, a
  ticker and a second photo of the same storefront.
- Design is limited to Square's blocks (no `.svg` uploads, a 2,000-character
  header-code field, our header bar is a script patched in from outside).

### What stays on Square

Ordering, checkout, the product pages, gift cards and Rewards. The new site
only links to them. Toast stays for High Street Place.

### Pages (current Square page → new page)

| Current | New | Notes |
|---|---|---|
| `/` | `/` | Order CTA, locations strip, faves, catering, Rewards, Shop |
| `/menu` (empty) | `/menu/` | Built from the Figma masters' items: sandos, sides, coffee, drinks. Per-location differences noted (BAY no McLustin). No prices — they live in Square |
| `/hours-and-locations` | `/locations/` | Same list as locations.mikeandpattys.com |
| `/jamaica-plain` `/bay-village` `/high-street` `/somerville` `/lex` `/newton` `/logan-airport` | `/locations/<slug>/` | Same pages as locations.*, from the same data and build |
| `/charlestown` | `/locations/charlestown/` | Opening page |
| `/catering`, `/catering-1` | `/catering/` | One page; inquiry form to catering@ (see Forms) |
| `/loyalty-program` | `/rewards/` | Explains Rewards; button to Square's loyalty page |
| `/about` | `/about/` | |
| `/brandcollabsandpress` | `/press/` | |
| `/faq` | `/faq/` | |
| `/contact-us` | `/contact/` | Form, phone (617) 423-3447, team@ |
| Careers (gotlanded link) | `/jobs/` or link out | |
| `/product/*`, `/s/*` | stay on Square | at `order.mikeandpattys.com` (see Domain) |

Every old path gets a redirect to its new one, so Google results, Instagram
bio links and anything printed keep working.

### How it's built

Same approach as `locations/`, grown up:

```
site/                         the new mikeandpattys.com (published)
site/_src/data/               locations.json, menu.json, faq.json …  — the facts
site/_src/templates/          base layout (header, footer, GA) + one template per page type
site/_src/build.py            data + templates -> site/<page>/index.html
```

- **Plain HTML and CSS, no framework.** One Python build script with Jinja2
  templates, so the header, footer and GA tag are written once.
- **One source of truth per fact.** `locations.json` replaces
  `locations/_menu/menu-locations.json` and feeds both mikeandpattys.com and
  locations.mikeandpattys.com, so hours can't drift between them again.
  `menu.json` holds the items from the Figma masters (names, descriptions,
  prices, tags, which locations carry what).
- **Brand system:** the tokens already in the opening pages (Mike's Green, Patty's Mint,
  OG Green, Mustard, Benton Sans faces, square corners).
- **locations.mikeandpattys.com stays** — printed QR codes point at it. It keeps
  serving the same pages, built from the same data.

### Hosting

**Netlify** (free tier), deploying from this repo. GitHub Pages can't send real
301 redirects, and moving a whole site's paths needs dozens of them; Netlify
does them from one `_redirects` file and gives every branch a preview URL for
review. The apex works with an IONOS A record, so nameservers and MX stay put.
(Cloudflare Pages would need the DNS moved to Cloudflare — not worth the risk
to company email.)

### Domain

Today the apex `mikeandpattys.com` is Square Online (A `199.34.228.171`) and
ordering lives at `order.mikeandpattys.com/?location=…`.

1. In Square Online, connect **`order.mikeandpattys.com`** as the site's domain
   (confirm Square supports a subdomain as primary before planning around it).
2. Point the apex and `www` at Netlify.
3. Redirect old ordering and product links:
   `/s/*` → `order.mikeandpattys.com/s/:splat` and
   `/product/*` → `order.mikeandpattys.com/product/:splat`, keeping the query
   string (location ids, UTMs).
4. Update the menu-page order links (`menu-locations.json`), Google Business
   profiles and Instagram bio to `order.`.

MX, and the `locations` / `openings` CNAMEs, are not touched.

### Forms

Square's catering and contact forms can't come along. Netlify Forms (free tier
covers this volume) collects both; every submission is listed in Netlify →
Forms. Catering keeps the same fields: date, time, pickup or delivery,
location, headcount, notes, plus the item quantities.

**Emails (2026-12-02):** `site/netlify/functions/submission-created.mjs` runs on
every verified (non-spam) submission and sends branded emails through
[Resend](https://resend.com); the designs are in `site/netlify/functions/lib/emails.mjs`.

- Catering → the team (catering@; replying answers the customer) and a
  confirmation to the customer (replying reaches catering@).
- Contact → team@ (replying answers the sender).
- Emails come *from* catering@ / team@ once the domain is verified in Resend.
  No one needs to log in to those inboxes for sending; replies land wherever
  catering@ and team@ deliver today.

Setup, once:
1. Create a free Resend account. Domains → Add `mikeandpattys.com`. Resend
   lists DNS records (a DKIM TXT on `resend._domainkey`, and MX + SPF TXT on a
   `send.` subdomain). Add them at IONOS. They don't touch the Google
   Workspace MX or SPF on the root, so normal email is unaffected.
2. Resend → API Keys → create one with "Sending access".
3. Netlify → Site configuration → Environment variables: `RESEND_API_KEY`.
   Optional: `CATERING_TO` / `CONTACT_TO` (comma-separated) to send the team
   emails somewhere other than catering@ / team@. `BCC` blind-copies an
   address on every email the site sends, for testing; remove it after QA.
4. Redeploy, then send one test catering request with your own email.
   Netlify → Logs → Functions → `submission-created` shows "Sent … email"
   or the Resend error.
5. Turn off Netlify's own form notification emails (Forms → notifications), so
   the team doesn't get two copies.

Before the domain is verified you can still test: set `MAIL_FROM` to
`Mike & Patty's <onboarding@resend.dev>` and `CATERING_TO` to the Resend
account's own address (Resend only sends to that address until a domain is
verified). Remove both after verification.

### Analytics

Same GA4 property (`G-8YPWVHZ04H`) on every page. `order.` is a subdomain of
the same root, so GA keeps the session across the hop to checkout. Square's
own tag stays on the ordering site.

### Phases

1. **Decide** the open questions below.
2. **Build** on a Netlify preview URL: shared layout, home, locations
   (moved onto the shared data), menu, catering, rewards, about, press, FAQ,
   contact. Every button points at today's Square links.
3. **Review** on phones; fill in copy and artwork.
4. **Order host:** move Square Online to `order.mikeandpattys.com`; check
   ordering, Rewards and gift cards there.
5. **Switch:** apex → Netlify with every redirect in place; verify old URLs,
   checkout, GA. Rollback = point the apex A record back at Square.

### Decisions (2026-12-01)

- **Look:** the A-frame / print system — brand illustration, location icons,
  pennant, type. Some photography from the Square site (storefronts, one
  sandwich hero), used sparingly — cleaner than the current site, no tickers
  or repeated heroes. (Updated 2026-12-01.)
- **Menu:** items and descriptions only, **no prices** on the site; prices
  live in Square ordering. Per-location differences still noted.
- **Menu syncs itself (2026-12-01):** Seena doesn't edit the menu, so the site
  reads it from live Square ordering every Monday (`site/sync_menu.py`,
  `.github/workflows/menu-sync.yml`). Whatever is visible in online ordering
  appears on the site the next morning. The main /menu/ shows the shared core
  (items at 3+ of the 5 Square shops, `core_min_shops`); each location page
  shows exactly that shop's menu, so lunch and Lexington's coffee bar live on
  their own pages. No "Not at …" notes. Grouping, faves and folded variants live in
  `site/data/menu-rules.json`. It uses Square Online's public storefront JSON
  (no key); if Square changes it the job fails and the last menu stays up.
  HSP (Toast) and Logan aren't in Square, so the menu notes they may differ.
- **Name line:** M&P is moving away from "Your tiny sandwich shop" — not used
  on the new site.
- **Design rules:** unslop (github.com/heydamir/unslop) on top of the brand:
  near-white pages (#F3F8F6) with mint bands and green hero + footer; OG Green
  sparingly for non-text marks; wordmark in
  the header, pennant in the footer; sentence-case labels; 4px spacing grid;
  mustard star as the one signature detail.
- **Catering form** emails **catering@mikeandpattys.com** (contact form stays
  on team@).
- **Hot Box** is a section on the Bow Market page, not its own page.
- **Merch stays online** — a Shop link to the retail products on the Square
  ordering site.

### Build status (2026-12-01)

First pass built in `site/`: home, menu, locations + one page per location,
catering and contact forms (Netlify Forms), rewards, about, press & collabs,
FAQ, thanks, 404, wholesale. `python site/build.py` writes `site/dist/`;
`netlify.toml` builds the same way.

**Live since 2026-12 on `www.mikeandpattys.com`** (Netlify; verified serving
`server: Netlify` with no `robots` meta, 2026-12-04). `noindex` is not a launch
switch to remember — `build.py` decides per build: it compares Netlify's `URL`
env var against `LIVE_URLS` and only the real domain drops the tag, so branch
previews stay out of the index on their own. A local `python site/build.py`
always prints `preview build (noindex)`; that is correct, not a regression.
Drafts flagged on-page: Rewards copy, FAQ answers, press article links.

### Design pass 3 (2026-12-01)

- Follows the 2026 print work in `Projects/M&A/2026/` (window signs, apparel):
  green fields with big mint ExtraComp type and sandwich cut-outs running off
  the edge, a mustard sticker. Light ground is paper #F2F8F6 (white tinted
  mint); cream was tried and dropped as off-brand. Hero is the window sign's
  composition: centred headline and buttons, sandwich centred and running off
  the bottom edge.
- Colour rhythm on the home page: green header + hero → paper line-up →
  green locations strip → mint reviews → paper catering/rewards pair → green
  footer.
- Header copies the current site: links left, wordmark centred, locations / rewards / bag icons + Order
  right (plain wordmark, no subline). Under it a **pickup bar** like Square's: choose a shop (remembered on
  the device), every Order link follows it, and the next pickup time is read
  live from Square's public schedule endpoint ("Tomorrow at 8:15 AM").
- Locations show as tiles with each shop's A-frame icon in mint on green
  (Logan: the airplane; smiley where there's no icon yet: Lexington), not storefront
  photos. Photos remain only on the single location pages. The "Made in
  house" sticker was tried in the hero and removed.
- Reviews are real Google reviews from the current site's widget, trimmed.
- Cut-outs (`site/static/img/sandos/`) come from the 2026 window and Logan
  poster links folders.

- **High Street Place is on Toast**, which blocks automated reads, so its
  menu can't sync nightly. Its page shows a copy of the Toast menu:
  `site/data/toast-hsp.txt` (paste from the Toast page) → `python
  site/hsp_menu.py` → `site/data/menu-hsp.json`. Refresh by hand when HSP's
  menu changes.

### Switch day (written 2026-12-02)

Order matters: Square must answer on `order.` before the apex moves, or every
order button breaks for the gap.

**A week before**
1. Square → Website → Domains: connect `order.mikeandpattys.com` (Square shows
   the CNAME to add at IONOS). Keep `www`/apex connected to Square for now.
2. Once `order.mikeandpattys.com/s/order` loads, place a test order there and
   check Rewards and gift cards.
3. Netlify → Domain management: add `www.mikeandpattys.com` (primary) and
   `mikeandpattys.com`. Netlify lists the DNS records; don't change DNS yet.
4. Lower the TTL on the apex and `www` records at IONOS to 5 minutes, so the
   switch (and a rollback) takes effect fast.

**Switch**
5. `python site/switch_order_host.py --write`, commit, push. Order buttons now
   go straight to `order.` (the old links would redirect anyway).
6. At IONOS: apex and `www` → Netlify's records. Leave MX and the
   `locations` / `openings` CNAMEs alone.
7. In Square, make `order.mikeandpattys.com` the primary domain and remove the
   apex/`www` from Square.
8. Netlify re-builds for the real domain on its own: `build.py` sees
   `URL=https://www.mikeandpattys.com`, drops `noindex`, adds canonical links,
   opens `robots.txt` and writes `sitemap.xml`. Trigger a deploy if it doesn't.

**Check (old links from Google, Instagram, print)**
9. Each of these should land on the new page: `/loyalty-program`,
   `/hours-and-locations`, `/somerville`, `/lex`, `/catering-1`,
   `/brandcollabsandpress`, `/contact-us`; and these on Square at `order.`:
   `/s/order?location=…` (location kept), `/shop/sandwiches/51`,
   `/product/fancy/33`. The full map is `site/static/_redirects`.
10. Google Search Console: add the property, submit `/sitemap.xml`.
11. Update Google Business Profiles and the Instagram bio to the new pages /
    `order.` links.

**Square Online after the switch: ordering only**
Square can't switch its site to "ordering only", but it can get close. Once
`order.` is primary, the old content pages (About, FAQ, Catering, catering-1,
loyalty-program, the location pages, hours-and-locations,
brandcollabsandpress, contact-us, menu) would still be reachable there and
compete with the new site in Google. In Square's site editor:
- delete those pages, or unpublish them if Square allows;
- cut the navigation down to ordering (and gift cards);
- reduce the home page to an "Order now" button plus a link back to
  mikeandpattys.com;
- if a page's SEO settings offer "hide from search engines", use it on
  anything left.
Ordering (`/s/order`), product pages, checkout, gift cards and Rewards keep
working as they are.

**Send everything else on `order.` back to the new site.** Paste this into
Square Online's site-wide header code (the same field the old header bar
script used). On `order.mikeandpattys.com` it sends any page that isn't part
of ordering (`/s/…`, `/product/…`, `/shop/…`) to the same path on
www.mikeandpattys.com, where `_redirects` maps it to the right new page; the
home page and the logo link go to the new home page. It checks the hostname,
so it does nothing while the Square site is still on www: it's safe to add
before switch day.

```html
<script>
(function () {
  if (location.hostname !== 'order.mikeandpattys.com') return;
  var p = location.pathname;
  if (/^\/(s|product|shop)(\/|$)/.test(p)) return;   // ordering, products, cart, checkout, gift cards, rewards
  location.replace('https://www.mikeandpattys.com' + p + location.search);
})();
</script>
```

Then trim the header to the logo, cart and account icons (no page links), so
the ordering pages read as part of the new site. Toast (High Street Place) has
no equivalent: its ordering page stays Toast's.

**Rollback:** point the apex and `www` back at Square's records at IONOS.

### Still open

- Does Square Online accept `order.mikeandpattys.com` as its domain? (Check in
  Square: Website → Domains.) The domain plan depends on it.
- Who does the Square and IONOS changes on switch day (needs both logins)?
- Does `catering@mikeandpattys.com` exist as a mailbox or alias yet?

### CSS gotchas in the shared card/hero art (2026-12-05)

The gift-card stack (`.gift-art` / `.gift-card` / `.gift-back` / `.gift-front`)
is used by **both** the homepage panel and the gift-cards hero, deliberately,
so the two stay in step. Three things cost real time there:

- **An animation with `fill: both` outranks every ordinary declaration while
  it is applied.** The gift-cards hero fans its cards on arrival; parking them
  with `fill: both` meant the back card could never answer a hover again, so
  the page's hover silently stopped matching the homepage's. Declare the end
  position as the resting state and animate only *from* the closed one with
  `fill: backwards` — it lands in the same place and leaves the cascade free.
- **`.page-head > .wrap` is positioned and spans the full band**, so it paints
  over absolutely-positioned hero art and swallows its hover. The cards were
  not hoverable at all; `document.elementFromPoint()` at the middle of the
  stack returned `.wrap`. Hero art that needs pointer events wants a
  `z-index` above it. A hover that "feels wrong" may not be firing — check
  `el.matches(':hover')` before tuning numbers.
- **A fanned/rotated stack paints well outside its own box**, roughly half the
  art's width to the left here. Centring the *box* in a stacked mobile layout
  therefore leaves the artwork visibly off-centre and bleeding off-screen, and
  a band with `overflow: hidden` will slice the top corner. Measure painted
  extents (`getBoundingClientRect()` on each card) rather than trusting the
  container, and offset by a share of the art's own width so it scales.

## Hosting reminder

The monorepo must stay **public** for GitHub Pages on the free plan. Making it
private switches Pages off and every printed QR link 404s — happened
2026-11-30 on the old repo. Pages now deploys from GitHub Actions
(`.github/workflows/pages.yml`, Settings → Pages → Source: GitHub Actions),
custom domain `locations.mikeandpattys.com` (since 2026-12-01; openings.*
forwards — `docs/DOMAIN-SWITCH.md`), Enforce HTTPS.
