# Site copy (edited in Pages CMS)

These JSON files hold the copy the team can edit without touching code. The
fields are described in `.pages.yml` at the repo root. `site/build.py`
(`load_content`) reads them and hands the templates what they expect.

| File | Page |
|---|---|
| `faq.json` | /faq/ |
| `catering.json` | /catering/: the items on the request form and the catering FAQ |
| `rewards.json` | /rewards/ |
| `reviews.json` | Home page reviews |
| `press.json` | /press/ |
| `about.json` | /about/ |

Not here: settings (analytics, Square links, contact addresses) in
`site/data/site.json`; locations in `locations/_menu/menu-locations.json` (also
builds the QR pages); the menu, synced nightly from Square.

## Editing

1. Go to https://app.pagescms.org and sign in with GitHub.
2. Open `smav012/mike-and-pattys` (branch `main`).
3. Pick a page in the sidebar, edit, **Save**. Each save is a commit; Netlify
   rebuilds and it's live in about a minute. Anything can be undone from the
   repo history.

Notes:
- Leaving a link's text or address empty hides that link.
- FAQ links: a page like `/menu/`, a full `https://` address, or `order` for
  the online ordering page.
- Catering item names appear as-is in the request email, so keep them
  matching the Square names.

## Access

Editors need a free GitHub account with write access to the repo (GitHub →
repo → Settings → Collaborators → Add people). The repo is public, so edits
are visible in its history; that's fine for website copy.

## Sources

- FAQ: mikeandpattys.com/faq and the home page FAQ (2026-12-01). Copied as
  written except: Lexington and Logan added to the locations answer, "click
  here" made a link, "Your Tiny Sandwich Shop" dropped from the history answer.
- Catering FAQ: Square draft page mikeandpattys.com/catering-1 (2026-12-02),
  as written except the dietary answer and the email answers.
- Catering items: Square's Catering-1 page.
- Rewards: mikeandpattys.com/loyalty-program (2026-12-01).
- Reviews: Google reviews widget on mikeandpattys.com/about (2026-12-01),
  trimmed, not reworded.
