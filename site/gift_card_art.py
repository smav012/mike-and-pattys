"""Build the two homepage gift card SVGs from the brand files.

Copies of M&P's real Square eGift designs ("M&P Star", "M&P Egg Man"):
a card with the smiley's petal shape drawn as rings behind the art.
Run from the repo root: python site/gift_card_art.py site/static/brand
"""
import re, sys, pathlib

brand = pathlib.Path(sys.argv[1])
smiley = (brand / 'smiley-mint.svg').read_text(encoding='utf-8')
eggy = (brand / 'eggy-flag-outline.svg').read_text(encoding='utf-8')

paths = re.findall(r'<path class="(cls-\d)" d="([^"]+)"', smiley)
petal = paths[0][1]
face = [d for c, d in paths[1:]]

W, H, R = 320, 200, 14          # 8:5 card, like Square's 640x400
CX, CY = W / 2, H / 2
SC = 38.0                       # the petal's centre in its 76x76 box


def rings(scales, stroke, width):
    out = []
    for s in scales:
        out.append(
            f'<path d="{petal}" fill="none" stroke="{stroke}" stroke-width="{width / s:.3f}" '
            f'transform="translate({CX} {CY}) scale({s}) translate({-SC} {-SC})"/>')
    return ''.join(out)


def card(fill, body):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
        f'<defs><clipPath id="c"><rect width="{W}" height="{H}" rx="{R}"/></clipPath></defs>'
        f'<g clip-path="url(#c)"><rect width="{W}" height="{H}" fill="{fill}"/>{body}</g></svg>\n')


# Star: Mike's Green, OG Green rings, the mint smiley in the middle.
s = 1.75
star = card('#074E44',
    rings([2.7, 3.8, 4.9, 6.0], '#1F8E83', 2.2) +
    f'<g transform="translate({CX} {CY}) scale({s}) translate({-SC} {-SC})">'
    f'<path d="{petal}" fill="#C3E5DD"/>' + ''.join(f'<path d="{d}" fill="#074E44"/>' for d in face) + '</g>')
(brand / 'gift-card-star.svg').write_text(star, encoding='utf-8')

# Egg Man: Patty's Mint, darker mint rings, Eggy with the pennant.
inner = re.search(r'<svg[^>]*>(.*)</svg>', eggy, re.S).group(1)
inner = re.sub(r'<!--.*?-->', '', inner, flags=re.S)
eh = 184
ew = eh * 149 / 182.9
egg = card('#C3E5DD',
    rings([2.2, 3.3, 4.4, 5.5], '#9BCFC3', 2.2) +
    f'<svg x="{CX - ew / 2 - 6:.1f}" y="{H - eh + 6}" width="{ew:.1f}" height="{eh}" viewBox="0 0 149 182.9">{inner}</svg>')
(brand / 'gift-card-eggy.svg').write_text(egg, encoding='utf-8')
print('ok', len(star), len(egg))
