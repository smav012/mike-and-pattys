# Open items

Read this first when picking up M&P work on another machine. Updated
2026-12-08. Each line says who acts on it. Check items off here, or delete
them, as they get done.

## Netlify ran out of credits and took all three sites down (2026-12-19)

**What happened.** Every Netlify-served site returned `503 usage_exceeded`
for part of the day — www.mikeandpattys.com, www.eathotbox.com and
www.flourhousebakery.com (the last two are a domain alias and a second site on
the same account, which is why they went together). Seena added credits and
all three came back. Nothing was wrong with the code, the build or DNS.

**What still worked, and this is the part worth remembering:**
order.mikeandpattys.com is Square-hosted and locations./openings. are on
GitHub Pages, so online ordering and every printed QR poster kept working
through the outage. Only the marketing site, the www menus, gift cards and the
forms were dark. A Netlify outage is not a trading outage.

**Where the credits went.** Production deploys, overwhelmingly:

| | credits | share |
|---|---|---|
| Production deploys (53) | 795 | 79% |
| Bandwidth | 138.2 | 14% |
| Web requests (377,657) | 75.5 | 7% |
| Compute | <1 | — |

About 15 credits a deploy. Traffic is not the problem and neither is page
weight — 377k requests cost less than a tenth of the bill.

**The cause is push cadence, not automation.** The nightly menu sync was the
obvious suspect and it was wrong: only 7 of the 79 deploy-triggering commits
in the 30 days before the outage came from it. The rest were ordinary
development pushes. A push deploys once however many commits it carries, so
three pushes in an afternoon is three builds where one would have done.

**So: batch pushes.** Commit as often as is useful, push once when a piece of
work is finished. This is the whole fix and it costs nothing. The `ignore`
rules in `netlify.toml` and `hotbox/netlify.toml` are already correct — a
docs-only commit rebuilds neither site.

Already done: the menu sync moved from nightly to **weekly** (Mondays 4:15 AM,
`.github/workflows/menu-sync.yml`) for the same reason, and Seena added a
**credit buffer** on 2026-12-19 so the account no longer runs to zero.

Still to do:

- **Set a Netlify usage alert** (Team settings → Usage/Billing → notifications),
  around 75%. The buffer means the next lapse is unlikely, but it is still
  silent — nothing tells you the buffer is being eaten until it is gone. The
  alert is what makes it visible, so it is still worth the two minutes.
- **Check whether a skipped build is billed a deploy credit.** The ignore
  rules stop the *build*, but it is unclear whether Netlify still charges for
  starting one. If it does, the fix is different and bigger than push
  batching. The deploy list on the usage page shows which deploys were
  skipped.

## Waiting on Seena (Square, domains, GA)

- **GA: start with `docs/GA-REPORTS.md`** (2026-12-07). In order: the Hot Box
  container sends every pageview twice (two Google tags, same property); then
  fix Unassigned (set the custom channel group as *primary*, configure domains,
  unwanted referrals); then the brand comparisons, the M&A report collection
  and the `order_click` key event.
- **Bow Market's own Square site now reports to `G-8YPWVHZ04H`** through
  `header-bar.js` (2026-12-07), since its Square analytics field is empty.
  Pasting the tag into Square later is harmless: the script skips loading it
  when the page already has it.
- **Flourhouse is on its own GA property, `G-M6NVLRF5HN`** — not
  `G-8YPWVHZ04H`. `docs/FLOURHOUSE-MOVE.md` says the *order site's* Newton
  menu reports to the M&P property, which is true, but flourhousebakery.com
  itself does not. Worth deciding before the move.
- **order.mikeandpattys.com is already on GA** (`G-8YPWVHZ04H`, same as www).
  It has no Data stream of its own because a subdomain shares the www stream's
  measurement id — that is correct, not a gap. Nothing to add.
- **Bow's Square site has Newton turned on as a pickup location**, so new
  visitors see Newton in Square's own popup. Turn Newton off for that site in
  Square. Our bar no longer lists it.
- **Main Square site (order.mikeandpattys.com):** its own popup also offers
  Bow, which shows Hot Box evening slots. Our shop list sends Bow to Bow's own
  Square site, but Square's popup still lists it. Consider turning Bow off on
  the main site.
- **Header code:** no paste is needed any more. The bar turns on full mode
  itself on order.mikeandpattys.com, the Bow Square site and
  flourhousebakery.com. The early `mp-full` snippet only stops Square's
  header from flashing before the bar loads.
- **order.mikeandpattys.com/s/gift-cards: fixed 2026-12-07.** Gift cards are
  on in Square, so the page exists again and our header script forwards it to
  www/gift-cards. Nothing left to do.
- **flourhousebakery.com: one leftover DNS record, nothing broken.**
  At register.com, the record with host `*` (type A, value
  `199.34.228.191`, Square's old address; any made-up subdomain still
  resolves there, checked 2026-12-07) is still in the zone, so every subdomain
  without an explicit record goes to Square, which has nothing left to serve.
  `@` and `www` have their own records and are unaffected. Leftover from the
  Square setup; delete unless a subdomain needs it.
- **flourhousebakery.com's DNS is at REGISTER.COM, not IONOS.** The other two
  brand domains are at IONOS. Check the nameservers before assuming -- this
  one cost a wrong answer.
- **`/menu` on flourhousebakery.com still lands on the Newton page.** That is
  the catch-all doing its job, and the Newton page carries the menu, so it is
  probably right. Say so if old `/menu` links should go somewhere else.
  (`/catering` got its own rule 2026-12-04, and the catering page now
  cross-links to wholesale.)
- **GA admin steps (step 6 of `docs/FLOURHOUSE-MOVE.md`): DONE 2026-12-09**
  per Seena (domains, unwanted referrals, `generate_lead` key event, custom
  definitions). Step 6.5, archiving the Flourhouse property after the move, is
  still open.

## Hot Box (eathotbox.com) — new, 2026-12-04

The site is built (`hotbox/`, a second Netlify site from this repo). What is
left is not code:

- **Analytics: DONE 2026-12-05, two loose ends.** Both event tags
  (`hb_link_click`, `generate_lead`) are published and all three parameters
  map correctly; the custom dimensions are registered event-scope on
  `G-8YPWVHZ04H`. Verified by reading the published container itself, not the
  GTM UI — three earlier publishes each looked right and were wrong. What is
  left, both small and both in `docs/HOTBOX-GA.md`:
  - `G-MEJ4HMQ7WM` is **no longer a firing destination** — it was replaced
    rather than added to. Nothing is lost (its history is still in it and GA4
    could never have merged it anyway); it simply stopped growing on
    2026-12-05. Add it back as a second destination if dual collection was
    the intent. Confirm either way.
  - `hb_link_click` lands on the `G-8YPWVHZ04H` stream while `generate_lead`
    lands on `G-84D1MBKFME`. Same property, so no data is missing and every
    report works — but it means a Hot Box outbound click files under the M&P
    *stream*. **Separate the brands on `Hostname`, not on stream**: it is
    automatic, needs no registration, and is retroactive.
- **`order.eathotbox.com` move: in progress 2026-12-04.** Steps, DNS facts
  and the rollback are in `docs/HOTBOX-ORDER-MOVE.md`. No code changes are
  needed — the links were written pointing forward. The trap is Netlify's
  primary domain: `build.py` gates noindex AND the GTM loader on `URL`
  matching `https://www.eathotbox.com`, so if primary ends up as the
  `.netlify.app` host the live site ships noindex and no analytics, silently.
- **Form email.** M&P sends branded form mail through
  `site/netlify/functions/submission-created.mjs`; `hotbox/netlify.toml` has
  no `[functions]` block, so Hot Box submissions sit in the Netlify dashboard
  until that is ported or Netlify's own notifications are switched on. Porting
  it also needs **`RESEND_API_KEY` set on the Hot Box Netlify site** -- the
  M&P site has it, the Hot Box site does not, and the function fails silently
  without it.
- **One old Hot Box Square page is still live.** Checked 2026-12-04:
  `/home`, `/about-us` and `/faq` now 404, but
  **`/south-shore-bar-pizza` still returns 200** ("South Shore Bar Pizza |
  HOT BOX | HOT BOX"). It is superseded by www.eathotbox.com and only competes
  with it in search. Safe to delete. **Do NOT delete the ordering page,
  `/product/*` or `/shop/*`** -- those are the live ordering site our bar
  dresses. A deleted Square page serves a bare 404 that runs no custom header
  code, so the bar will not be there to soften it.
- **GA audit, done 2026-12-16** (property 552418414):
  - Hot Box double counting fixed: GTM-NLG2FVX8 v7 pauses "Google tag — M&P
    property" (G-8YPWVHZ04H) and points `hb_link_click` at G-84D1MBKFME. The
    Hot Box sites now report to the Hot Box stream only.
  - Hot Box stream: "page changes based on browser history" off (Square's
    `?location=` rewrite was adding a page_view per load).
  - Internal traffic: rule "Seena" (98.110.34.22/32) on both streams, and the
    Internal Traffic data filter is Active. Update the rule if that IP changes.
  - `order_click` is a key event; `form_location` is a custom dimension; event
    data retention is 14 months.
  - Still open: order.eathotbox.com shows 459 add_to_cart but 2 purchases in
    28 days (Nov 18-Dec 15). Compare with Square's Hot Box online orders; if
    far higher, checkout isn't reaching GA. Same check for
    mike-pattys-bow-market.square.site ($0 tracked).
- **Optional polish on Square's popup:** it still shows "Find the nearest
  store", a zip field and a "+100 miles" radius for a one-shop business. They
  could be hidden the same way the fulfilment block is -- clipped, not
  `display:none`. Cosmetic, not blocking.
- **Does `hello@eathotbox.com` work?** It is printed on the matchboxes and on
  the live site. eathotbox.com carries Google Workspace MX records, so the
  domain takes mail, but the mailbox itself is unverified. It is listed second
  on the contact page behind `hello@mabrands.co`.
- **Delivery:** which apps are live at Bow? The FAQ question was removed
  rather than published with a non-answer.
- **Hash Brown and Loaded Hash Brown are gone from Square** (found by the
  first `hotbox/sync_menu.py` run, 2026-12-05). Kitchen decision, or did
  somebody unpublish them by mistake? Their photo mappings are deliberately
  left in `hotbox/data/menu-rules.json` so the build keeps reporting them as
  a reminder — delete those two lines once this is answered.
- **French Fries now sits under Sides, not "From the Hot Box."** That follows
  from Square's category rename, not from a decision anyone made. One line in
  `hotbox/data/menu-rules.json` moves it back if it should be back.
- **Square folded the four San Pellegrino flavours into one item.** Probably
  intentional; noting it because the menu reads differently now.
- **The opening year, and who runs the kitchen** — the missing line on About.
- **Gift card art is all M&P-branded.** Nine designs in Square, two of which
  carry all three logos. Hot Box designs are a separate job.

- **M&P GTM container `GTM-57KJQVBM` is NOT installed, on purpose.**
  mikeandpattys.com loads gtag.js directly and configs `G-8YPWVHZ04H`; adding
  a container with the same destination double-counts every pageview,
  silently. Either leave it, or migrate M&P to GTM in one complete change —
  both options written up in `docs/HOTBOX-GA.md`.

## Figma menus (2026-12-08)

Done: Hot Box A-frame rebuilt at A-frame type scale (one `menu content`
column: pizza, lunch specials, dipping sauces + sides); HB PRINT MENU rebuilt
from the same structure (old layout hidden as "OLD content (hidden)"); egg
advisory reworded everywhere outside ARCHIVE (plugin #19 + direct Noto edits on
the catering menus). Hot Box fine print keeps the meats/poultry wording,
because the asterisks mark the Philly and the Smash Burger.

Waiting on Seena:
- **Buffalo dipping sauce** is on the A-frame and print menu, but Square has
  no Buffalo dipping sauce. Keep or drop?
- **Tomato Pie (10)** is on HB PRINT MENU only, not the A-frame or screens.
  Still on the menu?
- **Swap in the two new Figma frames?** `4433:727` (2-CL screen 5, type pass)
  and `4434:592` (11-2 Screen 3, new styles) sit beside the live ones,
  untouched.
- **BOW M&P 8-11AM fine print** now wraps to two lines and sits right on the
  bottom edge.
- **Loaded Hash Brown: run plugin #20.** It sets one add-on line
  ("add bacon 3 • add avocado 2.5 • add egg* 2 • add extra hash brown 3")
  and the master description on every instance; FHB's two menus had "Topped
  with..." and a forced line break. Check the FHB vertical menu and print
  back afterwards. (Other masters still vary: some say "add bacon 3 •
  avocado 2.5" without the second "add".)
- **LEX:** pennant logo done (Seena); Seena is drawing a LEX icon.
- Hot Box red in the A-frame is `#E31826`, not the brand `#ee202e`.
- The node table in `docs/MENUS.md` is stale (redesigned screen 1 is now
  `4297:2400`).

## Ready for Claude

- **Wire `hotbox/sync_menu.py` into `.github/workflows/menu-sync.yml`.** M&P's
  menu re-syncs from Square weekly (Mondays); Hot Box's only moves when someone
  remembers. That is how `hotbox/data/menu.json` drifted far enough that every
  description was blank. The workflow already does the commit-if-changed
  dance — it needs a second step, and the build's UNCLAIMED line watched after
  the first few runs in case Square renames categories again.

- **Privacy policy: done 2026-12-07.** `/privacy/` on both sites
  (`site/templates/privacy.html`, `hotbox/templates/privacy.html`), linked in
  each footer. It states GA4 with Google signals ON and 14-month user-data
  retention, Netlify + Resend for forms, Square for ordering/gift cards/rewards
  (and M&P's email list). If any of that changes, update the page and its date.
- **Four UNCONFIRMED facts in `hotbox/content/site.json`** are live on the
  site. They are marked in the file. Each needs a yes or a rewrite.

## Done 2026-12-04 (for context)

- **flourhousebakery.com is LIVE on Netlify.** DNS moved (apex `A`
  `75.2.60.5`, `www` `CNAME` `mikeandpattys.netlify.app`, MX untouched) and
  Netlify issued a certificate covering all four names -- `flourhousebakery.com`,
  `www.flourhousebakery.com`, `mikeandpattys.com`, `www.mikeandpattys.com`.
  Both hosts verified over HTTP and HTTPS, no warning.
  - **Order of operations matters here.** Square's domain forward was removed
    before DNS moved, which left the domain serving nothing but 404s in the
    gap. And Netlify cannot issue a certificate for a host that still answers
    from somewhere else -- it validates over HTTP -- so the "pending
    certificate" was blocked on the DNS change, not on waiting. Move DNS
    first, then renew the certificate, then tear down the old forward.
  `/wholesale` and `/catering` redirect to their www equivalents; everything
  else collapses onto `/locations/newton/`, with no `:splat` on the target --
  appending the path is exactly what Square's own forward got wrong.
  - The first version of those rules caused a **50-hop redirect loop**, caught
    before DNS propagated. A relative redirect target keeps the *request's*
    host, and the domain is now an alias of the same site, so every rule
    pointed back at itself. Netlify also normalises the trailing slash when
    matching, so `/wholesale/*` matched bare `/wholesale/`. The targets are
    absolute now; keep them that way.
- **Hot Box icons, home-screen icons and OG share card** (`hotbox/static/`).
  Tab icon and home-screen icon are deliberately different artwork -- see
  `hotbox/CLAUDE.md`.
- **`site.webmanifest` was served as `application/octet-stream`** on both
  sites, which a browser sending nosniff refuses outright. Fixed in both
  `_headers` files.
- **Newton's hero carries the Flourhouse lockup** as its heading, in place of
  the word "Newton". Driven by a `cobrand` key in
  `locations/_menu/menu-locations.json`, not a hardcoded slug. Mint grounds
  only.
- **Back arrow** on the "All locations" eyebrow, every location page.
- **order.eathotbox.com is dressed to match www.eathotbox.com**
  (`hotbox/static/square/header-bar.js`): pickup strip on top, nav, footer,
  Hot Box palette, and the footer held until Square's app has mounted. Four
  separate Square DOM traps were found and are written up in
  `hotbox/CLAUDE.md` -- read that before touching the script.

## Done 2026-12-03 (for context)

- **Square bar** (`locations/square-sections/header-bar.js`):
  - Our own shop list replaces Square's location popup, and Square's
    first-visit popup is hidden. Shops are hard-coded in `PICK_SHOPS`, because
    Square only loads its list when its popup opens.
  - Square's time/delivery picker is restyled.
  - The strip stays put when you scroll.
  - Bow's bar shows at the top.
- **Gift cards page:** the Square frame sits on a full-width white band with
  no inner scroll. The frame is 2080px tall on desktop and 2300px on phones;
  Square's form measured 2009px and 2209px. Make it taller if Square's form
  grows.
- **Homepage:** a third card for gift cards.
- **Gift card mockups:** in OneDrive,
  `M&A/2026/12.03.26 Gift cards/`, outside this repo. The SVGs are built by
  `build_cards.py`, PNG exports are in `PNG/`, and `board.html` compares them.
  To export, use headless **Chrome**, not Edge: Edge fails silently. The
  installed Benton Cond Black registers as "BentonSans Condensed".


## The gift-card promo label cannot be changed from our side (measured 2026-12-05)

Asked whether Square's auto-generated **"20% off"** on `/gift-cards/` could be
forced to read "20% more", possibly via IONOS. It cannot, and the reason is
structural rather than a permissions problem.

- `/gift-cards/` is **our** page (Netlify). The widget on it is an
  **iframe to `https://app.squareup.com/gift/MLFN6KEBSCFV2/order`**.
- That is a **different origin**, so `iframe.contentDocument` is `null` —
  verified live. No script on mikeandpattys.com can read or rewrite a single
  character inside it. This is NOT the same as the Square Online embeds
  described in `locations/CLAUDE.md`, which are same-origin and scriptable.
- **IONOS holds DNS only.** `mikeandpattys.com` A → `75.2.60.5` (Netlify) and
  `www` → `mikeandpattys.netlify.app`. Nothing is served from IONOS hosting.
  The `s616251065.onlinehome.us` SSL error is an unused IONOS webspace
  (`74.208.236.240`) that serves no site — a dead end, correctly.

**The label is also arithmetically right as configured.** The tiles read
$75/pay $60, $100/pay $80, $150/pay $120, $200/pay $160 — exactly 20% off face
value. "20% more" would mean pay $100 get $120, which is a different promo.
Getting $100 of value for $80 is **25% more**, not 20%. Changing the words to
"20% more" would both contradict the tiles and understate the offer.

Three real options, in order of preference:

1. **Say it in our own copy, above the widget.** The surrounding page is ours
   and fully editable (`site/templates/`). A line like "Right now: pay $80,
   get $100" is unambiguous, needs no Square change, and outranks the small
   auto label.
2. **Reconfigure the promotion in Square** as bonus-value rather than
   percentage-off, if Square offers that type — then its own label follows.
3. Leave it. The label is accurate.

**Built (2026-12-05).** The promo runs off Seena's own `brand/gc-promo.svg` --
mustard burst, "20% OFF / GIFT CARDS" in outlined Benton, so no webfont. It
appears as a corner seal on the gift-cards page head, a seal on the top-right
corner of the homepage card stack, and a mustard line of text under the
homepage hero. In the CMS it is a **switch, not copy**: an on/off toggle and a
last-day date, nothing else. The wording and the percentage live in
`site/build.py` (`GIFT_PROMO`) beside the artwork, because "20% off" has to
keep matching Square's own label in the checkout frame, which we cannot edit.
It retires twice over -- build.py drops it after the date, and the page removes
it client-side, so an un-rebuilt site still stops showing it.
