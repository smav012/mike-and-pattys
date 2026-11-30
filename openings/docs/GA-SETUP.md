# Connecting the opening pages to Google Analytics

## The property you're plugging into

Your live site already reports to **`G-8YPWVHZ04H`**. It's set in Square Online's own analytics field (`trackers.googleAnalyticsID`), which is why Square injects the gtag snippet for you on every page of mikeandpattys.com.

That ID is now hardcoded in the template, so there's no per-location GA token to fill in. Use the same property for the opening pages rather than making a new one — otherwise a scan→browse→order journey gets chopped into two unrelated sessions in two places, and you lose the ability to see that the poster produced an order.

---

## 1. UTMs go on the QR redirect, not the page

The QR points at a redirect you control. **Put the UTMs on the redirect's destination**, so the landing page URL that finally loads carries them:

```
https://openings.mikeandpattys.com/charlestown/?utm_source=poster&utm_medium=qr&utm_campaign=charlestown_opening
https://openings.mikeandpattys.com/northborough/?utm_source=poster&utm_medium=qr&utm_campaign=northborough_opening
```

| Param | Value | Why |
|---|---|---|
| `utm_source` | `poster` | the physical medium |
| `utm_medium` | `qr` | keeps every scan-driven session separable from web traffic |
| `utm_campaign` | `charlestown_opening` | one campaign per opening — this is your comparison axis across locations |
| `utm_content` | *recommended for Northborough* | that store has THREE sign surfaces — one drive-thru panel and two front windows. A distinct QR per surface (`drive_thru`, `window_left`, `window_right`) is the only way to learn which one people actually scan, and it costs nothing but separate codes at print time |
| `utm_content` | *otherwise optional* | only if you print more than one poster variant or placement (`window`, `sandwich_board`, `flyer`) and want them told apart — that means a distinct QR per variant |

Two rules that matter more than they look:

- **Use a 301/302 redirect, not an HTML meta-refresh or a JS redirect.** A real HTTP redirect preserves the query string and passes no referrer of its own. A meta-refresh can make GA attribute the session to the redirect host instead of the poster.
- **Lowercase everything, and keep the exact spelling in a list somewhere.** GA4 treats `QR` and `qr` as two different mediums, and there's no merging them after the fact.

If you use a link shortener as the redirect, check it forwards the full query string — some strip it. Safest is to bake the UTMs into the shortener's own destination URL, which is what the table above does.


### `utm_medium=qr` will show as "Unassigned" until you add a channel rule

GA4's default channel grouping matches a fixed set of mediums — `cpc`, `email`, `referral`, `affiliate`, `sms`, `organic` and so on. **`qr` matches none of them**, so poster scans land in **Unassigned** in Traffic acquisition.

Do not "fix" this by changing the medium to one GA already recognises (`referral`, say). That would misreport print traffic as web traffic and contaminate a real channel.

Fix it with a rule instead: **Admin → Data display → Channel groups → Create new channel group** (or copy the default), add a channel named **QR / Print** with the condition `Session medium exactly matches qr`, and order it above Unassigned.

Poster traffic then gets its own line, separate from web, which is the comparison worth showing anyone. Unlike custom dimensions, channel-group changes apply retroactively in most reports — so this can be done after data has already collected.

**Diagnosing other Unassigned traffic:** in Traffic acquisition, add **Session source / medium** as a secondary dimension and filter to Unassigned. Usual causes are a `utm_source` with no `utm_medium` (GA needs both to classify), legacy custom mediums from older campaigns, hand-offs from the Square ordering flow, and consent-mode modeled sessions.

---

## 2. Register the custom dimensions (nothing works without this)

The page fires this on every outbound link:

```js
gtag('event', 'opening_link_click', {
  link_name: 'loyalty',
  destination_url: 'https://…',
  opening_location: 'charlestown'
});
```

GA4 collects those params immediately but **will not show them in any report** until they're registered. In GA4: **Admin → Data display → Custom definitions → Create custom dimension**, three times:

| Dimension name | Scope | Event parameter |
|---|---|---|
| Link name | Event | `link_name` |
| Destination URL | Event | `destination_url` |
| Opening location | Event | `opening_location` |

Caveats worth knowing up front:
- Registration is **not retroactive**. Data collected before you create the dimension stays invisible. Do this before the posters go up.
- There's a cap of 50 event-scoped custom dimensions per property. You're nowhere near it, but they can't be deleted, only archived.
- They take up to 24 hours to start populating reports even after registration.

### Why the event isn't just called `click`

I renamed it from what I first built. GA4 Enhanced Measurement already auto-fires a reserved event named `click` for outbound links, and it already reserves the parameter `link_id` to mean *the anchor's HTML id attribute*. Firing our own `click` with our own `link_id` would have blended two different meanings into one report column. `opening_link_click` with distinct param names keeps them cleanly separated — and you still get GA4's automatic outbound tracking underneath as a cross-check.

---

## 3. Cross-domain measurement — the one that will actually bite

Verified against the live properties on 2026-09-02 by checking which domains actually serve the tag.

### Configure your domains

**Admin → Data collection and modification → Data streams → [web stream] → Configure tag settings → Configure your domains.**

Only two domains run `G-8YPWVHZ04H`, and only these belong here:

```
mikeandpattys.com
mike-pattys.square.site
```

**Do not add `profile.squareup.com`** (the loyalty destination), and don't add Instagram, Google Maps, Workstream or Toast either. Cross-domain measurement works by passing a linker parameter between two sites that *both* run your tag. A domain you cannot tag — anything Square, Google or a third party owns — gains nothing from being listed. It is not harmful, just inert, and it makes the config misleading to whoever reads it next.

### List unwanted referrals

Same screen. This is the setting that actually protects poster attribution: it stops a visitor returning from one of these hosts being recorded as a *referral*, which would otherwise start a fresh session and overwrite `poster / qr`.

```
mikeandpattys.com
squareup.com
square.site
toasttab.com
workstream.us
```

### What this means for measurement

- **Loyalty enrollment cannot be measured in GA.** Square Profile is not taggable, so the last thing GA can see is the click leaving the page — the `opening_link_click` event with `link_name = loyalty`. Use that as the conversion proxy; real enrollment numbers live in Square's loyalty reporting.
- **`mike-pattys-bow-market.square.site` carries no GA tag at all.** Somerville ordering traffic disappears at that hop. Unrelated to the opening pages, but it's a live gap in the site's analytics.

## 4. If you host on Square

Verified against the live FAQ embed on 2026-09-02, so this is measured, not assumed:

- A Square custom-code embed renders in an iframe that is **same-origin** and carries **no `sandbox` attribute** — it reports its own `location.href` as the parent page URL.
- `gtag` is **undefined inside** that iframe.
- `parent.gtag` and `top.gtag` are both **`function`** and fully callable from inside it.

So Square hosting tracks fine. The template now resolves gtag by walking `window → top → parent`, which means the identical file works standalone on GitHub Pages *and* pasted into a Square embed with no edits.

**One edit is still required when pasting into Square.** Square already injects gtag for `G-8YPWVHZ04H` on every page. Delete these two lines from the `<head>` or you double-count every pageview:

```html
<script async src="https://www.googletagmanager.com/gtag/js?id=G-8YPWVHZ04H"></script>
<script> … gtag('config', 'G-8YPWVHZ04H'); </script>
```

Keep the tracking script at the bottom of the file — it only *calls* gtag, and now finds the parent's copy.

Two Square-specific layout notes when you paste:
- The sitewide injected rule `.custom-code-container { margin-top: -2em; }` will pull the block up. Compensate in the block's own padding rather than fighting it.
- Fonts must stay declared inside the block. The embed does not inherit them, which is why both `@font-face` rules are in the file already.

**The upside of hosting on Square:** cross-domain measurement (§3) gets much simpler, since the page is on `mikeandpattys.com` alongside everything it links to. You'd still want the Square ordering domain listed, but the subdomain hop disappears entirely.

## 5. Verifying before the posters print

**GA4 DebugView** (Admin → DebugView) is the only way to confirm this actually works; standard reports lag 24–48h and will make you think it's broken.

To make your own visit show up there, either install the **Google Analytics Debugger** Chrome extension and toggle it on, or temporarily add `debug_mode: true` to the config call while testing:

```js
gtag('config', 'G-8YPWVHZ04H', { debug_mode: true });
```

Remove that before the page goes live — debug traffic is excluded from normal reports, so leaving it in means the real scans never land.

Checklist:
1. Load the full UTM'd URL. DebugView shows `page_view` with `session_source = poster`, `session_medium = qr`.
2. Click each card. Each should throw one `opening_link_click`, and clicking it in DebugView should show `link_name`, `destination_url`, `opening_location` on the event.
3. Follow a link through to the Square order page and confirm DebugView shows the **same session continuing**, not a fresh one. If a new session starts, step 3's cross-domain config isn't right yet.
4. Scan the actual printed QR with a real phone and confirm the UTMs survive the redirect. Print proofs lie; phones don't.

---

## 6. Reading it afterwards

You can hand these to **GA's Advisor** (the "Ask a question / generate a report" assistant in GA4) instead of building the Explores by hand. Paste one prompt at a time as a single message — Advisor handles one report per request and gets vague if you stack them.

Advisor cannot create custom dimensions, only use them. Register `link_name`, `destination_url` and `opening_location` first (§2) and give them a few hours to populate, or Advisor will report the fields don't exist.

### Prompt 1 — what scanners actually wanted

> Create a Free-form exploration named "Openings — What Scanners Clicked".
> Date range: last 90 days.
> Apply a filter where Event name exactly matches `opening_link_click`.
> Rows: the custom dimension "Opening location" (event parameter `opening_location`), with "Link name" (event parameter `link_name`) nested underneath it.
> Columns: Session campaign.
> Values: Event count and Total users.
> Sort by Event count, descending. Display as a table.

This is the core report: per location, which of the five destinations people chose.

### Prompt 2 — scan volume and attribution

> Create a Free-form exploration named "Openings — QR Scans".
> Date range: last 90 days.
> Apply a filter where Page path contains `/charlestown/`.
> Rows: Session campaign, then Session source / medium nested underneath.
> Values: Sessions, Total users and Views.
> Sort by Sessions, descending. Display as a table.

Sessions with source/medium `poster / qr` are your scans. Anything else reaching these pages arrived by a route you didn't print — worth knowing on its own.

### Prompt 3 — scan-to-rewards funnel

> Create a Funnel exploration named "Openings — Scan to Rewards".
> Date range: last 90 days.
> Step 1: event `page_view` where Page path contains `/charlestown/`.
> Step 2: event `opening_link_click` where the event parameter `link_name` equals `loyalty`.
> Make it an open funnel, and break it down by Session campaign.

The single number worth reporting to Mike G: of everyone who scanned the poster, what share went for rewards. Remember the funnel necessarily ends at the click — Square Profile can't be tagged, so actual enrollments come from Square's loyalty reporting (§3).

### If you'd rather build it by hand

**Explore → Free form**, then:

- **Dimensions:** Session campaign (built-in, no setup), Link name, Opening location
- **Metrics:** Event count, Total users, Sessions
- **Filter:** `Event name` exactly matches `opening_link_click`

With only Charlestown live, Session campaign and Opening location are both single-value columns and add nothing — Link name alone is the useful report. They start earning their place at the second opening, which is why §2 says register them now regardless.

### Sanity-check whatever Advisor builds

It is reliable at layout and unreliable at filters. Before trusting a number, confirm the event filter is actually applied — an unfiltered table silently counts every event in the property and will make the page look far more successful than it is.
