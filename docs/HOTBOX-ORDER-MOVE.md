# Switch day: order.eathotbox.com

DNS checked live 2026-12-04. Same shape as M&P's move, with one difference
that matters: **Square currently serves `eathotbox.com` itself**, so this is a
cutover, not an addition.

## What is true right now

| Record | Value | Meaning |
|---|---|---|
| NS | `ns10xx.ui-dns.*` | **IONOS**, same registrar as mikeandpattys.com |
| `A` @ | `199.34.228.164` | Square Online — the live site |
| `www` | `199.34.228.164` | Square Online |
| `order` | *does not exist* | |
| `MX` @ | `aspmx.l.google.com` etc. | **Google Workspace — company email** |
| `TXT` @ | SPF + google-site-verification | Workspace |

**Do not touch MX or the TXT records.** An MX mistake takes down company
email, not just a page. Only `@`, `www` and the new `order` change.

The live precedent to copy, from M&P:

```
order.mikeandpattys.com   A      199.34.228.161        (Square)
mikeandpattys.com         A      75.2.60.5             (Netlify apex), 301s to www
www.mikeandpattys.com     CNAME  mikeandpattys.netlify.app
```

Use whatever IP/record **Square gives you for the Hot Box site** — Square's
address differs per site (M&P's order host is .161, Hot Box is on .164), so do
not copy the number above.

## No code changes are needed

Already pointing at the new host, so there is nothing to run on switch day:

- `hotbox/content/site.json` → `order_url` is `https://order.eathotbox.com/`
- `hotbox/static/_redirects` → the 106 product/shop/blog rules already target
  `https://order.eathotbox.com/...`

There is no Hot Box equivalent of `site/switch_order_host.py` because the
links were written pointing forward from the start.

## THE ONE THAT WILL CATCH YOU

`hotbox/build.py` decides **noindex and whether GTM loads at all** by
comparing Netlify's `URL` environment variable against:

```python
LIVE_URLS = {"https://www.eathotbox.com", "https://eathotbox.com"}
```

`URL` is set by Netlify to the site's **primary domain**. So if the primary
domain ends up as `eathotbox.netlify.app`, or as the apex while the site
serves www, the live site ships `<meta name="robots" content="noindex">` and
loads no analytics — silently, with no error.

**Set the primary domain to `www.eathotbox.com` in Netlify, then redeploy.**
Verify by viewing source on the live site: no `noindex`, and `GTM-NLG2FVX8`
present.

## Order of operations

Square and Netlify cannot both answer on `www.eathotbox.com`, so steps 2 and 3
go back to back. Do them late in the day, after service.

### 1. Before switch day: stage Netlify (no DNS change, nothing breaks)

- Connect the repo as a second Netlify site, base directory `hotbox`.
- Deploy and check it on its `*.netlify.app` URL: every page, the gift card
  frame, both forms.
- Expect `noindex` here. That is the gate working.

### 2. Square: move the store to the subdomain

In the Hot Box Square site → Settings → Domains, connect
`order.eathotbox.com` and make it the site's domain. Square will name the DNS
record it wants.

At IONOS, add that record for host `order`. **Leave `@`, `www`, MX and TXT
alone at this point** — the live site keeps working off `www` while Square
issues the certificate for `order`.

Wait for `https://order.eathotbox.com/` to serve the store over HTTPS, then
check a deep link too — `/product/roni-pizza/48` and `/shop/drinks/53` — because
the whole redirect file depends on those paths surviving the move.

```bash
dig +short order.eathotbox.com
curl -sI https://order.eathotbox.com/product/roni-pizza/48 | head -1
```

### 3. DNS: hand www and the apex to Netlify

At IONOS, change **only** these two:

- `www` → `CNAME` to your Netlify site's `*.netlify.app` hostname
- `@` → `A` `75.2.60.5` (Netlify's apex load balancer)

IONOS will not let you CNAME an apex, which is why the apex is an A record.
It 301s to www, same as mikeandpattys.com does.

### 4. Netlify: domains and HTTPS

Add `www.eathotbox.com` and `eathotbox.com`, set **www as primary**, let
Netlify issue the certificate, then force HTTPS. Redeploy so `URL` is picked
up — see the warning above.

### 5. Verify

- `https://www.eathotbox.com/` → the new site, **no `noindex`**, GTM present.
- `https://eathotbox.com/` → 301 to www.
- Old URLs land where they should:

```bash
for p in /about-us /faq /south-shore-bar-pizza /gift-card /s/order /product/roni-pizza/48 /shop/drinks/53 /s/stories; do
  printf "%-28s %s\n" "$p" "$(curl -s -o /dev/null -w '%{http_code} -> %{redirect_url}' https://www.eathotbox.com$p)"
done
```

- Order now, Directions and the phone link all work on a phone.
- Submit the contact form → lands on `/thanks/contact/`, and the submission
  appears in Netlify → Forms.

### 6. Afterwards

- **Square's analytics field on the order host** should still read
  `GTM-NLG2FVX8`. Check it survived the domain move.
- **Add `order.eathotbox.com` to GA4 cross-domain** on the Hot Box stream, or
  the hop from site to checkout starts a new session from a referral and every
  order looks like it came from your own website.
- Update this file's status line and `docs/OPEN-ITEMS.md`.

## Rolling back

Point `@` and `www` back to Square's `199.34.228.164` and set the Square site's
domain back to `eathotbox.com`. `order.` can stay; it costs nothing. Nothing
printed depends on these paths, so a rollback is cheap — unlike the M&P
location folders.
