# Hot Box analytics — what exists, and how to finish it

Checked against the live sites and DNS on 2026-12-04.

## What is actually running (the whole M&A estate)

| Host | Square's analytics field | Reports to |
|---|---|---|
| www.eathotbox.com | `GTM-NLG2FVX8` | `G-MEJ4HMQ7WM` (the old "Hot Box" property) and, once the second destination is added, `G-84D1MBKFME` (the Hot Box stream on the M&A property) |
| order.mikeandpattys.com | `G-8YPWVHZ04H` | the main M&P property |
| www.mikeandpattys.com | — | `G-8YPWVHZ04H` |
| www.flourhousebakery.com | `G-M6NVLRF5HN` | **its own property**, not the M&P one |
| mike-pattys-bow-market.square.site | *empty* | **nothing — a real gap** |

Two things worth stating plainly, because both are easy to get backwards:

**Hot Box IS collecting.** The page source shows only `GTM-NLG2FVX8`, because
a GTM container resolves its destinations on Google's side rather than in the
HTML. The container already holds a Google tag whose destination is
`G-MEJ4HMQ7WM`, so pageviews are landing in the Hot Box property today. The
new site loads the same container on live builds, so it inherits that.

**order.mikeandpattys.com IS on GA.** Its Square analytics field carries
`G-8YPWVHZ04H`, the same property as www. If it looks absent in GA4, that is
because you are looking at the **Data streams** list: a subdomain does not get
its own stream, it shares the www stream's measurement id. That is the correct
setup, not an omission — and it is what keeps a session alive across the hop
from the site to checkout. Nothing to add.

## What is missing

Pageviews are not the same as measurement. What the Hot Box property does
**not** have yet is the behaviour the new site already reports:

- `hb_link_click` — every outbound click: Order now, Directions, the phone
  number, Instagram, gift cards, the sister brands.
- `generate_lead` — a contact or newsletter send.

The site pushes both to `dataLayer` already (verified firing). They are inert
until the container has tags for them, and unreportable until the parameters
are registered.

**Custom dimensions are per-property.** `link_name` and `destination_url` are
registered on `G-8YPWVHZ04H` from the opening pages, so under the decision
below they come for free and only `form_name` is new. They are *not* on
`G-MEJ4HMQ7WM` — if you ever want these events reportable in the old property
too, register all three there as well. Registration is **not retroactive**: a
parameter arriving before it is registered is collected but unreportable for
those days, so finish this before launch.

## Steps (all in the Google UI — none of this is code)

### 1. GTM: variables for the event parameters

Container `GTM-NLG2FVX8` → Variables → New → **Data Layer Variable**:

| Variable name | Data layer key |
|---|---|
| `dlv - link_name` | `link_name` |
| `dlv - destination_url` | `destination_url` |
| `dlv - form_name` | `form_name` |

### 2. GTM: triggers and event tags

Two **Custom Event** triggers matching exactly what the site pushes:

| Trigger | Event name |
|---|---|
| Outbound click | `hb_link_click` |
| Form sent | `generate_lead` |

Then a **GA4 Event** tag on each. Point them at the Google tag's
destinations, so they follow both properties:

- `hb_link_click` → parameters `link_name`, `destination_url`
- `generate_lead` → parameter `form_name`

`hb_link_click` is deliberately **not** called `click`: GA4 Enhanced
Measurement already auto-fires a reserved `click` for outbound links and
reserves `link_id` for an anchor's id attribute. Same reasoning as
`opening_link_click` on the opening pages.

Publish the container.

### 3. GA4 (Hot Box property): register the parameters

Admin → Custom definitions → Custom dimensions. Add all three as
**event-scoped**: `link_name`, `destination_url`, `form_name`.

### 4. GA4 (Hot Box property): cross-domain and key event

- Admin → Data streams → the Hot Box stream → Configure tag settings →
  Configure your domains: add `eathotbox.com` **and**
  `order.eathotbox.com`. Without this the hop to ordering starts a new session
  from a referral, and every order looks like it came from your own site.
- Admin → Events → mark `generate_lead` as a key event. It is GA's own
  recommended name for a form send, which is why the site uses it.

### 5. Verify

GTM Preview on the site: load a page (Google tag fires), click Order now
(`hb_link_click`, `link_name: order_header`), send the contact form (lands on
`/thanks/contact/`, fires `generate_lead` with `form_name: contact`). Then
GA4 **Realtime** — the only check that proves data arrived rather than merely
left.

## The decision: a stream on G-8YPWVHZ04H (Seena, 2026-12-04)

Hot Box becomes a **data stream on the M&A property** rather than keeping its
own. That gives one view of the business, which matters here more than usual:
Hot Box and M&P Bow are literally the same Square location record
(`L53XBTN4HEKNC`) under the same merchant, so "how did Bow do this month" is
otherwise unanswerable from a single property.

### Before you switch the destination, read this

**`G-MEJ4HMQ7WM` already exists and is already collecting.** Whatever Hot Box
history is in there — the site has been live since 2023 — **stays there**.
GA4 cannot merge properties, and there is no export to move it across after
the fact. Point the container at the new stream alone and that history is
stranded: still readable in the old property, never joined to the new one.

**So do not replace the destination — add to it.** A Google tag takes more
than one. Keep `G-MEJ4HMQ7WM` and add the new M&A stream's measurement id
alongside it:

- the old property keeps working, so history stays queryable in place;
- from today forward everything also lands in `G-8YPWVHZ04H`;
- nothing is migrated, so nothing can be lost in the migrating.

The cost is that Hot Box traffic is counted in two properties. That is normal,
it is what dual destinations are for, and it is cheap next to throwing away
two years of history. Retire `G-MEJ4HMQ7WM` later if you ever want to, once
the new stream has enough history to stand on its own.

### Steps

1. **GA4 → Admin → Data streams** on `G-8YPWVHZ04H` → Add stream → Web →
   `https://www.eathotbox.com`, name it "Hot Box". **Done 2026-12-04 — the
   stream's measurement id is `G-84D1MBKFME`.**
2. **GTM → the existing Google tag** → add `G-84D1MBKFME` as a **second
   destination**. Leave `G-MEJ4HMQ7WM` in place.
3. Then the event tags, dimensions and cross-domain below — but note the
   dimensions have to be registered **on `G-8YPWVHZ04H`**, and `link_name` and
   `destination_url` are **already there** from the opening pages. Only
   `form_name` is new. That is the payoff for this choice.

## Two things that will bite

- **`order.eathotbox.com` does not exist yet** (no DNS, 2026-12-04). Every
  Order button and all 106 product/shop/blog redirects in
  `hotbox/static/_redirects` 404 until the Square host moves, so there is no
  outbound-click data to measure either. `site/switch_order_host.py` is the
  precedent for that move.
- **Bow Market's own Square site carries no tag at all.** Its analytics field
  is empty, so `mike-pattys-bow-market.square.site` is invisible in every
  property. One paste fixes it — decide which property it belongs to first.

## The ids, in one place

| Id | What it is |
|---|---|
| `GTM-NLG2FVX8` | the GTM container, in Square's analytics field and in `hotbox/templates/base.html` |
| `G-84D1MBKFME` | the **Hot Box data stream on `G-8YPWVHZ04H`** — created 2026-12-04, the one to add as a second destination |
| `G-MEJ4HMQ7WM` | the old standalone "Hot Box" property. Keep it: it holds the history, and GA4 cannot merge properties |
| `G-8YPWVHZ04H` | the M&A property — www, order., locations., and now Hot Box |
| `G-M6NVLRF5HN` | flourhousebakery.com, still its own property |
| `GTM-57KJQVBM` | an M&P GTM container. **NOT installed, deliberately — see below** |

## The M&P container is on hold

`GTM-57KJQVBM` exists but has not been added to mikeandpattys.com, because
pasting it in as-is would double-count every pageview.

www.mikeandpattys.com does **not** use GTM. `site/templates/base.html` loads
gtag.js directly and calls `gtag('config', 'G-8YPWVHZ04H')`, and its events
(`site_link_click`, `email_signup`) are fired through `window.gtag`. Add a
container that also has `G-8YPWVHZ04H` as a destination and the property
receives each pageview twice — from the gtag config and from the container's
Google tag. It is silent, it looks like a traffic increase, and it
contaminates the history you are comparing against.

Two honest ways forward:

1. **Leave it.** M&P already has working measurement and registered custom
   dimensions. The container adds nothing today. This is the recommendation.
2. **Migrate M&P to GTM properly**, in one change, never half of it:
   - remove the gtag.js loader and the `gtag('config', ...)` call from
     `site/templates/base.html`;
   - add `GTM-57KJQVBM` in their place;
   - convert `site_link_click` and `email_signup` from `window.gtag('event',
     ...)` to `dataLayer.push({event: ...})`, the same shape Hot Box uses;
   - rebuild those two events as Custom Event triggers and GA4 Event tags in
     the container, pointed at `G-8YPWVHZ04H`.

   The upside is both brands measured the same way, and tag changes stop
   needing a deploy. The risk is the window where the old loader is gone and
   the container is not published yet — during which M&P records nothing.

Do not do half of option 2. A container plus a surviving gtag config is the
double-count above.

`G-84D1MBKFME` does **not** go in the page. It is a destination on the
container's Google tag — the page keeps loading only `GTM-NLG2FVX8`. Adding a
`gtag.js` loader for it would double-count pageviews.
