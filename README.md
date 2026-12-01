# Mike & Patty's

Design and web work for Mike & Patty's.

| Folder | What |
|---|---|
| `locations/` | locations.mikeandpattys.com — opening pages, per-location menu pages, Square embeds |
| `site/` | the new mikeandpattys.com (preview) — `python site/build.py` → `site/dist/` |
| `tools/openings-redirect/` | source of the openings.mikeandpattys.com → locations redirect repo |
| `docs/` | Working notes: Figma menu system (`MENUS.md`), landing pages + custom site plan (`SITE-PLAN.md`) |
| `tools/figma-plugin/` | "M&P Screen Styles" local Figma dev plugin |
| `brand/icons/` | Location icon drafts |

`locations/` deploys to GitHub Pages through `.github/workflows/pages.yml`.
This repository must stay **public** for Pages to work on the free plan.

After cloning, turn on the commit hook:

```
git config core.hooksPath .githooks
```
