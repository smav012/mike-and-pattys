"""Rebuild site/data/menu.json from the live Square Online menu.

    python site/sync_menu.py            # fetch, write menu.json, print a summary
    python site/sync_menu.py --check    # fetch and report changes, write nothing

Runs nightly from .github/workflows/menu-sync.yml, which commits menu.json when
it changes; the commit redeploys the site. Nobody edits the menu by hand:
whatever is visible in online ordering is what the site shows.

Source: the same public JSON that mikeandpattys.com/s/order reads (no login,
no API key) for each location in data/menu-rules.json. It is Square Online's
own storefront API, not a documented one, so the script fails loudly instead of
writing a half-empty menu if the shape ever changes; the last good menu.json
stays live until it is fixed. If that happens often, switch to Square's
official Catalog API (needs an access token from the Square account owner).

How it reads:
- one item per name across all locations; sizes ("16 oz.", "12oz") merge into one
- Merch and Retail are skipped (the site links to the shop instead)
- vegan / Jr. versions fold into their parent as a note (rules: fold_into)
- each item lists the shops that carry it ("at"); the main menu shows the
  shared core and each location page its own full menu (see build.py)
- no prices: the site's decision is that prices live in ordering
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
LOCATIONS = HERE.parent / "locations" / "_menu" / "menu-locations.json"
SIZE = re.compile(r"\s*\(?\d+\s*oz\.?\)?\s*$", re.I)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "mike-and-pattys-menu-sync"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def clean_desc(s):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    s = re.sub(r"\s+", " ", s).strip()
    if re.fullmatch(r"[\d.]+\s*oz\.?( [\w ]+)?", s, re.I):   # "6 oz.", "12 oz orange juice": a size, not a description
        return ""
    return s[:1].upper() + s[1:]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()

    rules = json.loads(RULES.read_text(encoding="utf-8"))
    names = {l["slug"]: l["name"] for l in json.loads(LOCATIONS.read_text(encoding="utf-8"))["locations"]}
    base, locs = rules["square"]["base"], rules["square"]["locations"]
    cat_to_section = {c: s["id"] for s in rules["sections"] for c in s["from"]}

    items = {}            # name -> {"section", "desc", "at": set(), "order"}
    order = 0
    for slug, lid in locs.items():
        cats = {c["id"]: c["name"] for c in fetch(base + lid + "/categories?max_depth=2&nested=1")["data"]}
        data = fetch(base + lid + "/products?page=1&per_page=200&has_categories=1&fulfillments[]=pickup")
        prods = data["data"]
        if not prods:
            sys.exit(f"{slug}: Square returned no products; refusing to write an empty menu")
        for p in prods:
            if p.get("visibility") != "visible":
                continue
            cat_ids = p.get("categoryIds") or []
            cat = cats.get(cat_ids[0], "*unnamed*") if cat_ids else "*unnamed*"
            if cat in rules["skip_categories"]:
                continue
            section = cat_to_section.get(cat)
            if not section:
                continue
            name = SIZE.sub("", p["name"]).strip()
            if name in rules["hide"]:
                continue
            it = items.setdefault(name, {"section": section, "desc": "", "at": set(), "order": order})
            order += 1
            it["at"].add(slug)
            it["desc"] = it["desc"] or clean_desc(p.get("short_description"))

    # Group flavours into one plain line (Coke, Sprite... -> Soda Can), like
    # the Figma drink masters. The line sits where the first member was.
    for line, members in rules.get("group_as", {}).items():
        if line.startswith("_"):
            continue
        found = [items.pop(m) for m in members if m in items]
        if found:
            items[line] = {"section": found[0]["section"], "desc": "",
                           "at": set().union(*(f["at"] for f in found)),
                           "order": min(f["order"] for f in found)}

    # Fold vegan / Jr. versions into their parent as a note.
    notes = {}
    for child, (parent, note) in rules["fold_into"].items():
        if child in items:
            items.pop(child)
            notes.setdefault(parent, []).append(note)

    # Final say on placement (rules: section_override). A group_as line takes its
    # first member's section, which is wrong when no member sits in the section the
    # line belongs to -- bottled iced tea is filed under Coffee & Tea in Square.
    valid = {s["id"] for s in rules["sections"]}
    for name, sid in rules.get("section_override", {}).items():
        if name.startswith("_"):
            continue
        if sid not in valid:
            sys.exit(f"section_override: {name!r} -> unknown section {sid!r}")
        if name in items:
            items[name]["section"] = sid

    all_slugs = list(locs)
    sections = []
    for s in rules["sections"]:
        rows = sorted((n, it) for n, it in items.items() if it["section"] == s["id"])
        rows.sort(key=lambda r: r[1]["order"])
        out = []
        for n, it in rows:
            row = {"name": n}
            if it["desc"]:
                row["desc"] = it["desc"]
            if n in rules["faves"]:
                row["fave"] = True
            if notes.get(n):
                row["notes"] = notes[n]
            # Which shops carry it. The main menu shows items most shops carry;
            # each location page shows exactly its own (site/build.py).
            row["at"] = [x for x in all_slugs if x in it["at"]]
            out.append(row)
        if out:
            sections.append({"id": s["id"], "title": s["title"], "items": out})

    menu = {
        "_comment": "GENERATED by site/sync_menu.py from the live Square Online menu. Do not edit: change site/data/menu-rules.json instead.",
        "source_note": rules["not_on_square"],
        "sections": sections,
    }
    new = json.dumps(menu, indent=2, ensure_ascii=False) + "\n"
    old = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
    count = sum(len(s["items"]) for s in sections)
    print(f"{count} items in {len(sections)} sections from {len(locs)} locations"
          f" — {'changed' if new != old else 'no change'}")
    if not a.check and new != old:
        OUT.write_text(new, encoding="utf-8")


if __name__ == "__main__":
    main()
