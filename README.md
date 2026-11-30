# Mike & Patty's

Design and web work for Mike & Patty's.

| Folder | What |
|---|---|
| `openings/` | openings.mikeandpattys.com — opening-soon pages, Square embeds, menu landing-page drafts |
| `docs/` | Working notes: Figma menu system (`MENUS.md`), landing pages + custom site plan (`SITE-PLAN.md`) |
| `tools/figma-plugin/` | "M&P Screen Styles" local Figma dev plugin |
| `brand/icons/` | Location icon drafts |

`openings/` deploys to GitHub Pages through `.github/workflows/pages.yml`.
This repository must stay **public** for Pages to work on the free plan.

After cloning, turn on the commit hook:

```
git config core.hooksPath .githooks
```
