# Moving locations.mikeandpattys.com off GitHub Pages

**Status: drafted 2026-12-29, not executed.** `locations/netlify.toml` exists
but is inert — Netlify only reads it once a site is created with
`Base directory = locations`. GitHub Pages still serves the site today.

## Why

GitHub Pages is the only reason this repo has to stay public. Pages will not
serve a private repo on the Free plan, and `locations/` holds the paths
printed on QR posters, so going private today would 404 them.

Two ways out: **GitHub Pro ($4/month)**, which is cheaper and simpler, or
this — move the site to Netlify, where private repos are fine, and the repo
can go private at no extra cost.

The trade is build credits. After the 2026-12-19 outage that is not nothing,
but it is small: `locations/` changes rarely, and the ignore rule skips the
build when a push does not touch it.

## What the Netlify build does

Exactly what `.github/workflows/pages.yml` does today: copy `locations/` to
the site root, leaving out `_*`, `.*` and `*.md` (plus `CNAME` and
`netlify.toml`, which are build artefacts rather than content). Verified
2026-12-29 — all nine location folders land at the root, `_menu/` and
`_template/` stay unpublished, and `docs/` publishes empty because it holds
only Markdown.

## Cutover

Nothing here touches the apex `A` record or `MX`. **An MX mistake takes down
company email for all of M&A, not just a page.** Only the `locations` CNAME
changes.

1. **Netlify → Add new site → Import from Git**, same repo, set
   **Base directory = `locations`**. Leave build command and publish
   directory to `netlify.toml`.
2. Let it deploy and check the `*.netlify.app` URL **before touching DNS**.
   Walk the nine printed paths — `/charlestown/`, `/northborough/`,
   `/newton/`, `/bay-village/`, `/logan/`, `/lexington/`,
   `/jamaica-plain/`, `/bow-market/`, `/high-street/` — plus `/` and a
   deliberate 404.
3. **Netlify → Domain management**, add `locations.mikeandpattys.com`.
4. **IONOS**: repoint the `locations` CNAME from `smav012.github.io` to the
   new site's `*.netlify.app`. Touch nothing else in the zone.
5. Wait for DNS, confirm HTTPS is issued, re-walk the nine paths on the real
   domain, and scan one printed QR code with a phone.
6. **Only then**: delete `.github/workflows/pages.yml` and turn Pages off in
   the repo's Settings → Pages. Doing this before step 5 leaves no fallback.
7. The repo can now go private. Netlify keeps deploying — it authenticates
   through its GitHub app, which works on private repos.

## Rollback

Before step 6, rollback is just repointing the CNAME back to
`smav012.github.io`; Pages is still live and serving. After step 6 it means
restoring the workflow and re-enabling Pages, so treat step 6 as the point of
no easy return and leave a few days between it and step 5.

## Watch out

- **Never rename a location folder.** The paths are printed on walls.
- `locations/_menu/menu-locations.json` is shared with the main site, which
  has its own ignore rule for it. Editing that file will build both sites.
- The main site's `netlify.toml` is unaffected; this is a third site from the
  same repo, exactly like `hotbox/`.
