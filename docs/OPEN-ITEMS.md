# Open items

Read this first when picking up M&P work on another machine. Updated
2026-12-03. Each line says who acts on it. Check items off here, or delete
them, as they get done.

## Waiting on Seena (Square, domains, GA)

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
