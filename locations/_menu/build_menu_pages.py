"""Build the per-location menu landing pages.

    python locations/_menu/build_menu_pages.py

Reads _menu/menu-template.html and _menu/menu-locations.json and writes
locations/<slug>/index.html for every location -- the PUBLISHED page, served at
locations.mikeandpattys.com/<slug>/. That path is printed on the A-frame QR, so
never change a slug once it has gone to print. Icons are the A-frame
exports in _menu/icons/ (Figma REST SVG exports): their background rects are
stripped and the colours inverted for the green page (green ink -> mint via
currentColor, mint knockouts -> Mike's Green).
"""
import json
import pathlib
import re
import urllib.parse

HERE = pathlib.Path(__file__).resolve().parent
GROUP_W, GROUP_H = 1587, 706          # A-frame pennant group the icon boxes are measured in
GREEN, MINT_FIGMA = "#074E44", "#C2E6DD"


def clean_svg(path, cls, label=None):
    s = (HERE / path).read_text(encoding="utf-8")
    s = re.sub(r'<rect width="[\d.]+" height="[\d.]+" fill="#E5E5E5"/>\s*', "", s)
    s = re.sub(r'<rect width="3083\.64" height="4594"[^>]*/>\s*', "", s)   # A-frame background
    if GREEN in s:
        s = s.replace(GREEN, "@@INK@@").replace(MINT_FIGMA, GREEN).replace("@@INK@@", "currentColor")
    else:
        # Mint-only artwork (JP) is already drawn for a green ground: keep it mint.
        s = s.replace(MINT_FIGMA, "currentColor")
    s = s.replace('fill="white"', 'fill="currentColor"')            # one-colour partner logos (Hotbox)
    s = re.sub(r'<svg width="[\d.]+" height="[\d.]+" ', "<svg ", s, count=1)
    aria = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    # Some exports draw a hair past their artboard (HSP's disc reaches -1.4 and 136.1
    # on a 0-136 box); let them show instead of being shaved flat at the edges.
    s = s.replace("<svg ", f'<svg class="{cls}" {aria} overflow="visible" ', 1)
    return s.strip()


def esc(t):
    return t.replace("&", "&amp;")


def phone_html(loc):
    if not loc.get("phone"):
        return ""
    digits = re.sub(r"\D", "", loc["phone"])
    return f'<br><a class="tel" href="tel:+1{digits}" data-mp-link="phone">{esc(loc["phone"])}</a>'


def order_block(loc):
    """Menu & Order button from order-button.html; left out where there is no online
    ordering (Logan). A shared shop (BOW) adds its partner's menu button under it."""
    if not loc.get("order_url"):
        return ""
    html = (HERE / "order-button.html").read_text(encoding="utf-8")
    p = loc.get("partner_order")
    if p:
        html += outline_button(p, "partner_menu")
    return html


def outline_button(b, link_name, new_tab=False):
    """A mint-outline button (btn-partner) with a small note line."""
    target = ' target="_blank" rel="noopener"' if new_tab else ""
    return (f'\n    <a class="btn btn-partner" href="{esc(b["url"])}" data-mp-link="{link_name}"{target}>\n'
            f'      <span>{esc(b["label"])}\n        <span class="note">{esc(b["note"])}</span>\n      </span>\n'
            '      <svg class="chev" width="10" height="16" viewBox="0 0 10 16" aria-hidden="true">'
            '<path d="M1.5 1.5 8 8l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg>\n'
            '    </a>\n')


def site_page_block(loc):
    """Button to this shop's page on mikeandpattys.com, opened in a new tab.
    Points at the current Square path (e.g. /somerville); after the domain
    switch site/static/_redirects sends it to /locations/<slug>/."""
    sp = loc.get("site_page")
    return outline_button(sp, "site_page", new_tab=True) if sp else ""


def build(loc, template):
    flag = ('<img class="lockup-flag" src="/assets/branding/M%26P%20Flag_Mint.svg" '
            'alt="Mike &amp; Patty\'s">')
    icon_pos, alt_width = "", "0"
    if loc.get("lockup_alt"):
        alt = loc["lockup_alt"]
        lockup = "  " + clean_svg(alt["file"], "lockup-alt", esc(alt["label"]))
        alt_width = alt["width"]
    else:
        icon_html = ""
        if loc.get("icon"):
            x, y, w = loc["icon"]["box"]
            icon_pos = (f"left: {x / GROUP_W * 100:.2f}%; top: {y / GROUP_H * 100:.2f}%; "
                        f"width: {w / GROUP_W * 100:.2f}%;")
            if loc["icon"].get("color"):            # e.g. Flourhouse F in FH Pink
                icon_pos += f' color: {loc["icon"]["color"]};'
            icon_html = "\n    " + clean_svg(loc["icon"]["file"], "lockup-icon")
        if loc.get("lockup_partner"):
            # Shared shop (BOW = M&P + Hotbox): pennant on its own, a rule, then
            # the partner logo, in place of a location icon.
            part = loc["lockup_partner"]
            partner = clean_svg(part["file"], "lockup-partner", esc(part["label"]))
            lockup = ('  <div class="lockup-pair">\n'
                      f'    <div class="lockup">\n      {flag}\n    </div>\n'
                      '    <span class="lockup-rule" aria-hidden="true"></span>\n'
                      f'    {partner}\n'
                      '  </div>')
        else:
            lockup = ("  <!-- Same lockup as the A-frames: pennant tilted -6.9deg, location icon tucked\n"
                      "       under its tail (positions from the A-frame, as percentages). -->\n"
                      f'  <div class="lockup{" lockup--solo" if loc.get("hide_name") else ""}">\n'
                      f'    {flag}{icon_html}\n  </div>')

    maps_q = urllib.parse.quote_plus(loc.get("maps_q") or "Mike & Patty's " + f'{loc["addr1"]} {loc["addr2"]}'.replace(",", ""))
    out = template
    out = out.replace("{{ORDER_BLOCK}}", order_block(loc))
    out = out.replace("{{SITE_PAGE}}", site_page_block(loc))
    if loc.get("rewards") is False:  # e.g. High Street Place: orders on Toast, no Square Rewards
        out, n = re.subn(r'\n    <a class="btn btn-rewards".*?</a>\n', "\n", out, count=1, flags=re.S)
        assert n == 1, "rewards button not found"
        out = out.replace("Menu &amp; Rewards</title>", "Menu</title>")
    if loc.get("faves") is False:   # e.g. Logan: airport menu/prices unconfirmed
        out, n = re.subn(r'\n  <section class="faves".*?</section>\n', "\n", out, count=1, flags=re.S)
        assert n == 1, "faves section not found"
    if loc.get("hide_name"):        # the lockup already names it (Newton: Flourhouse F)
        assert '<h1 class="place">' in out
        out = out.replace('<h1 class="place">', '<h1 class="place visually-hidden">', 1)
    for key, val in {
        "LOCKUP": lockup,
        "ICON_POS": icon_pos,
        "ALT_WIDTH": alt_width,
        "NAME": esc(loc["name"]),
        "HOURS_LEAD": esc(loc["hours_lead"]),
        "HOURS_TEXT": esc(loc["hours_text"]),
        # hours_extra: a list of short lines (BOW: Hot Box evening hours)
        "HOURS_EXTRA": ("".join(f'<span class="hours-extra">{esc(x)}</span>' for x in loc["hours_extra"])
                        if loc.get("hours_extra") else ""),
        "HOURS_JSON": json.dumps(loc["hours"]),
        # Business listings when we have them (share links from Google/Apple Maps),
        # else a name + address search. The page script picks Apple Maps on iPhones.
        "MAPS_HREF": esc(loc.get("maps_google") or "https://www.google.com/maps/search/?api=1&query=" + maps_q),
        "MAPS_APPLE": esc(loc.get("maps_apple") or "https://maps.apple.com/?q=" + maps_q),
        "ADDR1": esc(loc["addr1"]),
        "ADDR2": esc(loc["addr2"]),
        "ORDER_URL": esc(loc["order_url"] or ""),
        "PHONE_HTML": phone_html(loc),
        "SLUG": loc["slug"],
    }.items():
        out = out.replace("{{" + key + "}}", val)
    if loc.get("todo"):
        out = out.replace("<title>", f'<!-- TODO: {esc(loc["todo"])} -->\n<title>', 1)
    left = re.findall(r"\{\{[A-Z_]+\}\}", out)
    assert not left, f'{loc["slug"]}: unfilled {left}'
    assert loc["slug"] not in ("charlestown", "northborough"), "would overwrite an opening page"
    dest = HERE.parent / loc["slug"] / "index.html"
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(out, encoding="utf-8")
    return dest


def build_index(data):
    """locations/index.html: every location, then the openings."""
    t = stamp_footer((HERE / "index-template.html").read_text(encoding="utf-8"))
    def li(slug, name, town, status, link, hours=None):
        data_hours = f" data-hours='{json.dumps(hours)}'" if hours else ""
        town_html = f'<span class="town">{esc(town)}</span>' if town and town != name else ""
        return (f'    <li>\n      <a class="loc" href="/{slug}/" data-mp-link="{link}" data-slug="{slug}"{data_hours}>\n'
                f'        <span><span class="name">{esc(name)}</span>{town_html}</span>\n'
                f'        <span class="status">{esc(status)}</span>\n      </a>\n    </li>')

    def summary(l):                 # short hours line for the list; JS swaps in Open now / Closed
        return l["hours_text"] if l["hours_lead"] == "Every day" else l["hours_lead"]

    locs = "\n".join(li(l["slug"], l["name"], l.get("town") or l["addr2"].split(",")[0], summary(l), "location", l["hours"])
                     for l in data["locations"])
    opens = "\n".join(li(o["slug"], o["name"], o.get("town", ""), o["status"], "opening")
                      for o in data["openings"])
    out = t.replace("{{LOCATIONS}}", locs).replace("{{OPENINGS}}", opens)
    dest = HERE.parent / "index.html"
    dest.write_text(out, encoding="utf-8")
    # 404.html (GitHub Pages serves it for any missing path): the same list of
    # shops under a "Page not found" heading, so a bad link still gets you there.
    nf = (out.replace("<title>Mike &amp; Patty's — Locations</title>", "<title>Page not found · Mike &amp; Patty's</title>", 1)
             .replace("<h1>Locations</h1>", "<h1>Page not found</h1>", 1)
             .replace('<p class="sub">Hours, menus &amp; rewards</p>',
                      '<p class="sub">That page isn\'t here. Pick your shop:</p>', 1))
    assert nf.count("Page not found") == 2, "404 replacements missed"
    (HERE.parent / "404.html").write_text(nf, encoding="utf-8")
    return dest


FOOTER_MARKS = re.compile(r"<!-- footer:start.*?<!-- footer:end -->", re.S)


def stamp_footer(html):
    """Put the shared footer (footer.html) between the footer:start/end markers."""
    footer = (HERE / "footer.html").read_text(encoding="utf-8").strip()
    out, n = FOOTER_MARKS.subn(lambda m: footer, html, count=1)
    assert n == 1, "footer markers not found"
    return out


def main():
    # Templates carry the shared footer too, so pages built from them get it.
    template = stamp_footer((HERE / "menu-template.html").read_text(encoding="utf-8"))
    data = json.loads((HERE / "menu-locations.json").read_text(encoding="utf-8"))
    # Hand-made opening pages and their template: refresh the footer in place.
    for page in [HERE.parent / "_template" / "index.html"] + [HERE.parent / o["slug"] / "index.html" for o in data.get("openings", [])]:
        if page.exists():
            page.write_text(stamp_footer(page.read_text(encoding="utf-8")), encoding="utf-8", newline="")
            print("footer", page.relative_to(HERE.parent.parent))
    for loc in data["locations"]:
        print("wrote", build(loc, template).relative_to(HERE.parent.parent))
    print("wrote", build_index(data).relative_to(HERE.parent.parent))


if __name__ == "__main__":
    main()
