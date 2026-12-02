"""Switch day: point every Square ordering link at order.mikeandpattys.com.

Run once Square Online answers on order.mikeandpattys.com (docs/SITE-PLAN.md,
"Switch day"). It rewrites the store links (/s/, /shop/, /product/) in the site
data and in the shared location data, which the QR menu pages use too:

    python site/switch_order_host.py          # show what would change
    python site/switch_order_host.py --write  # change the files

Old links keep working either way (site/static/_redirects sends them on), but
pointing straight at order. saves a redirect hop on every order button.
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).parent
FILES = [HERE / "data" / "site.json", HERE.parent / "locations" / "_menu" / "menu-locations.json"]
OLD = re.compile(r"https://(?:www\.)?mikeandpattys\.com/(s|shop|product)/")
NEW = r"https://order.mikeandpattys.com/\1/"


def main():
    write = "--write" in sys.argv
    total = 0
    for f in FILES:
        text = f.read_text(encoding="utf-8")
        hits = OLD.findall(text)
        if not hits:
            continue
        total += len(hits)
        print(f"{f.relative_to(HERE.parent)}: {len(hits)} link(s)")
        for m in OLD.finditer(text):
            line = text[text.rfind("\n", 0, m.start()) + 1:text.find("\n", m.end())].strip()
            print("   ", line[:110])
        if write:
            f.write_text(OLD.sub(NEW, text), encoding="utf-8", newline="")
    print(f"{total} link(s) {'switched' if write else 'to switch (run with --write)'}")


if __name__ == "__main__":
    main()
