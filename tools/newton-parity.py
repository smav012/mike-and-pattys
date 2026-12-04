"""Is Newton's menu complete on order.mikeandpattys.com yet?

    python3 tools/newton-parity.py

Step 1 of docs/FLOURHOUSE-MOVE.md: Newton cannot move off flourhousebakery.com
until every item it sells there also exists on the main Square site. Run this
until it prints ALL CLEAR, then do step 2 (point Newton's order_url at
order.mikeandpattys.com).

Compares the same Square location (LCTZGX9FFMH5Y) as served by the two Square
Online sites, using the same public JSON as site/sync_menu.py.
"""
import json, pathlib, sys, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
rules = json.loads((HERE.parent / "site/data/menu-rules.json").read_text())
BASE = rules["square"]["base"]
MAIN, FLOURHOUSE = "260465419236602008", "998357157350776096"
NEWTON = "LCTZGX9FFMH5Y"


def items(site_id):
    b = BASE.replace(MAIN, site_id)
    def get(u):
        return json.load(urllib.request.urlopen(
            urllib.request.Request(u, headers={"User-Agent": "mike-and-pattys-menu-sync"}), timeout=30))
    cats = {c["id"]: c["name"] for c in get(b + NEWTON + "/categories?max_depth=2&nested=1")["data"]}
    out = {}
    for p in get(b + NEWTON + "/products?page=1&per_page=200&has_categories=1&fulfillments[]=pickup")["data"]:
        if p.get("visibility") != "visible":
            continue
        ids = p.get("categoryIds") or []
        out[p["name"].strip()] = cats.get(ids[0], "*unnamed*") if ids else "*unnamed*"
    return out


main, fh = items(MAIN), items(FLOURHOUSE)
missing = sorted(set(fh) - set(main))
known = {c for s in rules["sections"] for c in s["from"]} | set(rules["skip_categories"])

print(f"Newton on order.mikeandpattys.com : {len(main)} items")
print(f"Newton on flourhousebakery.com    : {len(fh)} items")

if not missing:
    print("\nALL CLEAR -- nothing is sold at Newton that the main site lacks.")
    print("Step 1 is done; step 2 (the order_url) is safe.")
    sys.exit(0)

print(f"\nSTILL MISSING from the main site ({len(missing)}):")
for n in missing:
    flag = "" if fh[n] in known else "   <-- category not in menu-rules.json either"
    print(f"    {n:38} [{fh[n]}]{flag}")
print("\nNewton's order link must stay on flourhousebakery.com until this is empty.")
sys.exit(1)
