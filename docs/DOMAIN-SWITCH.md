# Domain switch: openings. → locations.mikeandpattys.com

Status: **switched 2026-12-01 ~11:52.** locations.mikeandpattys.com is the
live site (HTTPS enforced); openings.mikeandpattys.com is served by
`smav012/mp-openings-redirect` and forwards every path with its query string.
Certificates came through in under a minute. Only step 5 (Square tag) is left.

## Why

The site now holds the opening pages *and* a menu/rewards page per location
(the A-frame QR target), so it gets a name that fits both. Printed paths stay
the same; only the host changes. The Charlestown poster is printed with
`openings.mikeandpattys.com/charlestown/?utm_…`, so openings.* has to keep
forwarding, with the query string, for as long as those posters are up.
Northborough's poster has not been printed.

## The pieces

| Piece | Where | State |
|---|---|---|
| Site, folder renamed `openings/` → `locations/`, menu pages at `/<slug>/`, GA on menu pages | branch `locations-domain` in `smav012/mike-and-pattys` | live |
| Redirect site for openings.* | `smav012/mp-openings-redirect` (source in `tools/openings-redirect/`), Pages on, custom domain openings.mikeandpattys.com | live |
| DNS `CNAME locations → smav012.github.io` | IONOS | added 2026-12-01 |

GitHub Pages allows one custom domain per repo, which is why the redirect is
its own repo.

The Square site (mikeandpattys.com) loads
`https://openings.mikeandpattys.com/square-sections/header-bar.js` from its
custom header code. A redirect can't forward a script, so the redirect repo
serves a stub at that path that loads the real file from locations.*. After
the switch, change the Square tag to `locations.` and the stub goes idle.

## Steps

0. **IONOS** (Seena or whoever has the login): add `CNAME` host `locations`,
   value `smav012.github.io`. Touch nothing else — `@` A record is the Square
   site and MX is company email. Check it with
   `nslookup -type=CNAME locations.mikeandpattys.com`.
1. **Merge** `locations-domain` into `main` and push. The workflow deploys the
   renamed folder; openings.* keeps serving it (paths unchanged), so nothing
   breaks yet. Check `https://openings.mikeandpattys.com/charlestown/`.
2. **Late in the day**, move the domain, back to back:
   ```
   gh api -X PUT repos/smav012/mike-and-pattys/pages -f cname=locations.mikeandpattys.com
   gh api -X PUT repos/smav012/mp-openings-redirect/pages -f cname=openings.mikeandpattys.com
   ```
   (The monorepo deploys through Actions, so its custom domain comes from the
   API/settings, not the `CNAME` file. The file is kept for reference.)
3. **HTTPS.** GitHub issues certificates for both hosts — minutes, up to about
   an hour. A Charlestown scan can show a certificate warning in that window.
   Poll `gh api repos/smav012/<repo>/pages --jq .https_certificate.state`
   until `approved`, then on each repo:
   ```
   gh api -X PUT repos/smav012/<repo>/pages -F https_enforced=true
   ```
4. **Verify** on a phone:
   - `https://openings.mikeandpattys.com/charlestown/?utm_source=poster&utm_medium=qr&utm_campaign=charlestown_opening`
     lands on `locations.…/charlestown/` **with the UTMs** (GA Realtime shows
     source `poster`).
   - mikeandpattys.com still gets the scroll-up header bar.
   - Each `locations.…/<slug>/` menu page loads.
5. **Square:** Website settings → Tracking tools → custom header code →
   change `openings.` to `locations.` in the header-bar script tag.
6. Update `locations/CLAUDE.md` (Hosting/DNS sections still describe openings),
   the memory notes, and this file's status line.

## Rolling back

Swap the two `cname` calls back (redirect repo first: set its cname to empty
with `-f cname=`, then the monorepo to `openings.mikeandpattys.com`). Paths
never changed, so every printed link works again once its cert is back.
