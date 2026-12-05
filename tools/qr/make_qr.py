"""Vector QR codes for the location pages, with an M&P mark in the middle.

    python tools/qr/make_qr.py                      # A-frame codes, all locations
    python tools/qr/make_qr.py --source register    # same pages, tagged as register signs
    python tools/qr/make_qr.py --only jamaica-plain --center smiley

Writes brand/qr/<source>/<slug>.svg (and a -check.png the script decodes to
prove the code scans). The SVG is pure vector: place it in InDesign or
Illustrator like any other artwork and scale freely.

URL per code (UTMs are on the printed URL itself, see docs/SITE-PLAN.md):
    https://locations.mikeandpattys.com/<slug>/?utm_source=<source>&utm_medium=qr&utm_campaign=menu_<slug>

The centre mark knocks out modules, so codes use error correction H (30%) and
the mark covers at most ~6% of the code. Needs: pip install segno
(and opencv-python-headless for the scan check).
"""
import argparse
import json
import pathlib
import re
import urllib.parse

import segno

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "locations" / "_menu" / "menu-locations.json"
ICONS = ROOT / "locations" / "_menu" / "icons"
SMILEY = ROOT / "locations" / "assets" / "branding" / "m&p smiley g.svg"
OUT = ROOT / "brand" / "qr"

GREEN = "#074E44"        # Mike's Green: modules
QUIET = 4                # quiet zone, in modules (the QR spec minimum)
MARK = 0.24              # centre knockout, as a share of the code's width


def page_url(slug, source):
    q = urllib.parse.urlencode({"utm_source": source, "utm_medium": "qr",
                                "utm_campaign": "menu_" + slug.replace("-", "_")})
    return f"https://locations.mikeandpattys.com/{slug}/?{q}"


def svg_inner(path):
    """viewBox + inner markup of an SVG file, with Figma/A-frame backgrounds removed."""
    s = path.read_text(encoding="utf-8")
    s = re.sub(r"<\?xml[^>]*>\s*", "", s)
    s = re.sub(r'<rect width="[\d.]+" height="[\d.]+" fill="#E5E5E5"/>\s*', "", s)
    s = re.sub(r'<rect width="3083\.64" height="4594"[^>]*/>\s*', "", s)
    vb = re.search(r'viewBox="([^"]+)"', s).group(1)
    inner = re.sub(r"^\s*<svg[^>]*>|</svg>\s*$", "", s.strip())
    return vb, inner


def center_mark(loc, mode):
    """The store's own A-frame icon (Newton: the Flourhouse lockup); the M&P smiley
    where a store has none (Lexington, Logan) or when --center smiley."""
    if mode == "location" and loc.get("qr_icon"):        # explicit override (BOW)
        icon = ICONS / pathlib.Path(loc["qr_icon"]).name
    elif mode == "location" and loc.get("lockup_alt"):
        icon = ICONS / pathlib.Path(loc["lockup_alt"]["file"]).name
    elif mode == "location" and loc.get("icon"):
        icon = ICONS / pathlib.Path(loc["icon"]["file"]).name
    else:
        return svg_inner(SMILEY), "smiley"
    vb, inner = svg_inner(icon)
    if GREEN not in inner:
        # Mint-only artwork (drawn for the green A-frame, e.g. JP) would vanish
        # on a light code background: print it in Mike's Green instead.
        inner = inner.replace("#C2E6DD", GREEN)
    return (vb, inner), icon.stem


def knockout(n, aspect):
    """Centred knockout (width, height in modules) sized to the mark's shape.
    Square marks get MARK x MARK; long ones stretch to at most 38% on the long
    side while keeping roughly the same area, so error correction (H, 30%)
    still has plenty in hand."""
    area = (n * MARK) ** 2
    w = min(n * 0.38, max(n * 0.16, (area * aspect) ** 0.5))
    h = min(n * 0.38, max(n * 0.16, area / w))
    w, h = int(round(w)), int(round(h))
    w += (n - w) % 2                    # keep it centred
    h += (n - h) % 2
    return w, h


def build(loc, source, mode, background, colour=GREEN, url=None, center_file=None):
    url = url or page_url(loc["slug"], source)
    qr = segno.make(url, error="h", boost_error=False, micro=False)
    rows = [list(r) for r in qr.matrix]
    n = len(rows)

    if center_file:
        (vb, inner), mark_name = svg_inner(pathlib.Path(center_file)), pathlib.Path(center_file).stem
    else:
        (vb, inner), mark_name = center_mark(loc, mode)
    vw, vh = (float(v) for v in vb.split()[2:])
    kw, kh = knockout(n, vw / vh)
    kx, ky = (n - kw) // 2, (n - kh) // 2
    for y in range(ky, ky + kh):
        for x in range(kx, kx + kw):
            rows[y][x] = 0

    # One path, one rectangle per horizontal run of dark modules.
    d = []
    for y, row in enumerate(rows):
        x = 0
        while x < n:
            if row[x]:
                x1 = x
                while x < n and row[x]:
                    x += 1
                d.append(f"M{x1 + QUIET} {y + QUIET}h{x - x1}v1h-{x - x1}z")
            else:
                x += 1

    size = n + 2 * QUIET
    pad = 0.6                            # breathing room inside the knockout
    bg = f'<rect width="{size}" height="{size}" fill="{background}"/>\n' if background != "none" else ""
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {size} {size}" '
           f'width="{size * 4}" height="{size * 4}" shape-rendering="crispEdges">\n'
           f'<title>{url.replace("&", "&amp;")}</title>\n{bg}'
           f'<path fill="{colour}" d="{"".join(d)}"/>\n'
           f'<svg x="{kx + QUIET + pad}" y="{ky + QUIET + pad}" width="{kw - 2 * pad}" '
           f'height="{kh - 2 * pad}" viewBox="{vb}" '
           f'preserveAspectRatio="xMidYMid meet" shape-rendering="geometricPrecision">{inner}</svg>\n'
           f'</svg>\n')
    return url, rows, svg, mark_name


def check(rows, url, png):
    """Draw the knocked-out matrix (worst case: mark contributes nothing) and decode it."""
    from PIL import Image
    import cv2
    n, scale = len(rows), 12
    img = Image.new("L", ((n + 2 * QUIET) * scale,) * 2, 255)
    px = img.load()
    for y, row in enumerate(rows):
        for x, v in enumerate(row):
            if v:
                for yy in range((y + QUIET) * scale, (y + QUIET + 1) * scale):
                    for xx in range((x + QUIET) * scale, (x + QUIET + 1) * scale):
                        px[xx, yy] = 0
    img.save(png)
    got, _, _ = cv2.QRCodeDetector().detectAndDecode(cv2.imread(str(png)))
    return got == url, got


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default="aframe", help="utm_source: aframe, register, table …")
    ap.add_argument("--only", help="one slug")
    ap.add_argument("--center", choices=["smiley", "location"], default="location",
                    help="each store's A-frame icon (smiley where there is none), or smiley everywhere")
    ap.add_argument("--background", default="none", help="'none' (transparent) or a colour, e.g. #FFFFFF")
    ap.add_argument("--no-check", action="store_true")
    # One-off codes that are not an M&P location page -- Hot Box, for instance.
    # Same builder, so the knockout sizing and the scan check are the proven
    # ones rather than a second implementation.
    ap.add_argument("--url", help="build ONE code for this exact URL (UTMs included)")
    ap.add_argument("--out-file", help="where to write it, with --url")
    ap.add_argument("--colour", default=GREEN, help="module colour, e.g. #231f20")
    ap.add_argument("--center-file", help="SVG for the centre knockout, with --url")
    a = ap.parse_args()

    if a.url:
        if not a.out_file:
            ap.error("--url needs --out-file")
        url, rows, svg, mark = build(None, a.source, a.center, a.background,
                                     colour=a.colour, url=a.url, center_file=a.center_file)
        dest = pathlib.Path(a.out_file)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(svg, encoding="utf-8")
        status = ""
        if not a.no_check:
            ok, got = check(rows, url, dest.with_name(dest.stem + "-check.png"))
            status = "scans OK" if ok else f"SCAN FAILED ({got!r})"
        print(f"{dest.name:22} {len(rows)}x{len(rows)} {mark:13} {status}")
        print(url)
        return

    locs = json.loads(DATA.read_text(encoding="utf-8"))["locations"]
    out = OUT / a.source
    out.mkdir(parents=True, exist_ok=True)
    for loc in locs:
        if a.only and loc["slug"] != a.only:
            continue
        url, rows, svg, mark = build(loc, a.source, a.center, a.background)
        (out / f'{loc["slug"]}.svg').write_text(svg, encoding="utf-8")
        status = ""
        if not a.no_check:
            ok, got = check(rows, url, out / f'{loc["slug"]}-check.png')
            status = "scans OK" if ok else f"SCAN FAILED ({got!r})"
        print(f'{loc["slug"]:15} {len(rows)}x{len(rows)} {mark:13} {status}')


if __name__ == "__main__":
    main()
