# CLAUDE.md — mike-and-pattys monorepo

Seena's design and web work for Mike & Patty's (M&A Food Brands). Each folder
has its own notes; read them before working there.

**Start with `docs/OPEN-ITEMS.md`**: what's pending, and who it's waiting on.
It's in git so it follows Seena between machines; local memory doesn't.

- `locations/` — the live site at locations.mikeandpattys.com (opening pages +
  per-location menu pages). **Read `locations/CLAUDE.md`** (brand palette,
  fonts, Square constraints, GA, DNS). Was `openings/` on
  openings.mikeandpattys.com until 2026-12-01 (`docs/DOMAIN-SWITCH.md`).
- `site/` — **the live mikeandpattys.com** (Netlify: apex A `75.2.60.5`, www
  CNAME `mikeandpattys.netlify.app`; verified serving this build 2026-12-07).
  It left Square Online — older notes quoting the Square apex `199.34.228.171`
  are wrong. Jinja2 templates + data
  files; `python site/build.py` writes `site/dist/` (gitignored). Locations
  come from `locations/_menu/menu-locations.json`, so both sites share one
  source. Plan and decisions: `docs/SITE-PLAN.md` section 2.
  The menu is generated nightly from live Square (`site/sync_menu.py`) —
  never hand-edit `site/data/menu.json`; change `site/data/menu-rules.json`.
- `hotbox/` — Hot Box: the designed site at www.eathotbox.com (its own Netlify
  site, `base = "hotbox"`) plus `hotbox/static/square/header-bar.js`, which
  dresses the Square ordering site at order.eathotbox.com to match.
  **Read `hotbox/CLAUDE.md`** before touching that script: Square's DOM has
  several traps there that each cost a wrong conclusion, and its first-visit
  popup must not be suppressed (it is the only route to delivery).
  Its menu mirrors Square the same way M&P's does — `python hotbox/sync_menu.py`
  (`--check` to preview) writes `hotbox/data/menu.json`; never hand-edit that,
  change `hotbox/data/menu-rules.json`. Unlike M&P's it is **not** wired into
  `.github/workflows/menu-sync.yml` yet, so it only runs when someone runs it.
  Hot Box is a separate Square *site* (`322825820143721025`) that happens to
  share M&P Bow's location id, which is why it needs its own script.
- `tools/openings-redirect/` — source of `smav012/mp-openings-redirect`, which
  keeps openings.mikeandpattys.com forwarding to locations.
- `docs/MENUS.md` — Figma "Menus" file: masters, A-frames, the local plugin,
  gotchas. `docs/SITE-PLAN.md` — menu landing pages and the custom-site plan.
- `tools/figma-plugin/` — "M&P Screen Styles". Figma desktop loads it from
  wherever its `manifest.json` was imported; re-import from this folder.
- `brand/icons/` — location icon drafts (Lexington).

## Rules

- **Never add `Co-Authored-By: Claude` trailers, "Generated with Claude Code"
  lines, or session links** to commits or PRs. Commits carry Seena's name only.
  `.githooks/commit-msg` strips them as a backstop — enable it per clone with
  `git config core.hooksPath .githooks`.
- **Ask before `git commit` or `git push`** unless Seena has asked for it.
- **The repo must stay public.** GitHub Pages on the free plan does not serve
  private repos; going private 404s every printed QR link.
- **Never rename a location folder in `locations/`** — the paths are printed.
- Pages is deployed by `.github/workflows/pages.yml`, which serves `locations/`
  as the site root and leaves out anything starting with `_` or `.` and all
  Markdown. Unpublished sources belong in `_` folders (`locations/_menu/`).
- Design sources (`.ai`, `.psd`, `.fig`, …) and the big 2025/2026 asset folders
  stay out of git — everything committed is public.

## History

Created 2026-11-30 from `smav012/mikeandpattys_openings` (its tracked files
became `openings/`; that repo's history stays in the old repo).
