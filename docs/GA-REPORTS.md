# GA: fix Unassigned, stop double counting, and build the comparisons

Written 2026-12-07 for property **M&A (G-8YPWVHZ04H)**, which holds M&P (www,
locations, order) and Hot Box. Everything here is in the GA4 or GTM UI;
nothing needs code. Do the sections in order: A and B change the numbers
everything else reads.

## Status, 2026-12-07 (built in GA by Claude)

Done:
- **Saved comparisons** (Admin → Data display → Comparisons; in every report
  under *Add comparison*): M&P website, M&P ordering, Locations pages,
  Hot Box website, Hot Box ordering (all Hostname exactly matches), and
  QR / Print (Session medium = `qr`). Seena's Dec 5 "Mike & Patty's" and
  "Hot Box" (Hostname contains) are still there for brand totals.
- **`generate_lead` is a key event.** Before this, only `purchase` was.
- **GA now loads only on the real domains** (commit 84ca1da). Netlify sets
  `URL` to the primary domain on deploy previews, so the build-time `live`
  flag never kept previews out. GA had hostnames `localhost`, `127.0.0.1`,
  `*.netlify.app`. Old preview rows stay in past data; filter Hostname to
  exclude `netlify.app` / `localhost` when that matters.
- **`order_click`** is now sent by the M&P site's own code on every
  `data-mp-link="order"` click. GA's "Create event" now only builds events
  from page views or form submits, so the rule below (F) isn't possible
  any more.

Left for Seena (GA's embedded tag panels wouldn't take Claude's input):
1. **Star `order_click`** under Admin → Events → Recent events once it shows
   up, about a day after real clicks.
2. **Hot Box double counting (A).** Confirmed: the M&P stream lists two Google
   tags ("Mike & Patty's" and "Hot Box"), and `hb_link_click` shows on 2
   streams. Hot Box order clicks stay as `hb_link_click`, `link_name` starts
   with `order_`. A GTM tag would be needed to also send `order_click`.
3. **Configure your domains** on the Mike & Patty's Google tag
   (Data streams → Mike & Patty's → Configure tag settings → Configure your
   domains). The existing `contains mike-pattys.square.site` rule doesn't
   match Bow's actual site, `mike-pattys-bow-market.square.site`. Change it
   to `contains square.site`, and add `contains eathotbox.com`. Ignore the
   suggested `*.netlify.app` domains.
4. **`email_signup`** hasn't fired in 28 days, so it can't be starred yet.
   Check that the Square signup form still submits normally.
5. Segments (E) weren't built; the saved comparisons cover brand vs. brand.
   An "Untitled exploration" from 10:37 AM on Dec 7 is in Explore. Delete it
   if it's not yours.

Built later on Dec 7:
- **Library → collection "M&A"**, published to all, so it shows in the
  Reports nav. Its topic "Websites" holds four custom detail reports:
  - **Pages by brand:** Pages and screens with Hostname as the default
    dimension. Switch to Page path to drill in.
  - **Leads:** Events filtered to `generate_lead`, by page path and hostname.
  - **QR scans:** Traffic acquisition filtered to Session medium `qr`, by
    source. Campaign is one dimension switch away.
  - **Outbound clicks:** Events filtered to names ending in `_link_click`,
    by link name and hostname.
- **Explore → "Ordering funnel"**: view_item_list → add_to_cart →
  begin_checkout → purchase, broken down by device. Last 28 days: 19K menu
  viewers, 21% add to cart, 91% of those start checkout, 82% of those buy.
  The big drop is menu to cart.
- **Explore → "QR scans by campaign"** (free form): rows are campaign and
  source; values are users, sessions and transactions; filtered to medium
  `qr`. In the last 28 days there were only 4 users and 27 sessions, so GA
  hides the rows for privacy until there's more traffic. Widen the date
  range, or use the older shared "Openings — QR code results".

## A. Hot Box is counted twice. Fix this first.

The published Hot Box container (`GTM-NLG2FVX8`, read 2026-12-07) has **two
Google tags**: one for `G-8YPWVHZ04H` and one for `G-84D1MBKFME`. Both are
streams of the *same* property, so every Hot Box page view, scroll and
session reaches the property twice. Hot Box traffic in any report is about
double what it really is. GA doesn't merge them: each tag keeps its own
session cookie.

In GTM, open container GTM-NLG2FVX8:

1. Under **Tags**, delete (or pause) the Google tag whose tag id is
   `G-8YPWVHZ04H`. Keep the `G-84D1MBKFME` one. That's the Hot Box stream.
2. Open the `hb_link_click` event tag and change its measurement id to
   `G-84D1MBKFME`. With the M&P tag gone, the event needs a destination tag
   on the page.
3. Submit and publish. Wait about 15 minutes. Then check that the published
   container lists only `G-84D1MBKFME` as a Google tag:
   `https://www.googletagmanager.com/gtm.js?id=GTM-NLG2FVX8`. Claude can
   read it and confirm.

Numbers before the fix stay doubled. When comparing over time, start Hot Box
date ranges after the publish date.

**G-MEJ4HMQ7WM (the old Hot Box property):** leave it as it is. Hot Box and
M&P sharing one property is fine, and it's what makes the comparisons below
possible. The old property keeps its history up to 2026-12-05 for anything
older.

## B. Unassigned: what it actually is (checked 2026-12-07)

Read in Traffic acquisition, last 28 days (Nov 9 – Dec 6, 2026):

- A custom group, **M&P Channel Group**, already exists, already has a
  **Print / QR** channel (27 sessions), and is **already the primary** group.
  So QR is *not* what's in Unassigned.
- **Unassigned is 281 sessions (0.8%), and 280 of them are source/medium
  `(not set)`.** Those sessions have 0 engaged sessions, but 66 purchases
  and $1,976 in revenue (1.8% of revenue).

`(not set)` isn't a channel-rule problem, so no rule in the channel group can
fix it. GA got events, here mostly Square's purchase and checkout events,
in a session with no `session_start` or `page_view` to say where the visitor
came from. Typical reasons: the order confirmation fires after the 30-minute
session timeout, or Square's checkout sends the event without our session
cookie. Square owns that tag, so the site code can't change it.

What's worth doing:

1. **Configure your domains** on each web stream (Admin → Data streams →
   stream → Configure tag settings): `mikeandpattys.com`, `eathotbox.com`,
   `square.site`, `squareup.com`. It costs nothing and can keep the session
   across the hop into checkout, where Square's tag reads the linker.
2. **List unwanted referrals** on the same page: `squareup.com`,
   `square.site`, so a return from checkout doesn't start a "referral"
   session.
3. **Accept the rest.** At 0.8% of sessions, it doesn't skew any comparison.
   The revenue is still counted in totals, just not credited to a channel.
   To see it, filter Session source / medium = `(not set)`.

## C. Comparisons: brand vs. brand, site vs. ordering

Comparisons are the quickest way to view data side by side. In any standard
report, click **Add comparison +** at the top, then **Create new**. Make
these four, which apply to every report:

| Name | Dimension | Match | Value |
|---|---|---|---|
| M&P site | Hostname | contains | `mikeandpattys.com` (then exclude `order.`) |
| M&P ordering | Hostname | exactly matches | `order.mikeandpattys.com` |
| Hot Box | Hostname | contains | `eathotbox.com` |
| QR / Print | Session medium | exactly matches | `qr` |

Use Hostname rather than Stream: it's on every event automatically, it isn't
affected by which stream a tag sends to, and it works on past data.

Comparisons last only for the session. For ones that stick, make each a
**Segment** in Explore (section E), or save a report with a filter (D).

## D. A reports collection of your own (Library)

**Reports → Library → Create new collection**, named **M&A**. Add these
reports. To make each one, open the report, click the pencil icon, add a
filter, then **Save as new report**.

1. **Traffic by brand:** Traffic acquisition, plus the Hostname comparison
   from C. Sessions, engaged sessions, key events by channel.
2. **Outbound clicks:** Events report filtered to `site_link_click`,
   `hb_link_click`, `menu_link_click` and `opening_link_click`, broken out by
   `link_name`. Shows what people click: order, directions, phone, loyalty,
   gift cards.
3. **Leads:** Events report filtered to `generate_lead`, broken out by
   `form_name` (catering, contact, wholesale, Hot Box contact).
4. **Email sign-ups:** `email_signup` by `form_location`. Check
   `form_location` is registered under Admin → Custom definitions; if it
   isn't, register it (it only counts from the day it's added).
5. **QR scans:** Traffic acquisition filtered to medium `qr`, broken out by
   Session source (aframe, poster) and campaign.
6. **Pages by brand:** Pages and screens, with Hostname as a second
   dimension.

Publish the collection so it appears in the left nav for everyone on the
property.

## E. Explorations (Explore tab) for the bigger questions

- **Free form: what people do on each site.** Rows: `link_name`. Columns:
  Hostname. Values: Event count. Filter: event name contains `link_click`.
  Shows which links each brand's visitors use.
- **Funnel: site visit to order.** Step 1: page_view on hostname contains
  `mikeandpattys.com`, not order. Step 2: `site_link_click` with `link_name`
  = `order`. Step 3: page_view on `order.mikeandpattys.com`. Make an open
  funnel with breakdown by Device category, and a Hot Box copy using
  `hb_link_click` and `link_name` starts with `order_`. The actual purchase
  happens inside Square, which GA doesn't see, so step 3 is as far as the
  data goes.
- **Path exploration:** start from a QR landing (Session medium = `qr`) to
  see where scanners go next.
- **Segments** (made inside an exploration, then reusable): *Hot Box visitors*
  (Hostname contains eathotbox), *M&P site visitors*, *Ordered-intent*
  (fired an order click), *QR scanners*.

## F. Key events (what counts as a result)

**Admin → Events.** Mark as key events:

- `generate_lead`, which may already be done.
- `email_signup`.
- **`order_click`**, made under **Admin → Events → Create event**, so it
  comes from existing data with no code:
  - event_name equals `site_link_click` AND `link_name` equals `order` → new
    event `order_click`
  - a second rule: event_name equals `hb_link_click` AND `link_name` starts
    with `order_` → `order_click`
  - then mark `order_click` as a key event.

  Every report then has a single "Order clicks" number per brand. It counts
  from the day it's created.

## G. Optional: one dashboard for people who don't use GA

GA's own reports don't share well. **Looker Studio** (free) connects to this
property and makes one page with the brand comparison, order clicks, leads
and QR scans that anyone can open. Claude can draft the layout. Building it
needs Seena's Google login.
