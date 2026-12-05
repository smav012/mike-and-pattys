"""Rebuild hotbox/data/menu.json from the live Square Online menu.

    python hotbox/sync_menu.py            # fetch, write menu.json, print a summary
    python hotbox/sync_menu.py --check    # fetch and report changes, write nothing

Nobody edits the menu by hand: whatever is visible in online ordering is what
the site shows. To change how it READS -- order, section, hidden items, display
names, photos -- edit data/menu-rules.json and rebuild; build.py applies all of
that. This script only mirrors Square.

Hot Box is its OWN Square Online site (322825820143721025), separate from
M&P's, though the two share a Bow Market location id. That is why this is a
second script rather than another entry in site/sync_menu.py: the shape it
writes is different. M&P's menu is one flat list of items that records which
shops carry each one; Hot Box has a single shop, so its menu.json stays keyed
by Square's own category names and build.py folds those into page sections.

Source: the same public JSON that the Hot Box ordering page reads -- no login,
no API key. It is Square Online's own storefront API, not a documented one, so
this fails loudly rather than writing a half-empty menu if the shape changes;
the last good menu.json stays live until it is fixed.

Everything visible is written, hidden items included, because the decision
about what to show belongs to menu-rules.json, not to the mirror.
"""
import argparse
import html
import json
import pathlib
import re
import sys
import urllib.request

HERE = pathlib.Path(__file__).resolve().parent
RULES = HERE / "data" / "menu-rules.json"
OUT = HERE / "data" / "menu.json"
BASE = "https://cdn5.editmysite.com/app/store/api/v28/editor/users/137609785/sites/{site}/store-locations/{loc}/"

COMMENT = ("Written by sync_menu.py from Square. Do not edit by hand -- edit "
           "data/menu-rules.json instead, then re-run the sync.")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "hotbox-menu-sync"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def clean_desc(s):
    """Square's description as plain text, or "" when it is really a size.

    Several Hot Box items use the description field for "12 oz" or "2 oz side
    Sriracha Ketchup sauce". That is packaging, not a description, and it reads
    badly under an item name, so it is dropped -- same rule as M&P's sync.
    """
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    s = re.sub(r"\s+", " ", s).strip()
    if re.fullmatch(r"[\d.]+\s*oz\.?( [\w ]+)?", s, re.I):
        return ""
    return s[:1].upper() + s[1:]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="report changes, write nothing")
    a = ap.parse_args()

    rules = json.loads(RULES.read_text(encoding="utf-8"))
    base = BASE.format(site=rules["square"]["site"], loc=rules["square"]["location"])

    cats = {c["id"]: c["name"] for c in fetch(base + "categories?max_depth=2&nested=1")["data"]}
    if not cats:
        sys.exit("Square returned no categories; refusing to write an empty menu")

    prods = fetch(base + "products?page=1&per_page=200&has_categories=1&fulfillments[]=pickup")["data"]
    if not prods:
        sys.exit("Square returned no products; refusing to write an empty menu")

    # An item is filed under the FIRST category Square lists for it, the same
    # way M&P's sync works. A category renamed in Square lands here as a new
    # key that no section claims -- build.py reports those as orphans rather
    # than dropping them silently.
    out = {}
    skipped = 0
    for p in prods:
        if p.get("visibility") != "visible":
            skipped += 1
            continue
        ids = p.get("categoryIds") or []
        cat = cats.get(ids[0], "*unnamed*") if ids else "*unnamed*"
        if cat in rules.get("skip_categories", ()):
            continue
        out.setdefault(cat, []).append({
            "name": p["name"],
            "desc": clean_desc(p.get("short_description") or p.get("description")),
            "img": p.get("seo_product_image_id") or "",
        })

    menu = {"_comment": COMMENT, "square": rules["square"], "categories": out}
    text = json.dumps(menu, indent=2, ensure_ascii=False) + "\n"

    was = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {"categories": {}}
    old = {i["name"]: i for v in was.get("categories", {}).values() for i in v}
    new = {i["name"]: i for v in out.values() for i in v}
    added = sorted(set(new) - set(old))
    gone = sorted(set(old) - set(new))
    redesc = sorted(n for n in set(new) & set(old) if new[n]["desc"] != old[n]["desc"])

    total = sum(len(v) for v in out.values())
    print(f"{total} items in {len(out)} categories, {sum(1 for i in new.values() if i['desc'])} with a description"
          + (f" ({skipped} not visible in Square, skipped)" if skipped else ""))
    for label, names in (("new", added), ("gone from Square", gone), ("description changed", redesc)):
        if names:
            print(f"  {label}: {', '.join(names)}")
    if not (added or gone or redesc):
        print("  no changes")

    if a.check:
        return
    OUT.write_text(text, encoding="utf-8")
    print(f"wrote {OUT.relative_to(HERE.parent)}")


if __name__ == "__main__":
    main()
