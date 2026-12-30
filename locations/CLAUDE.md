# CLAUDE.md — Mike & Patty's (locations/)

> **Domain moved 2026-12-01:** this folder was `openings/` on
> openings.mikeandpattys.com; it is now served at locations.mikeandpattys.com,
> and openings.* forwards there (same path, query kept) from the
> `smav012/mp-openings-redirect` repo. Details: `../docs/DOMAIN-SWITCH.md`.
> Older notes below still say `openings` where they describe history; the
> DNS table is missing `locations CNAME smav012.github.io`.

This folder is `locations/` in the `smav012/mike-and-pattys` monorepo (see the
root CLAUDE.md). Menu notes and the site plan live in `../docs/`.

Context for working on this repo. Everything below was verified against the live
site or the brand sheet on the dates noted — prefer it over re-deriving.

## Who / what

**M&A Food Brands** runs Mike & Patty's ("Your Tiny Sandwich Shop", est. 2008),
Flourhouse Bakery, and Hotbox. Seena is Art Director / web + graphic designer,
led the M&P rebrand, and is the sole technical owner of the custom code on the
site.

**Locations** (from the live nav): Bay Village, High Street Place, Jamaica Plain,
Newton (at Flourhouse), Somerville (Bow Market), Lexington, Logan Airport, and
Charlestown (opening — 297 Main Street, Charlestown MA 02129).

## Working preferences

- **Never add `Co-Authored-By: Claude` trailers** to commits, or "Generated with
  Claude Code" to PR bodies. These are client-facing repos under Seena's own
  GitHub account and her professional attribution.
- **Ask before `git commit` or `git push`.** Stage work and hand it over.
- **Don't rename or delete Seena's asset files.** Suggest, don't do.
- Voice is playful, concrete, plain-spoken ("GOOD EATS AHEAD"). Avoid generic
  marketing constructions — "not just X, but Y", "where tradition meets
  innovation", "culinary creation". Copy in that register gets rewritten.
- **Oxford commas, always** (settled 2026-12-29): "sourdough, multigrain, and
  batards", never "multigrain and batards" at the end of a list of three or
  more. Two-item joins take no comma ("picked up or delivered"). Both `site/`
  and `hotbox/` were swept for this on 2026-12-29. It is "café", accented, on
  both sites.
  **Customer reviews are quotes and are never edited** — `reviews.json` has
  three missing serial commas that stay missing, because fixing someone's
  punctuation is still changing what they are recorded as having said.

## Brand palette (official brand sheet, 2026-09)

| Name | Hex | PMS |
|---|---|---|
| Mike's Green | `#074E44` | 3305 C |
| Patty's Mint | `#C3E5DD` | 573 U |
| OG Green | `#1F8E83` | 569 U |
| Mustard | `#E3B23A` | 142 C |

Contrast measured against Mike's Green: Patty's Mint 7.14:1, Mustard 4.90:1,
white 9.62:1, **OG Green 2.41:1**.

- **OG Green can never carry text** on Mike's Green. It is a fill colour —
  button hovers, borders — not type.
- `#A8C4BD` is not a brand colour. It is a tint of Patty's Mint at 5.18:1, used
  only where muted secondary text must still pass AA. The site's own
  `#91aca6` fails at 3.97:1 (it is defined as a Square theme token but never
  actually painted on live text — verified).
- **Square corners.** The site sets `--maker-shape-button-border-radius: 0`.
  Images use 16px (`--maker-shape-image-border-radius`).

## Fonts — four faces, not two

**Self-hosted in this repo since 2026-12-30.** Both sites serve their own
copy, so there is no cross-origin fetch and no CORS to maintain:

| Site | Files | URL |
|---|---|---|
| mikeandpattys.com | `site/static/fonts/` | `/fonts/<file>` |
| locations.mikeandpattys.com | `locations/assets/fonts/` | `/assets/fonts/<file>` |

History worth keeping: they were on mikeandpattys.com while the apex was
Square, then those URLs started 404ing at the Netlify move and the sites
quietly fell back to loading them from Square's CDN
(`e73c79618ff1da015b84.cdn6.editmysite.com`) -- a live dependency on Square
for a brand that had left it. Nothing held that CDN open. Any note saying
the faces live on mikeandpattys.com or on a CDN is out of date.

`locations/square-sections/header-bar.js` still points at the Square CDN **on
purpose**: it is injected into a Square-hosted page on another origin, where
a root-relative `/fonts/` path would resolve against Square, not us.

The filenames keep the foundry's version stamp, so a new cut arrives as a new
filename and `/fonts/*` is cached `immutable` for a year (`site/static/_headers`).
Fonts are fetched in CORS mode even same-origin -- that is why the
`<link rel=preload>` in `base.html` keeps `crossorigin`. Drop it and the
browser fetches each file twice.

| Face | File |
|---|---|
| BentonSans ExtraComp Bold | `BentonSans%20ExtraComp%20Bold_1723575496.otf` |
| BentonSans ExtraComp Black | `BentonSans%20ExtraComp%20Black_1723575496.otf` |
| BentonSans Cond Black | `BentonSans%20Cond%20Black_1723575496.otf` |
| BentonSans Regular | `BentonSans-Regular_1723575608.otf` |

**The family NAMES differ between the two sites.** mikeandpattys.com registers
its `@font-face` families as `"BentonSans Cond Black"`, `"BentonSans ExtraComp
Black"`, `"BentonSans ExtraComp Bold"` and `BentonSans-Regular`. The opening
pages declare their own, shorter, names (`"BentonSans Cond"`, `"BentonSans
ExtraComp"`). Anything injected INTO the Square site must ask for the long
names, or it silently falls back to system sans — this bit `header-bar.js`
(2026-11-13). Listing both names in the stack is the safe move.

**Cond Black is the one usually missed** — it's what the site's own buttons,
labels and footer nav are set in. Without it, `font-weight: 700` on BentonSans
Regular gets synthesized and looks subtly wrong next to native site buttons.

## Square Online constraints

The site runs on Square Online. No site-wide CSS editor; each "Embed Code"
section is self-contained HTML/CSS.

- **Embeds render in an iframe that is same-origin with NO `sandbox`
  attribute** (verified against the live FAQ embed, 2026-09-02). Styles and
  fonts do *not* inherit — re-declare `@font-face` in every block. But JS *can*
  reach the parent: `gtag` is undefined inside the iframe while `parent.gtag`
  and `top.gtag` are callable.
- **Square rejects `.svg` uploads.** Inline SVG directly in the embed instead.
- **Square's sticky header is now SUPPRESSED by `header-bar.js`** (2026-11-14).
  Its own `.w-block-background.bg-sticky` pins at `top:0` on desktop *and* on
  touch, so standing down meant our bar never appeared at any width. It is
  hidden with CSS rather than removed, because **Square's search field is
  rendered inside it** (`.search__wrap > .search-bar__wrap > input`). Our
  search control un-hides the bar, clicks Square's own button, and re-hides it.
- **`.search__wrap` gains the class `visible` while search is open.** That
  class is the only reliable "is it open" signal. The `<input>` and the "Close
  search" button both keep full height after the panel closes — each of them
  wedged the bar open once before this was understood. On Square's Vue DOM,
  an element's presence proves nothing; only computed state does.
- **Measure Square's bar only after Vue has mounted it.** Querying right after
  load returns null and produced two wrong conclusions on 2026-11-14.
- **Square DOES ship a sticky mobile header**, `.w-block-background.bg-sticky`,
  ~60-72px tall, pinned at top:0, carrying hamburger + logo + Order Online +
  search + cart. It is gated on BOTH width and touch/user agent: it appears
  below roughly 1024px even on a non-touch desktop browser (measured at
  820px, maxTouchPoints 0, 2026-11-14), and on touch devices regardless — resizing a desktop
  browser never reveals it, which produced two wrong conclusions on 2026-11-13.
  To test it you must emulate a real mobile device AND reload. Anything else
  pinned to the top must stand down when this is present; `header-bar.js` asks
  at runtime rather than guessing a breakpoint.
- **The custom header code field only accepts `<script>`, `<noscript>` and
  `<meta>` as root tags** — a `<style>` block is rejected outright with
  "Invalid HTML detected" (2026-11-14). CSS must be injected by a script.
  The 2,000-character cap applies to the whole field.
- **`.loading-view`** is a full-screen `position:fixed` overlay present during
  page load and SPA route changes. Its `.dot-container` children get their
  shape from `mask-image`, so swapping the mask swaps the shape and Square's
  own `loading-view-movement` keyframes keep running. Do not give the overlay
  an opaque background — it is transparent today, so navigation is seamless.
- A pre-existing script in the site header (not Seena's) injects styles via
  `document.head.insertAdjacentHTML`, including a global
  `.custom-code-container { margin-top: -2em; }` that affects **every** embed
  including new ones. Its rules are pinned to Square's non-stable auto-generated
  section IDs (e.g. `#wJjEqV`) and break silently when a section is rebuilt.
  Seena is migrating sections to self-contained embeds to reduce this dependency.

## Google Analytics

Property **`G-8YPWVHZ04H`**, set via Square Online's own analytics field
(appears in page source as `trackers.googleAnalyticsID`), so Square injects
gtag on every page of mikeandpattys.com.

- **Do not add a second gtag loader** to a Square-hosted page — it double-counts
  pageviews. This only applies to `square-sections/`; the opening pages are on
  `openings.mikeandpattys.com`, which carries no tag of its own, so they load
  gtag themselves.
- **Outbound event is `opening_link_click`**, deliberately not `click`: GA4
  Enhanced Measurement already auto-fires a reserved `click` for outbound links
  and reserves the param `link_id` for the anchor's HTML id attribute.
  Params used: `link_name`, `destination_url`, `opening_location`.
- Those three are **registered as event-scoped custom dimensions**. Registration
  is not retroactive.
- **`utm_medium=qr` shows as "Unassigned"** in the default channel grouping —
  GA4 has no rule for it. Handled with a custom channel group ("Print / QR",
  condition `Medium exactly matches qr`). Custom channel groups *do* apply
  retroactively. Read it via **Session custom channel group**, not the default.
- Cross-domain: only `mikeandpattys.com` and `mike-pattys.square.site` carry the
  tag. `profile.squareup.com` (loyalty) and
  `mike-pattys-bow-market.square.site` do **not** — Bow Market's Square Online
  analytics field is simply empty, which is a live gap in the site's analytics.
- **Loyalty enrollment is unmeasurable in GA** — Square Profile can't be tagged.
  The click out is the conversion proxy; real numbers live in Square's loyalty
  reporting.

Full detail in [docs/GA-SETUP.md](docs/GA-SETUP.md).

## Menus (Figma)

Print menus, register screens and A-frames live in the Figma file "Menus" and
are built from linked master items. Rules, current state, the local plugin and
gotchas: [../docs/MENUS.md](../docs/MENUS.md).

## Repo layout

Location folders sit at the **repo root** so the live URLs are
`openings.mikeandpattys.com/charlestown/` — not `/openings/charlestown/`.
Do not nest them again; printed QR links would 404.

```
index.html               root index — keeps Pages from serving README.md publicly
CNAME                    locations.mikeandpattys.com
_template/               token-driven template; copy per location
charlestown/             first build
README.md                token reference + design notes
docs/GA-SETUP.md         UTMs, custom dimensions, cross-domain, Advisor prompts
_menu/                   unpublished source of the menu pages (template, data, icons, build_menu_pages.py)
<slug>/                  generated menu pages: jamaica-plain, bay-village, high-street, bow-market, lexington, newton
square-sections/         custom embeds for the Square site (loyalty section)
assets/                  branding SVGs, photos (design sources are gitignored)
```

Each opening is a single self-contained `index.html` — markup, styles, fonts,
inlined logomark and the GA loader. No build step.

The opening pages were briefly also built as Square embeds; that path was
dropped once `openings.mikeandpattys.com` went live (2026-09-03). Do not
reintroduce it — one file, one host. `square-sections/` is unrelated and still
live: those are embeds for mikeandpattys.com itself, where Square's own
constraints (no inherited styles, no `.svg` uploads) still apply.

Tracking still resolves gtag via `window → top → parent`; standalone the first
branch is the one that hits.

## Hosting

Public monorepo **github.com/smav012/mike-and-pattys**; `openings/` is
deployed to GitHub Pages by `.github/workflows/pages.yml` (it moved there
from `smav012/mikeandpattys_openings` on 2026-11-30):

- <https://openings.mikeandpattys.com/charlestown/>

**GitHub Pages does not work on a private repo on the free plan** (confirmed:
HTTP 422 "Your current plan does not support GitHub Pages for this
repository"). Public was the route taken. The repo is public, so anything
committed is publicly downloadable — design sources (`.ai`, `.psd`, etc.) are
gitignored for that reason.

**QR targets (decided 2026-11-13):** the printed QR points straight at
`openings.mikeandpattys.com/<location>/` with UTMs attached. That satisfies the
original constraint — the *domain* is the thing Seena controls, and hosting can
move by repointing the CNAME at IONOS without reprinting a single poster. A
separate redirect service would only add a failure point.

Two things this makes permanent:

- **Never rename a location folder.** The path is printed. `/northborough/`
  and `/charlestown/` are now physical objects on a wall.
- **UTMs must be on the printed URL itself.** There is no redirect left to
  attach them to. An untagged scan lands as `(direct)` and is unattributable —
  4 of Charlestown's first 21 clicks came in that way.

### DNS

**mikeandpattys.com is hosted at IONOS** (nameservers `ns-us.1and1-dns.*`) —
*not* Hover. Hover is Seena's own personal DNS; the M&P domain is separate and
she was still getting access as of 2026-09-03.

Live records (all four re-resolved 2026-12-05):

| Record | Value | Note |
|---|---|---|
| `A` @ | `75.2.60.5` | **Netlify** — the live site |
| `CNAME` www | `mikeandpattys.netlify.app` | |
| `MX` @ | `aspmx.l.google.com` etc. | **Google Workspace — company email** |
| `locations` | `smav012.github.io` | these landing pages, served by this repo |
| `openings` | `smav012.github.io` | the redirect shim, `mp-openings-redirect` |

**The apex left Square Online.** It is `75.2.60.5`, Netlify's anycast address,
used because DNS forbids a CNAME at a zone apex. The `199.34.228.171` quoted
in older notes was Square and is wrong now. Never touch the apex A record or
MX while adding a subdomain — an MX mistake takes down company email, not just
a page.

**IONOS holds DNS only — it does not host or serve anything.** Nothing on the
site can be changed from the IONOS control panel. A webspace does exist on the
account (`s616251065.onlinehome.us` → `74.208.236.240`) but serves no site and
fails TLS, so reaching it means you are in the wrong place.

GitHub Pages allows **one custom domain per repo**, which is why there are two:
this repo's Pages serves `locations.mikeandpattys.com`, and the separate
`mp-openings-redirect` repo holds `openings.mikeandpattys.com` and sends every
path to the same path on `locations`, **keeping the query string** so the UTMs
on printed QR codes still attribute. Source for it lives in
`tools/openings-redirect/`.

That redirect is why the printed codes still work — but it is the only thing
standing between a poster on a wall and a 404. **Never rename a location
folder, and never retire the redirect repo.**

## Asset gotchas

These cost real debugging time — don't rediscover them.

- **A hamburger built from absolutely-positioned pseudo-elements paints
  outside its own box if the box collapses.** In `header-bar.js` the burger sat
  in a flex row, so the default `flex-shrink:1` crushed it from 44px to 10px at
  320px wide while its bars (`left:11px; width:22px`) kept drawing full size.
  The grid measured the 10px box and parked the pennant underneath the ink.
  Rect-vs-rect overlap tests cannot see this — compare painted extents, and
  pin such a control with `flex:0 0 <width>`.
- **An `<img>` with `width:auto` has an effectively nil min-content width**, so
  a tight grid or flex track will squash it and distort the artwork rather than
  overflow. The flag went 97px to 63px at an unchanged 34px tall. Give brand
  artwork explicit width/height pairs; `M&P flag2` is 873x306, i.e. 2.853:1.
- **Every Illustrator export uses the same `.cls-1` / `.cls-2` class names.**
  Inline two SVGs in one page unprefixed and the second overwrites the first's
  fills. Namespace them (`rt-cls-1`, `ep-cls-1`, …) when inlining.
- **Mint artwork disappears on mint backgrounds.** `M&P Star.svg` is solid
  `#c3e5dd` with no outline — identical to the page ground. Same for
  `m&p smiley mint.svg`, whose starburst vanishes leaving only the face. In
  `REWARDS_Title.svg` the pennant is a single mint polygon with green
  letterforms on it, so on mint the flag dissolves and the type floats.
- **`Eggy Point.svg` is built for a DARK ground.** Mint body and limbs, dark
  green linework sitting *inside* those mint shapes. Do not "fix" the linework
  contrast: `#084e45` measures 1.00:1 against `#074E44`, which looks alarming in
  isolation, but that linework is inside the fills and reads fine. He only
  breaks on a *mint* background, where his mint limbs disappear. Inverting him
  turns him into an outline drawing — that is a regression, not a fix.
- Prefer inlined SVG over hosted raster: no Square upload, no URL to maintain,
  and colours can be driven by CSS tokens.

## Content rules

- **Don't enumerate loyalty tiers in HTML.** Square is the source of truth and
  the page silently goes stale — it already did once (the page listed 100 and
  200 point tiers that no longer existed, while Square actually runs
  50/125/175/225). Describe the shape and let Square hold the detail.
- Loyalty CTA goes to `profile.squareup.com/merchantportal/MLFN6KEBSCFV2/loyalty`
  — that URL carries the merchant ID. `signin?variant=LOYALTY` carries no
  merchant context, so it's only appropriate for existing members checking
  points.

## Outstanding

- Charlestown opening hours not announced
- OG share image is generated from the 481px hero, so it is upscaled. A native
  1200×630 export from `M&P Charlestown Coming Soon.ai` would be crisper —
  drop it in at `assets/photos/og-charlestown.png` to replace.
- Charlestown hero artwork is the 481px original; the page upscales it
- Northborough hero sandwich is upscaled from a screenshot — swap in the
  original export at `assets/photos/northborough-hero.png`
