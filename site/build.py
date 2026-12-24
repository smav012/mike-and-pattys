"""Build the new mikeandpattys.com into site/dist/.

    pip install -r site/requirements.txt
    python site/build.py
    python -m http.server 8767 --directory site/dist      # preview

Facts live in data files, layout in templates:
    ../locations/_menu/menu-locations.json   every location (shared with locations.mikeandpattys.com)
    data/menu.json                           the menu, GENERATED nightly from live Square by sync_menu.py
    data/menu-rules.json                     how the synced menu is grouped, folded and starred
    data/site.json                           links, contact, about, press, FAQ
    templates/                               base.html + one template per page
    static/                                  CSS, brand marks, images -> copied to dist/

Netlify runs this same script (netlify.toml) and publishes dist/.
"""
import hashlib
import os
import datetime as _dt
import json
import pathlib
import shutil
import re
import urllib.parse

from jinja2 import Environment, FileSystemLoader, select_autoescape

HERE = pathlib.Path(__file__).resolve().parent
DIST = HERE / "dist"
LOCATIONS = HERE.parent / "locations" / "_menu" / "menu-locations.json"


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


ICONS = HERE.parent / "locations" / "_menu" / "icons"
INK, MINT_FIGMA = "#074E44", "#C2E6DD"


def shop_icon(loc):
    """The location's A-frame icon as inline SVG for a green tile: green ink
    becomes currentColor (mint), mint knockouts become Mike's Green. Mint-only
    artwork (JP) keeps its mint as currentColor. A `site_icon` (LEX's badge)
    keeps its own colours. None if the shop has no icon."""
    own = loc.get("site_icon")  # full-colour badge made for the site (LEX): no recolouring
    f = own or loc.get("qr_icon") or (loc.get("icon") or {}).get("file")
    if not f:
        return None
    s = (ICONS / pathlib.Path(f).name).read_text(encoding="utf-8")
    if not own:
        s = _recolour(s)
    s = re.sub(r'<svg width="[\d.]+" height="[\d.]+" ', "<svg ", s, count=1)
    # Figma exports reuse ids like "stroke0_1062_3431" across files; inline on
    # one page they collide (HSP's disc drew Bay Village's lamppost). Prefix them.
    p = loc["slug"] + "-"
    s = re.sub(r'id="([^"]+)"', lambda m: f'id="{p}{m.group(1)}"', s)
    s = re.sub(r'(href="#|url\(#)([^")]+)', lambda m: f"{m.group(1)}{p}{m.group(2)}", s)
    vb = re.search(r'viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"', s)
    wide = vb and float(vb.group(1)) / float(vb.group(2)) > 1.4  # LEX's oval: match the others' height
    cls = "shop-icon shop-icon--wide" if wide else "shop-icon"
    return s.replace("<svg ", f'<svg class="{cls}" aria-hidden="true" ', 1).strip()


def _recolour(s):
    s = re.sub(r'<rect width="[\d.]+" height="[\d.]+" fill="#E5E5E5"/>\s*', "", s)
    s = re.sub(r'<rect width="3083\.64" height="4594"[^>]*/>\s*', "", s)
    if "#218E83" in s:
        # Badge-style icons (HSP: an OG Green disc with the letters on it) keep
        # their own colours; only the disc turns mint so it reads on green.
        s = s.replace("#218E83", "currentColor")
    elif INK in s:
        s = s.replace(INK, "@@INK@@").replace(MINT_FIGMA, INK).replace("@@INK@@", "currentColor")
    else:
        s = s.replace(MINT_FIGMA, "currentColor")
    return s


BRAND = HERE / "static" / "brand"


def badge(file):
    """A sister concept's logo as {src, w, h}, with w/h read from the file's own
    viewBox. The numbers are the aspect ratio, not the painted size -- CSS sets
    that -- but they have to be on the <img>: one with width:auto has an
    effectively nil min-content width, so the flex row would squash the artwork
    rather than overflow. None when the file is not in static/brand yet, so a
    row renders fine without its badge."""
    f = BRAND / (file or "")
    if not file or not f.is_file():
        return None
    vb = re.search(r'viewBox="[-\d.]+ +[-\d.]+ +([\d.]+) +([\d.]+)"', f.read_text(encoding="utf-8"))
    return vb and {"src": f"/brand/{file}", "w": round(float(vb.group(1))), "h": round(float(vb.group(2)))}


def prep_locations(raw):
    """Add what the templates need (maps link, photo, town) to the shared location data."""
    out = []
    for loc in raw["locations"]:
        l = dict(loc)
        q = l.get("maps_q") or "Mike & Patty's " + f'{l["addr1"]} {l["addr2"]}'.replace(",", "")
        # Business listing share links when we have them; else a name + address search.
        l["maps_url"] = l.get("maps_google") or "https://www.google.com/maps/search/?api=1&query=" + urllib.parse.quote_plus(q)
        l["maps_apple"] = l.get("maps_apple") or "https://maps.apple.com/?q=" + urllib.parse.quote_plus(q)
        l["town"] = l.get("town") or l["addr2"].split(",")[0]
        # Prefer WebP where it actually saved bytes (lexington only). The other
        # store shots are already tight at 720x540: converting them gained 2-13%
        # and jamaica-plain grew 9%, so they stay JPEG. Measured 2026-12-04.
        l["photo"] = next((f'/img/stores/{l["slug"]}.{e}' for e in ("webp", "jpg")
                           if (HERE / "static/img/stores" / f'{l["slug"]}.{e}').exists()), None)
        l["hours_summary"] = l["hours_text"] if l["hours_lead"] == "Every day" else l["hours_lead"]
        if any(d in l["hours_text"] for d in ("Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat")):
            # Day-by-day hours ("Sun–Thu 8 AM – 9 PM · …") read on their own.
            extra = "" if l["hours_lead"] == "Every day" else " · " + l["hours_lead"]
            l["hours_line"] = l["hours_text"] + extra
        else:
            l["hours_line"] = f'{l["hours_lead"]}, {l["hours_text"]}'
        l["qr_page"] = f'https://locations.mikeandpattys.com/{l["slug"]}/'
        l["icon_svg"] = shop_icon(l)
        out.append(l)
    return out


ORIGIN = "https://www.mikeandpattys.com"
LIVE_URLS = {"https://www.mikeandpattys.com", "https://mikeandpattys.com"}


# The gift-card promo's words and artwork. They are NOT in the CMS on purpose:
# the percentage is drawn into brand/gc-promo.svg, and "20% off" has to keep
# matching Square's own label inside the checkout frame, which we cannot edit
# (docs/OPEN-ITEMS.md). The CMS owns only the on/off switch and the end date.
# Changing the offer means new artwork AND this line, together.
GIFT_PROMO = {
    "text": "20% off every digital gift card. No minimum purchase.",
    "sticker": "gc-promo.svg",
}


def load_content(site):
    """Page copy edited in Pages CMS (site/content/*.json, fields in .pages.yml at
    the repo root), reshaped into what the templates expect."""
    c = {p.stem: load(p) for p in (HERE / "content").glob("*.json")}
    blank = lambda v: not str(v or "").strip()
    faq = c.get("faq", {}).get("items", [])
    site["faq"] = [{"q": f["question"], "a": f["answer"],
                    **({} if blank(f.get("link_text")) or blank(f.get("link_url")) else {"link": [f["link_text"], f["link_url"]]})}
                   for f in faq]
    cat = c.get("catering", {})
    site["catering_faq"] = [{"q": f["question"], "a": f["answer"], "email": bool(f.get("add_catering_email")),
                             "link": f.get("link")} for f in cat.get("faq", [])]
    site["catering_items"] = {"groups": [{"title": g["title"], "items": [i for i in g.get("items", []) if not blank(i)]}
                                         for g in cat.get("item_groups", [])]}
    site["wholesale"] = c.get("wholesale", {})
    # Gift-card promo badge. Dropped from the HTML once the end date has
    # passed, so a rebuild retires it; the template ALSO hides it client-side
    # on that date, because nothing guarantees a rebuild happens that day.
    gp = c.get("gift-cards", {}).get("promo", {})
    ends = str(gp.get("ends", "")).strip()
    site["gift_promo"] = (dict(GIFT_PROMO, ends=ends)
                          if gp.get("show") and ends and ends >= _dt.date.today().isoformat()
                          else None)

    # Holiday hours band. Same two-stage retirement as the promo above: the
    # build leaves it out once 'ends' has passed, and the page drops it in the
    # browser too. Days that have already gone by are dropped client-side, by
    # the per-day date -- the build cannot do that, because the HTML it writes
    # may be served for weeks.
    hn = c.get("holiday-hours", {}).get("notice", {})
    hends = str(hn.get("ends", "")).strip()
    days = [d for d in hn.get("days", []) if d.get("when") and d.get("what")]
    site["holiday_notice"] = ({"heading": hn.get("heading") or "Holiday hours",
                               "ends": hends, "days": days}
                              if hn.get("show") and hends and days
                              and hends >= _dt.date.today().isoformat()
                              else None)

    r = c.get("rewards", {})
    site["rewards"] = {"title": r.get("title", ""), "lead": r.get("lead", ""), "fine": r.get("fine_print", ""),
                       "perks": [[p["title"], p["text"]] for p in r.get("perks", [])]}
    site["reviews"] = {"items": c.get("reviews", {}).get("reviews", [])}
    pr = c.get("press", {})
    site["press"] = [{k: v for k, v in p.items() if not (k == "url" and blank(v))} for p in pr.get("press", [])]
    site["collabs"] = pr.get("collabs", [])
    a = c.get("about", {})
    site["about"] = {"lead": a.get("lead", ""), "paragraphs": [p for p in a.get("paragraphs", []) if not blank(p)],
                     "sisters": [{"name": s["name"], "line": s["line"],
                                  **({"badge": {**b, "plate": bool(s.get("badge_plate"))}}
                                     if (b := badge(s.get("badge"))) else {}),
                                  **({} if blank(s.get("url")) else {"url": s["url"], "link": s.get("link_text") or s["url"]})}
                                 for s in a.get("sisters", [])]}
    return site


# 240: the 120px lineup thumbs on phones (2x). 1000: the hero sandwich on phones,
# where it is drawn 112vw wide and 800 falls just short at 2x.
VARIANT_WIDTHS = (240, 400, 800, 1000)


def make_variants():
    """Smaller WebP copies of every photo in dist/img, for srcset (added 2026-12-08:
    PageSpeed found the hero sandwich, 1200px wide, shown at ~400px on phones, and
    the lineup photos, 900px wide, shown at 120px). Made at build time, not
    committed, so a photo replaced in Pages CMS gets fresh variants on its deploy.
    Returns {"/img/x.webp": {"size": (w, h), "widths": {400: "/img/x-400w.webp", ...}}}.
    Without Pillow (a bare local build) it returns {} and pages fall back to the
    single original file."""
    try:
        from PIL import Image
    except ImportError:
        print("Pillow not installed: no responsive image variants")
        return {}
    out = {}
    for f in sorted((DIST / "img").rglob("*")):
        if f.suffix.lower() not in (".webp", ".jpg", ".jpeg", ".png") or re.search(r"-\d+w$", f.stem):
            continue
        src = "/" + f.relative_to(DIST).as_posix()
        with Image.open(f) as im:
            entry = {"size": im.size, "widths": {}}
            for w in VARIANT_WIDTHS:
                if w >= im.width * 0.85:      # not worth a file that's barely smaller
                    continue
                dest = f.with_name(f"{f.stem}-{w}w.webp")
                im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB") \
                  .resize((w, round(im.height * w / im.width)), Image.LANCZOS) \
                  .save(dest, "WEBP", quality=80, method=6)
                entry["widths"][w] = "/" + dest.relative_to(DIST).as_posix()
        out[src] = entry
    return out


def srcset_for(src, variants):
    """srcset value for an /img/ path: its variants plus the original at full width."""
    v = variants.get(src)
    if not v or not v["widths"]:
        return ""
    return ", ".join([f"{u} {w}w" for w, u in sorted(v["widths"].items())] + [f"{src} {v['size'][0]}w"])


def write_text_files(site, locations, live):
    """The plain-text files crawlers and audit tools look for (added 2026-12-08):
    llms.txt (a short summary for AI assistants, from the same data as the pages),
    ai.txt (AI crawler policy), humans.txt (credits) and .well-known/security.txt.
    ads.txt is left out on purpose: the site runs no ads."""
    c, L = site["contact"], site["links"]
    today = _dt.datetime.now(_dt.timezone.utc)
    lines = [f"# {site['name']}", "",
             f"> {site.get('tagline') or 'Breakfast sandwiches in Boston since 2008'}. "
             f"{len(locations)} shops around Boston serving breakfast sandwiches on house-made "
             "bread, plus lunch, catering and online ordering for pickup.", "",
             f"Phone: {c['phone']} · Email: {c['email']} · Catering: {c['catering_email']}", "",
             "## Pages", ""]
    for path, name, note in [("/menu/", "Menu", "breakfast sandwiches, lunch and drinks"),
                             ("/locations/", "Locations", "addresses, hours and directions"),
                             ("/catering/", "Catering", "order form and FAQ"),
                             ("/wholesale/", "Wholesale", "inquiries from businesses"),
                             ("/rewards/", "Rewards", "loyalty program"),
                             ("/gift-cards/", "Gift cards", "buy online"),
                             ("/about/", "About", "our story"),
                             ("/faq/", "FAQ", "common questions"),
                             ("/contact/", "Contact", "phone, email and message form")]:
        lines.append(f"- [{name}]({ORIGIN}{path}): {note}")
    lines += ["", "## Locations", ""]
    for l in locations:
        hours = l.get("hours_line") or l.get("hours_text") or ""
        lines.append(f"- [{l['name']}]({ORIGIN}/locations/{l['slug']}/): {l['addr1']}, {l['addr2']}"
                     + (f". {hours}" if hours else "") + (f". {l['phone']}" if l.get("phone") else ""))
    lines += ["", "## Ordering", "",
              f"- [Order online for pickup]({L['order']})",
              f"- [Instagram]({L['instagram']})", ""]
    (DIST / "llms.txt").write_text("\n".join(lines), encoding="utf-8")

    # Crawling is open on the live site, closed on the preview (same as robots.txt).
    rule = "Allow: /" if live else "Disallow: /"
    (DIST / "ai.txt").write_text(
        f"# AI crawler policy for {ORIGIN}\n# Summary for AI assistants: {ORIGIN}/llms.txt\n\n"
        f"User-Agent: *\n{rule}\n", encoding="utf-8")

    (DIST / "humans.txt").write_text(
        "/* TEAM */\nBrand, design and website: Seena Mavaddat\nSite: https://seena.design\n\n"
        f"/* SITE */\nLast update: {today:%Y/%m/%d}\nStandards: HTML5, CSS3\n"
        "Components: Jinja, Netlify, Square\n", encoding="utf-8")

    # security.txt must carry an Expires date under a year out (RFC 9116). Every
    # deploy rewrites it, so it only lapses if the site goes ~a year without one.
    expires = (today + _dt.timedelta(days=360)).strftime("%Y-%m-%dT00:00:00Z")
    (DIST / ".well-known").mkdir(exist_ok=True)
    (DIST / ".well-known" / "security.txt").write_text(
        f"Contact: mailto:{c['email']}\nExpires: {expires}\nPreferred-Languages: en\n"
        f"Canonical: {ORIGIN}/.well-known/security.txt\n", encoding="utf-8")


def main():
    site = load_content(load(HERE / "data" / "site.json"))
    full_menu = load(HERE / "data" / "menu.json")
    core_min = load(HERE / "data" / "menu-rules.json").get("core_min_shops", 3)

    def filtered(keep):
        """Menu with only the items keep(item) accepts; empty sections dropped."""
        secs = []
        for sec in full_menu["sections"]:
            its = [it for it in sec["items"] if keep(it)]
            if its:
                secs.append({**sec, "items": its})
        return {**full_menu, "sections": secs}

    # Main menu: the shared core, items most shops carry. Each location page
    # gets exactly its own menu (Square shops only; Toast/Logan aren't synced).
    menu = filtered(lambda it: len(it.get("at", [])) >= core_min)
    # The /menu/ page renders every section; mark which ones have shared items,
    # so ones that don't (Lunch) start hidden until a shop that has them is chosen.
    for sec in full_menu["sections"]:
        sec["core"] = any(len(it.get("at", [])) >= core_min for it in sec["items"])
    raw = load(LOCATIONS)
    locations = prep_locations(raw)
    # Faves in the order data/menu-rules.json lists them (menu.json follows Square's order).
    fave_order = load(HERE / "data" / "menu-rules.json")["faves"]
    faves = sorted((it for sec in menu["sections"] for it in sec["items"] if it.get("fave")),
                   key=lambda it: fave_order.index(it["name"]) if it["name"] in fave_order else 99)

    env = Environment(loader=FileSystemLoader(HERE / "templates"),
                      autoescape=select_autoescape(["html"]), trim_blocks=True, lstrip_blocks=True)
    # Cache-busting version for the stylesheet, so a deploy never serves stale CSS.
    css_v = hashlib.sha1((HERE / "static/css/site.css").read_bytes()).hexdigest()[:8]
    # Pickup bar: shops you can order from online, with their Square location id
    # so the bar can show the next pickup time live (same public API as sync_menu).
    rules = load(HERE / "data" / "menu-rules.json")
    sq = rules["square"]["locations"]
    # Pickup times come from the Square site the order link points at. The two
    # extra site ids below are kept for any link that still points at them;
    # BOW moved back to this site on 2026-12-03 (both sites read the same Square
    # location record, so the pickup hours and category times are identical --
    # the old "Bow's own site enforces a 2 PM cut-off" note was wrong).
    sites = {"www.mikeandpattys.com": rules["square"]["base"],
             "order.mikeandpattys.com": rules["square"]["base"],   # same Square site after the switch
             "mike-pattys-bow-market.square.site": rules["square"]["base"].replace("260465419236602008", "276970846155761816")}
    pickup = []
    for l in locations:
        if not l.get("order_url"):
            continue
        host = urllib.parse.urlparse(l["order_url"]).netloc
        base = sites.get(host)
        # pickup_name: a clearer label where the shop name alone is ambiguous (Bow Market, Somerville)
        pickup.append({"slug": l["slug"], "name": l.get("pickup_name") or l["name"], "addr1": l["addr1"], "order_url": l["order_url"],
                       "sq": sq.get(l["slug"]) if base else None, "base": base,
                       "toast": "toasttab.com" in host})
    # Live only once Netlify builds for the real domain (Netlify sets URL to the
    # site's primary domain). The preview keeps noindex; the live site drops it,
    # gets canonical links and a sitemap, with nothing to remember on switch day.
    live = os.environ.get("URL", "").rstrip("/") in LIVE_URLS
    # Link previews need absolute URLs: the domain this build is for (the
    # Netlify preview, or the real domain once it's live).
    site_url = ORIGIN if live else (os.environ.get("URL") or ORIGIN).rstrip("/")
    # Icons and the share image: a head tag is added only when its file exists
    # in static/, so designs can be dropped in one at a time. The share image's
    # value is a content hash, so a new design isn't served from old caches.
    st = HERE / "static"
    def has(p): return (st / p).exists()
    icons = {"ico": has("favicon.ico"), "svg": has("icon.svg"), "apple": has("apple-touch-icon.png"),
             "manifest": has("icon-192.png") and has("icon-512.png"),
             "share": hashlib.sha1((st / "og/share.png").read_bytes()).hexdigest()[:8] if has("og/share.png") else None}
    common = dict(site=site, locations=locations, openings=raw.get("openings", []),
                  menu=menu, faves=faves, css_v=css_v, pickup=pickup,
                  square_base=rules["square"]["base"], live=live, origin=ORIGIN,
                  site_url=site_url, icons=icons)

    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(HERE / "static", DIST)
    variants = make_variants()
    env.globals["srcset"] = lambda src: srcset_for(src, variants)
    env.globals["img_size"] = lambda src: variants.get(src, {}).get("size", (None, None))
    if icons["manifest"]:
        # Android home-screen icon + name; uses the 192 and 512 PNGs (and a
        # maskable 512 if one is added).
        ims = [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
               {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"}]
        if has("icon-maskable-512.png"):
            ims.append({"src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"})
        (DIST / "site.webmanifest").write_text(json.dumps({"name": "Mike & Patty's", "short_name": "Mike & Patty's",
            "icons": ims, "theme_color": "#074E44", "background_color": "#074E44", "display": "browser", "start_url": "/"}, indent=2), encoding="utf-8")

    pages = [
        ("index.html", "home.html", {"page": "home", "title": None}),
        ("menu/index.html", "menu.html", {"page": "menu", "title": "Menu", "menu": full_menu, "core_min": core_min}),
        ("locations/index.html", "locations.html", {"page": "locations", "title": "Locations"}),
        ("catering/index.html", "catering.html", {"page": "catering", "title": "Catering"}),
        ("wholesale/index.html", "wholesale.html", {"page": "wholesale", "title": "Wholesale"}),
        ("rewards/index.html", "rewards.html", {"page": "rewards", "title": "Rewards"}),
        ("gift-cards/index.html", "gift-cards.html", {"page": "gift-cards", "title": "Gift cards"}),
        ("about/index.html", "about.html", {"page": "about", "title": "About"}),
        ("press/index.html", "press.html", {"page": "press", "title": "Press & Collabs"}),
        ("faq/index.html", "faq.html", {"page": "faq", "title": "FAQ"}),
        ("contact/index.html", "contact.html", {"page": "contact", "title": "Contact"}),
        ("privacy/index.html", "privacy.html", {"page": "privacy", "title": "Privacy policy"}),
        ("thanks/index.html", "thanks.html", {"page": "thanks", "title": "Thanks"}),
        ("thanks/catering/index.html", "thanks.html", {"page": "thanks", "title": "Request sent", "kind": "catering"}),
        ("thanks/contact/index.html", "thanks.html", {"page": "thanks", "title": "Message sent", "kind": "contact"}),
        ("thanks/wholesale/index.html", "thanks.html", {"page": "thanks", "title": "Inquiry sent", "kind": "wholesale"}),
        ("404.html", "404.html", {"page": "404", "title": "Not found"}),
    ]
    for loc in locations:
        slug = loc["slug"]
        on_square = any(slug in it.get("at", []) for sec in full_menu["sections"] for it in sec["items"])
        loc_menu = filtered(lambda it: slug in it.get("at", [])) if on_square else None
        if slug == "high-street" and (HERE / "data" / "menu-hsp.json").exists():
            loc_menu = load(HERE / "data" / "menu-hsp.json")      # Toast, copied by hand (hsp_menu.py)
        pages.append((f'locations/{slug}/index.html', "location.html",
                      {"page": "locations", "title": loc["name"], "loc": loc, "loc_menu": loc_menu}))

    for dest, tpl, ctx in pages:
        path = "/" + dest.removesuffix("index.html")
        html = env.get_template(tpl).render(**{**common, **ctx, "path": path})
        out = DIST / dest
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html, encoding="utf-8")
        print("wrote", dest)

    # Sitemap + robots. The preview disallows crawling; the live site lists every page.
    urls = ["/" + d.removesuffix("index.html") for d, _, _ in pages if d != "404.html" and not d.startswith("thanks/")]
    sitemap = "".join(f"  <url><loc>{ORIGIN}{u}</loc></url>\n" for u in urls)
    (DIST / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                      + sitemap + "</urlset>\n", encoding="utf-8")
    robots = f"User-agent: *\nAllow: /\nSitemap: {ORIGIN}/sitemap.xml\n" if live else "User-agent: *\nDisallow: /\n"
    (DIST / "robots.txt").write_text(robots, encoding="utf-8")
    write_text_files(site, locations, live)
    print("live build" if live else "preview build (noindex)")


if __name__ == "__main__":
    main()
