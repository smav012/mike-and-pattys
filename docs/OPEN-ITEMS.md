# Open items

Read this first when picking up M&P work on another machine. Updated
2026-12-04. Each line says who acts on it. Check items off here, or delete
them, as they get done.

## Waiting on Seena (Square, domains, GA)

- **Bow Market's own Square site has no analytics tag at all.** Its field is
  empty, so `mike-pattys-bow-market.square.site` is invisible in every GA
  property. Decide which property it belongs to, then paste.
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
- **order.mikeandpattys.com/s/gift-cards is still a Square 404.** To fix it,
  either turn on Square eGift "Sell online", or add a hidden page plus an SEO
  URL redirect (unclear whether Square accepts `/s/` paths). Either way our
  script then forwards visitors to www. Old links to www/s/gift-cards already
  redirect.
- **Flourhouse move:** see `docs/FLOURHOUSE-MOVE.md`. Plan only, nothing done
  yet. Step 1 is Seena turning on the missing items (breads etc.) for Newton
  on the main Square site.
- **GA admin steps:** step 6 of `docs/FLOURHOUSE-MOVE.md`.

## Hot Box (eathotbox.com) — new, 2026-12-04

The site is built (`hotbox/`, a second Netlify site from this repo). What is
left is not code:

- **Analytics: pageviews yes, events no.** Container `GTM-NLG2FVX8` already
  has a Google tag pointing at `G-MEJ4HMQ7WM`, a GA4 property named "Hot Box",
  so pageviews land today. What is missing is the two event tags for
  `hb_link_click` and `generate_lead` (the site pushes both already), and the
  three custom dimensions. Decision 2026-12-04: Hot Box is a **stream on `G-8YPWVHZ04H`**,
  measurement id `G-84D1MBKFME`, so `link_name` and `destination_url` are already
  registered and only `form_name` is new. **Add** the new stream as a second
  destination on the container's Google tag rather than replacing
  `G-MEJ4HMQ7WM` — GA4 cannot merge properties, so replacing it strands every
  bit of Hot Box history since 2023. Walkthrough: `docs/HOTBOX-GA.md`.
- **`order.eathotbox.com` move: in progress 2026-12-04.** Steps, DNS facts
  and the rollback are in `docs/HOTBOX-ORDER-MOVE.md`. No code changes are
  needed — the links were written pointing forward. The trap is Netlify's
  primary domain: `build.py` gates noindex AND the GTM loader on `URL`
  matching `https://www.eathotbox.com`, so if primary ends up as the
  `.netlify.app` host the live site ships noindex and no analytics, silently.
- **Form email.** M&P sends branded form mail through
  `site/netlify/functions/submission-created.mjs`; `hotbox/netlify.toml` has
  no `[functions]` block, so Hot Box submissions sit in the Netlify dashboard
  until that is ported or Netlify's own notifications are switched on.
- **Does `hello@eathotbox.com` work?** It is printed on the matchboxes and on
  the live site. eathotbox.com carries Google Workspace MX records, so the
  domain takes mail, but the mailbox itself is unverified. It is listed second
  on the contact page behind `hello@mabrands.co`.
- **Delivery:** which apps are live at Bow? The FAQ question was removed
  rather than published with a non-answer.
- **The opening year, and who runs the kitchen** — the missing line on About.
- **Gift card art is all M&P-branded.** Nine designs in Square, two of which
  carry all three logos. Hot Box designs are a separate job.

- **M&P GTM container `GTM-57KJQVBM` is NOT installed, on purpose.**
  mikeandpattys.com loads gtag.js directly and configs `G-8YPWVHZ04H`; adding
  a container with the same destination double-counts every pageview,
  silently. Either leave it, or migrate M&P to GTM in one complete change —
  both options written up in `docs/HOTBOX-GA.md`.

## Ready for Claude

- **Wholesale page on www** (`/wholesale/`, Netlify form like catering's):
  step 3 of `docs/FLOURHOUSE-MOVE.md`. Seena hasn't said go yet.
- After the Flourhouse move: steps 2 and 4 of that doc (links, `_redirects`,
  removing Flourhouse from `header-bar.js`).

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
