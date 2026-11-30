# CLAUDE.md — mike-and-pattys monorepo

Seena's design and web work for Mike & Patty's (M&A Food Brands). Each folder
has its own notes; read them before working there.

- `openings/` — the live site at openings.mikeandpattys.com. **Read
  `openings/CLAUDE.md`** (brand palette, fonts, Square constraints, GA, DNS).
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
- **Never rename a location folder in `openings/`** — the paths are printed.
- Pages is deployed by `.github/workflows/pages.yml`, which serves `openings/`
  as the site root and leaves out anything starting with `_` or `.` and all
  Markdown. Drafts belong in `openings/_drafts/`.
- Design sources (`.ai`, `.psd`, `.fig`, …) and the big 2025/2026 asset folders
  stay out of git — everything committed is public.

## History

Created 2026-11-30 from `smav012/mikeandpattys_openings` (its tracked files
became `openings/`; that repo's history stays in the old repo).
