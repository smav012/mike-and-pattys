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


def write_text_files(site, urls, live):
    """robots.txt, sitemap.xml and the plain-text files crawlers and audit tools
    look for (added 2026-12-08; until then the site had no robots or sitemap at
    all). Same set as site/build.py: llms.txt, ai.txt, humans.txt and
    .well-known/security.txt. No ads.txt: the site runs no ads.
    The preview disallows crawling, like its noindex tag; the live site allows it."""
    c = site["contact"]
    today = datetime.datetime.now(datetime.timezone.utc)
    rule = "Allow: /" if live else "Disallow: /"

    (DIST / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{ORIGIN}{u}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")
    (DIST / "robots.txt").write_text(
        f"User-agent: *\n{rule}\n" + (f"Sitemap: {ORIGIN}/sitemap.xml\n" if live else ""), encoding="utf-8")
    (DIST / "ai.txt").write_text(
        f"# AI crawler policy for {ORIGIN}\n# Summary for AI assistants: {ORIGIN}/llms.txt\n\n"
        f"User-Agent: *\n{rule}\n", encoding="utf-8")

    hours = " ".join(x for x in (site.get("hours_lead"), site.get("hours_text")) if x)
    lines = ["# Hot Box", "", f"> {site['description']}", "",
             f"Address: {site['address']}" + (f" · Hours: {hours}" if hours else ""),
             f"Phone: {c['phone']} · Email: {c['email']}", "",
             "## Pages", ""]
    notes = {"/": "home: what South Shore bar pizza is, hours and location", "/menu/": "full menu",
             "/about/": "our story", "/rewards/": "loyalty program", "/gift-cards/": "buy online",
             "/faq/": "common questions", "/contact/": "phone, email and message form",
             "/privacy/": "privacy policy"}
    lines += [f"- [{u.strip('/').replace('-', ' ').capitalize().replace('Faq', 'FAQ') or 'Home'}]({ORIGIN}{u}): {notes.get(u, '')}".rstrip(": ")
              for u in urls]
    lines += ["", "## Ordering", "", f"- [Order online for pickup]({site['order_url']})",
              f"- [Instagram]({site['instagram']})",
              f"- [Mike & Patty's, our sister shops]({site.get('mp_url') or 'https://www.mikeandpattys.com/'})", ""]
    (DIST / "llms.txt").write_text("\n".join(lines), encoding="utf-8")

    (DIST / "humans.txt").write_text(
        "/* TEAM */\nBrand, design and website: Seena Mavaddat\nSite: https://seena.design\n\n"
        f"/* SITE */\nLast update: {today:%Y/%m/%d}\nStandards: HTML5, CSS3\n"
        "Components: Jinja, Netlify, Square\n", encoding="utf-8")

    # security.txt must carry an Expires date under a year out (RFC 9116). Every
    # deploy rewrites it, so it only lapses if the site goes ~a year without one.
    expires = (today + datetime.timedelta(days=360)).strftime("%Y-%m-%dT00:00:00Z")
    (DIST / ".well-known").mkdir(exist_ok=True)
    (DIST / ".well-known" / "security.txt").write_text(
        f"Contact: mailto:{c['email']}\nExpires: {expires}\nPreferred-Languages: en\n"
        f"Canonical: {ORIGIN}/.well-known/security.txt\n", encoding="utf-8")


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

    # Icons and the share card. Each tag in base.html is emitted only once its
    # file is actually in static/, so a missing file is a missing tag rather than
    # a 404 in every page's <head>. Same shape as site/build.py.
    #   icon.svg / favicon.ico    the O lifted from brand/mark-white.svg. The
    #                             full HOTBOX mark is four scattered letters and
    #                             is unreadable below roughly 48px (measured), so
    #                             the tab and the home screen carry different art
    #                             on purpose. Do not "unify" them back.
    #   apple-touch / 192 / 512   the full mark, which holds at those sizes.
    #   og/share.png              1200x630; rebuild from hotbox/tools/og-share.html.
    # share is a content hash so a redesigned card is not served from Facebook's
    # or iMessage's cache of the old one.
    st = HERE / "static"
    def has(p): return (st / p).exists()
    icons = {"ico": has("favicon.ico"), "svg": has("icon.svg"),
             "png": has("favicon.png"), "apple": has("apple-touch-icon.png"),
             "manifest": has("icon-192.png") and has("icon-512.png"),
             "share": hashlib.sha1((st / "og/share.png").read_bytes()).hexdigest()[:8]
                      if has("og/share.png") else None}

    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(HERE / "static", DIST)
    if icons["manifest"]:
        (DIST / "site.webmanifest").write_text(json.dumps({
            "name": "Hot Box", "short_name": "Hot Box",
            "icons": [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
                      {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"}],
            "theme_color": "#ee202e", "background_color": "#ee202e",
            "display": "standalone", "start_url": "/",
        }, indent=2) + "\n", encoding="utf-8")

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
        ("privacy/index.html",    "privacy.html",    "/privacy/",    "Privacy policy", {}),
        ("thanks/contact/index.html",    "thanks.html", "/thanks/contact/",    "Message sent",  {"kind": "contact"}),
        ("thanks/newsletter/index.html", "thanks.html", "/thanks/newsletter/", "You're signed up", {"kind": "newsletter"}),
        ("404.html",              "404.html",        "/404",         "Page not found", {}),
    ]
    for out, tpl, path, title, extra in pages:
        html = env.get_template(tpl).render(
            site=site, menu=menu, pizza=pizza, path=path, page_title=title,
            site_url=site_url, css_v=css_v, live=live, icons=icons,
            year=datetime.date.today().year, **extra)
        f = DIST / out
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(html, encoding="utf-8")
        print(f"wrote {out}")

    write_text_files(site, [p for _, _, p, _, extra in pages
                            if p != "/404" and not p.startswith("/thanks/")], live)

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
