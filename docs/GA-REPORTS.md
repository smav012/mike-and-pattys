# GA: fix Unassigned, stop double counting, and build the comparisons

Written 2026-12-07 for property **M&A (G-8YPWVHZ04H)**, which holds M&P (www,
locations, order) and Hot Box. Everything here is in the GA4 or GTM UI;
nothing needs code. Do the sections in order: A and B change the numbers
everything else reads.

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

## B. Unassigned: what feeds it and how to stop it

"Unassigned" means GA got a session whose source/medium matches none of its
default channel rules. Three things here cause it.

1. **QR scans (`utm_medium=qr`).** Every A-frame and poster uses it: 35 links,
   with `utm_source=aframe` or `poster`. GA has no default channel for `qr`.
   If a "QR / Print" channel group was already made and Unassigned is still
   growing, the likely reason is that **standard reports still use the
   Default channel group**. A custom group only takes over once it's primary.
   - **Admin → Data display → Channel groups.** Create a group (or copy the
     default) called **M&A channels**. Add **QR / Print**: Session medium
     *exactly matches* `qr`. Drag it **above** Unassigned.
   - Then use the ⋮ menu on that group to **Set as primary channel group**.
     Primary means it's the one standard reports use. It also applies to past
     data.
2. **The Square checkout hop.** Ordering goes through squareup.com and
   app.squareup.com (gift cards). Coming back starts a new session from
   "squareup.com / referral", or loses its source. Bow's site
   (`mike-pattys-bow-market.square.site`) also had no tag until today, and
   now reports to this property.
   - **Admin → Data streams → (www stream) → Configure tag settings →
     Configure your domains:** add `mikeandpattys.com`, `eathotbox.com` and
     `square.site`. Bow's site and the eathotbox.com ordering pages then pass
     the visitor along instead of starting a new session. (A subdomain such
     as order.* is already covered by its parent domain.)
   - **Same page → List unwanted referrals:** add `squareup.com` and
     `square.site`.
   - Do both on the **Hot Box stream** (G-84D1MBKFME) too. These settings are
     per stream.
3. **Whatever is left:** in **Reports → Acquisition → Traffic acquisition**,
   filter Session primary channel group = Unassigned. Then add **Session
   source / medium** as a second dimension. Each row names its own cause:
   - `(not set)`: a session with no page_view. Usually an event that fired
     after a 30-minute timeout. A small number of these is normal.
   - A source with no medium: a tagged link missing `utm_medium`. Fix the
     link.
   - Anything else: add a rule for it in the M&A channels group.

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
