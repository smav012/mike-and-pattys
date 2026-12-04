"""Build eathotbox.com into hotbox/dist.

    python build.py

Deliberately its own build, not an import of site/build.py: that one is wired
to M&P's locations, catering, rewards and loyalty, and Hot Box is one counter
with five menu sections. The two sites share the LAYOUT SYSTEM -- the grid, the
spacing scale, the square corners, the band rhythm -- not the code and not the
display face. See hotbox/static/css/site.css for the colour rules.

    content/site.json      all copy, one file. Marked DRAFT; grep UNCONFIRMED.
    data/menu.json         written by sync_menu.py from Square. Never by hand.
    data/menu-rules.json   how Square's categories become page sections.
    templates/             Jinja2
    static/                CSS, brand marks -> copied to dist/

Like the M&P build, noindex is decided per build rather than being a switch to
remember: Netlify sets URL to the site's primary domain, and only a URL in
LIVE_URLS drops the tag. A local build is always a preview.
"""

import datetime
import hashlib
import json
import os
import pathlib
import shutil

from jinja2 import Environment, FileSystemLoader, select_autoescape

HERE = pathlib.Path(__file__).resolve().parent
DIST = HERE / "dist"

ORIGIN = "https://www.eathotbox.com"
LIVE_URLS = {"https://www.eathotbox.com", "https://eathotbox.com"}


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def build_menu(menu, rules):
    """Square's categories folded into the page's sections, in rules order.

    An item is placed by the FIRST Square category it is filed under, the same
    way M&P's sync works -- which is why a category rename silently drops items
    rather than erroring. Anything in a category no section claims is reported
    at the end of the build instead of vanishing quietly.
    """
    hide = set(rules.get("hide", ()))
    skip = set(rules.get("skip_categories", ()))
    photos = rules.get("photos", {})
    rename = rules.get("rename", {})
    order = rules.get("order", {})
    cats = menu["categories"]
    claimed, out, unplaced = set(), [], []
    for s in rules["sections"]:
        items = []
        for name in s["from"]:
            claimed.add(name)
            for i in cats.get(name, []):
                if i["name"] in hide:
                    continue
                shown = rename.get(i["name"], i["name"])
                items.append({**i, "name": shown,
                              **({"photo": photos[shown] + ".webp"} if shown in photos else {})})
        # Square returns a category in no useful order; the rules file states one.
        # An item the list does not mention keeps its place at the end and is
        # reported, so it gets placed on purpose rather than drifting unnoticed.
        want = order.get(s["id"], [])
        rank = {n: n_i for n_i, n in enumerate(want)}
        unplaced += [f'{s["id"]}: {i["name"]}' for i in items if i["name"] not in rank]
        items.sort(key=lambda i: rank.get(i["name"], len(want)))
        if items:
            out.append({"id": s["id"], "title": s["title"], "items": items})
    orphans = {c: len(v) for c, v in cats.items() if c not in claimed and c not in skip}
    # A photo mapped to a name Square no longer uses is a silent miss, so say so.
    shown = {i["name"] for s in out for i in s["items"]}
    stale = sorted(set(photos) - shown)
    return out, orphans, stale, unplaced


def main():
    site = load(HERE / "content" / "site.json")
    menu_raw = load(HERE / "data" / "menu.json")
    rules = load(HERE / "data" / "menu-rules.json")
    menu, orphans, stale_photos, unplaced = build_menu(menu_raw, rules)

    live = os.environ.get("URL", "").rstrip("/") in LIVE_URLS
    site_url = ORIGIN if live else (os.environ.get("URL") or ORIGIN).rstrip("/")
    css_v = hashlib.sha1((HERE / "static/css/site.css").read_bytes()).hexdigest()[:8]

    env = Environment(loader=FileSystemLoader(HERE / "templates"),
                      autoescape=select_autoescape(["html"]),
                      trim_blocks=True, lstrip_blocks=True)

    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(HERE / "static", DIST)

    pizza = next((s["items"] for s in menu if s["id"] == "pizza"), [])
    # (output, template, path, title, extra context). The thanks pages are where
    # Netlify Forms redirects AFTER it accepts a post, so each form gets its own.
    # They carry noindex (see base.html) rather than being content pages.
    pages = [
        ("index.html",            "home.html",       "/",            "Hot Box", {}),
        ("menu/index.html",       "menu.html",       "/menu/",       "Menu", {}),
        ("about/index.html",      "about.html",      "/about/",      "About", {}),
        ("rewards/index.html",    "rewards.html",    "/rewards/",    "Rewards", {}),
        ("gift-cards/index.html", "gift-cards.html", "/gift-cards/", "Gift cards", {}),
        ("faq/index.html",        "faq.html",        "/faq/",        "FAQ", {}),
        ("contact/index.html",    "contact.html",    "/contact/",    "Contact", {}),
        ("thanks/contact/index.html",    "thanks.html", "/thanks/contact/",    "Message sent",  {"kind": "contact"}),
        ("thanks/newsletter/index.html", "thanks.html", "/thanks/newsletter/", "You're signed up", {"kind": "newsletter"}),
        ("404.html",              "404.html",        "/404",         "Page not found", {}),
    ]
    for out, tpl, path, title, extra in pages:
        html = env.get_template(tpl).render(
            site=site, menu=menu, pizza=pizza, path=path, page_title=title,
            site_url=site_url, css_v=css_v, live=live,
            year=datetime.date.today().year, **extra)
        f = DIST / out
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(html, encoding="utf-8")
        print(f"wrote {out}")

    drafts = json.dumps(site).count("UNCONFIRMED")
    print(f"\n{len(menu)} menu sections, {sum(len(s['items']) for s in menu)} items")
    if orphans:
        print("UNCLAIMED Square categories (nothing on the page shows these):")
        for c, n in orphans.items():
            print(f"   {c}  ({n} items)")
    if unplaced:
        print("items with no place in rules.order (they sit at the end of their section):")
        for u in unplaced:
            print(f"   {u}")
    if stale_photos:
        print(f"photos mapped to items the menu no longer shows: {', '.join(stale_photos)}")
    if drafts:
        print(f"{drafts} UNCONFIRMED facts still in content/site.json")
    print("live build" if live else "preview build (noindex)")


if __name__ == "__main__":
    main()
