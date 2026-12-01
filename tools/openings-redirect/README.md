# openings.mikeandpattys.com redirect

Published from its own repo, `smav012/mp-openings-redirect`, because GitHub Pages
allows one custom domain per repo and `mike-and-pattys` now serves
`locations.mikeandpattys.com`. This folder is the source; copy changes across
by hand (they should be rare).

- Every path, including unknown ones via `404.html`, forwards to the same path on
  `locations.mikeandpattys.com` with the query string and hash intact, so the
  printed Charlestown QR (and its UTMs) keeps working.
- `square-sections/header-bar.js` is a stub that loads the real script from
  `locations.`, because the Square site's header code still points here.
- No GA tag: the destination page records the visit with the original UTMs.

Must stay **public** (free-plan Pages).
