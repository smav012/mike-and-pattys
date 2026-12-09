# Flourhouse move: Newton ordering to order.mikeandpattys.com

Plan written 2026-12-03. The domain move and step 2 have since been done; see OPEN-ITEMS.md for what is left.

**Goal:** Newton orders on order.mikeandpattys.com, the same Square site as the
other shops. flourhousebakery.com stops being a Square site and redirects to
www.mikeandpattys.com/locations/newton/. Wholesale gets a page on www.

**Who does what:** Seena does every step in Square, register.com, Netlify and
GA. Claude does the code changes in this repo.

## What's there today (checked live 2026-12-03)

- **flourhousebakery.com** is its own Square site, called "Mike & Patty's @
  Flourhouse" (Square site id 998357157350776096). It has one location:
  Newton, LCTZGX9FFMH5Y. Its pages are /home, /about, /wholesale (with a
  Square contact form), /faq and /s/stories (the baking blog). Our bar and
  footer already run there.
- **order.mikeandpattys.com already has Newton**, with the same location id.
  Its Newton menu is the same as Flourhouse's except for these items:

  | Only on flourhousebakery.com | Only on order.mikeandpattys.com |
  |---|---|
  | Breads: Sourdough Half Loaf, 7-Grain Half Loaf, Sourdough Batard, Gluten-Free Brioche Half Loaf | Side Sriracha Ketchup |
  | Box of Cookies (half or full dozen) | |
  | Iced Chai Latte 16oz, Black Iced Tea | |
  | Side Oh No sauce | |
  | Honey Jar | |

  "English Muffins (vegan)" is under Pastries on the order site. Kids Book
  shows under both Merch and Retail there.
- **The domain** is at register.com (nameservers dns0xx.register.com). Its A
  record, 199.34.228.191, is Square.
- **Email:** the domain's MX records point to Google Workspace
  (aspmx.l.google.com). Any @flourhousebakery.com mailbox must keep working,
  so the MX records (and any SPF/DKIM TXT records) must not change.
- **Google Analytics:** the order site already sends to G-8YPWVHZ04H, the
  same property as www.

## Steps

### 1. Square: fill out the Newton menu on order.mikeandpattys.com (Seena)

In Square, open Items. For each item in the left column of the table above,
turn on **Newton** and the **order.mikeandpattys.com** site.

- Put the breads in a **Breads** category, or add them to Pastries.
- Decide whether Side Sriracha Ketchup should be sold at Newton.
- Check Newton's pickup hours and schedule in the order site's location
  settings. They're per location, so they should already match, but confirm.

Then run the parity check instead of comparing by eye -- it reads both Square
sites and lists what is still missing:

```
python3 tools/newton-parity.py
```

It exits 0 and prints ALL CLEAR when Newton sells nothing on
flourhousebakery.com that the main site lacks. **Until then step 2 must not
happen**, or those items become unorderable. As of 2026-12-03 it reports 9
missing: 4 breads, Box of Cookies, Honey Jar, Black Iced Tea, Iced Chai Latte
and Side Oh No sauce.

The site side is already prepared: `menu-rules.json` has a `Breads` section
(inert until the breads exist on the main site). One thing left to decide --
`Side Oh No sauce` will show as its own Sides line, while the other sauces
(Side House Mayo, Side Sriracha Ketchup) are in `hide`. Add it to `hide` too if
it should not be a menu line.

### 2. Code: point Newton at the order site (Claude, same day as step 3)

- `locations/_menu/menu-locations.json`: change Newton's `order_url` to
  `https://order.mikeandpattys.com/?location=LCTZGX9FFMH5Y`, and remove the
  TODO.
- `locations/newton/index.html`: update the Menu & Order button and remove the
  TODO comment.
- `site/content/about.json`: change the Flourhouse link to the Newton page.
- `site/build.py`: the pickup bar then reads Newton's times from the main
  site's id automatically. Remove the `www.flourhousebakery.com` entry once
  nothing points there.
- `locations/square-sections/header-bar.js`: drop the Flourhouse SHOP block
  and the host from the full-mode list. Newton stays in the order site's shop
  list.
- Rebuild, push, check the Newton page, the pickup bar and the shop list.

### 3. Wholesale page on www (Claude, can go first)

- New `/wholesale/` page. Its copy comes from the Flourhouse wholesale page,
  shortened, in the site's voice.
- A Netlify form like catering's: name, business, email, phone, what you
  need, how often. Submissions go through Netlify forms to the same inbox as
  catering. Find out which inbox the Square wholesale form sends to today, and
  use that one.
- Link it from the Newton page ("Wholesale bread & pastries"), the footer and
  the FAQ.
- Add `generate_lead` with `form_name: wholesale` on its thanks page, like
  catering's.

### 4. Domain: flourhousebakery.com redirects to the Newton page (Seena, Claude helps)

Do this only after steps 1–3 are live.

1. **Netlify:** add `flourhousebakery.com` and `www.flourhousebakery.com` as
   domain aliases on the www site. Claude adds the redirects to `_redirects`:
   - `https://flourhousebakery.com/*` and `https://www.flourhousebakery.com/*` → `/locations/newton/` (301)
   - `/wholesale` → `/wholesale/`
   - `/s/order*`, `/home`, `/` → `/locations/newton/`
2. **register.com:** change only the A record for the bare domain and the
   CNAME for www to the values Netlify gives. Leave the MX and TXT records
   alone. Netlify issues the SSL certificate once DNS resolves, usually within
   an hour.
3. **Square:** disconnect the domain from the Flourhouse site. Don't delete
   the site yet; keep it unpublished for a few weeks in case anything was
   missed. Before unpublishing, save the /s/stories blog posts if you want to
   keep them.
4. Check that old links land on the Newton page: Google results, Instagram
   bio, Google Business Profile.

### 5. Outside links (Seena)

- **Google Business Profile for Newton:** update the website and "Order"
  links to the Newton page and the order site.
- **Instagram:** update @flourhouse.bakery's bio link.
- **Printed QR codes:** check any that point at flourhousebakery.com. The
  redirect covers them, but look anyway.

### 6. Google Analytics (Seena, in GA admin)

Steps 1-4 done 2026-12-09 (Seena). Step 5 waits for the move.

Property G-8YPWVHZ04H (www, the locations site and the order site):

1. **Admin → Data streams → Configure tag settings → Configure your domains:**
   add mikeandpattys.com, locations.mikeandpattys.com,
   order.mikeandpattys.com, and mike-pattys-bow-market.square.site (Bow still
   orders on its own Square site). Leave out flourhousebakery.com once it only
   redirects.
2. **List unwanted referrals:** squareup.com, square.site, and
   app.squareup.com (gift card checkout).
3. **Admin → Events:** mark `generate_lead` as a key event. It fires for
   catering and contact, and for wholesale after step 3. It appears after the
   first real send.
4. **Custom definitions:** confirm `link_name` and `destination_url` are
   registered.
5. If the Flourhouse Square site had its own GA property, note its id and
   archive it after the move. Its history stays in that property.
