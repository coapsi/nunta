#!/usr/bin/env python3
"""Varianta în verde măsline a invitației, generată din public/invitatie/index.html.
Rulează după orice schimbare în index.html:  python3 scripts/varianta-masline.py"""
import math, re, pathlib

D = pathlib.Path(__file__).resolve().parent.parent / 'public/invitatie'
DIRECT = {'#c4493f': '#f0aa5e', '#e9a58c': '#f3c59c', '#f0c0bb': '#f7dfc4', '#f3cf86': '#f2d36b', '#d98a72': '#e0a869',
          '#e9c9b4': '#dfe0c2', '#edbd9c': '#f3d283', '#f1d9c2': '#f5e7bf', '#e8966f': '#e9ad66', '#cb5d4c': '#8f8a4c',
          '#6d151d': '#34422a', '#e8763a': '#f0c24a', '#a8202a': '#a5562a',
          '#6a2f1c': '#6a3f1e', '#e0907a': '#a9b183', '#c9705c': '#7d8a55', '#d98b73': '#95a268'}

def lin(v): v /= 255; return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
def gam(v): v = max(0, min(1, v)); return round(255 * (12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055))

def oklch(R, G, B):
    R, G, B = map(lin, (R, G, B))
    l = (.4122214708 * R + .5363325363 * G + .0514459929 * B) ** (1 / 3)
    m = (.2119034982 * R + .6806995451 * G + .1073969566 * B) ** (1 / 3)
    k = (.0883024619 * R + .2817188376 * G + .6299787005 * B) ** (1 / 3)
    L = .2104542553 * l + .793617785 * m - .0040720468 * k
    a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * k
    b = .0259040371 * l + .7827717662 * m - .808675766 * k
    return L, math.hypot(a, b), math.degrees(math.atan2(b, a)) % 360

def rgb(L, C, H):
    a, b = C * math.cos(math.radians(H)), C * math.sin(math.radians(H))
    l = (L + .3963377774 * a + .2158037573 * b) ** 3
    m = (L - .1055613458 * a - .0638541728 * b) ** 3
    k = (L - .0894841775 * a - 1.291485548 * b) ** 3
    return [gam(4.0767416621 * l - 3.3077115913 * m + .2309699292 * k),
            gam(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * k),
            gam(-.0041960863 * l - .7034186147 * m + 1.707614701 * k)]

def culoare(m):
    h = m[0].lower(); b, alfa = h[:7], h[7:]
    if b in DIRECT: return DIRECT[b] + alfa
    c = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    L, C, H = oklch(*c); u = (H + 180) % 360 - 180
    if C >= .035 and -40 < u < 48:
        c = rgb(L + (.035 if L < .5 else 0), min(.075, C * .42), 122) if L < .52 else rgb(L + .02, C * .8, 68)
    return '#%02x%02x%02x' % tuple(c) + alfa

s = (D / 'index.html').read_text()
s = re.sub(r'#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?\b', culoare, s)
s = re.sub(r'/invitatie/([a-z0-9]+\.(?:webp|mp4))', r'/invitatie/masline/\1', s).replace('Arcadele roșii', 'Arcadele')
(D / 'masline.html').write_text(s)
print('scris', D / 'masline.html')
