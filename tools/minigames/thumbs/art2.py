#!/usr/bin/env python3
"""Round 2: key-art style thumbnails for the mini games (Rhys, 15 December 2026: like painted gaming
thumbnails, theme agnostic, the game's own star in the foreground, no lettering).
Still vector, drawn in code: gradients, cel shadows, rim light, glows, comet trails, a tilted frame.
python3 art2.py out2"""
import math, os, random, subprocess, sys

O = "#12132b"
W, H = 640, 360
DEFS, N = [], [0]


def nid():
    N[0] += 1
    return f"i{N[0]}"


def lg(stops, x1=0, y1=0, x2=0, y2=1, user=False):
    i = nid()
    u = ' gradientUnits="userSpaceOnUse"' if user else ""
    s = "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
    DEFS.append(f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"{u}>{s}</linearGradient>')
    return f"url(#{i})"


def rg(stops, cx=.5, cy=.5, r=.5):
    i = nid()
    s = "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
    DEFS.append(f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{s}</radialGradient>')
    return f"url(#{i})"


def st(w=3, c=O):
    return f'stroke="{c}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'


def sky(*cols):
    n = len(cols) - 1
    return f'<rect x="-80" y="-80" width="{W + 160}" height="{H + 160}" fill="{lg([(i / n, c, 1) for i, c in enumerate(cols)])}"/>'


def glow(x, y, r, col, op=1.0):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{rg([(0, col, op), (.45, col, op * .45), (1, col, 0)])}"/>'


def circ(x, y, r):
    return f"M{x - r},{y} a{r},{r} 0 1 0 {2 * r},0 a{r},{r} 0 1 0 {-2 * r},0 z"


def ell(x, y, rx, ry):
    return f"M{x - rx},{y} a{rx},{ry} 0 1 0 {2 * rx},0 a{rx},{ry} 0 1 0 {-2 * rx},0 z"


def rr(x, y, w, h, r):
    return (f"M{x + r},{y} h{w - 2 * r} a{r},{r} 0 0 1 {r},{r} v{h - 2 * r} a{r},{r} 0 0 1 {-r},{r} h{-(w - 2 * r)} "
            f"a{r},{r} 0 0 1 {-r},{-r} v{-(h - 2 * r)} a{r},{r} 0 0 1 {r},{-r} z")


def sh(d, fill, lit=(-6, -6), dark=.34, w=3, rim=None, rimw=7, tf=""):
    """A shape with a cel shadow on the side away from the light, an outline and an optional rim light."""
    i = nid()
    t = f' transform="{tf}"' if tf else ""
    s = f'<g{t}><clipPath id="{i}"><path d="{d}"/></clipPath><path d="{d}" fill="{fill}"/><g clip-path="url(#{i})">'
    s += f'<path d="{d}" fill="#05061a" opacity="{dark}"/><path d="{d}" fill="{fill}" transform="translate({lit[0]},{lit[1]})"/>'
    if rim:
        s += f'<path d="{d}" fill="none" stroke="{rim}" stroke-width="{rimw}" opacity=".9" transform="translate({-lit[0] * .35:.1f},{-lit[1] * .35:.1f})"/>'
    s += "</g>"
    if w:
        s += f'<path d="{d}" fill="none" {st(w)}/>'
    return s + "</g>"


def ball(x, y, r, hat=False):
    g = rg([(0, "#ffffff", 1), (.6, "#eef1f8", 1), (1, "#aeb7d2", 1)], .36, .3, .75)
    s = f'<circle cx="{x}" cy="{y}" r="{r}" fill="{g}" {st(max(2.2, r * .1))}/>'
    rnd = random.Random(int(x * 7 + y))
    nd = int(9 + r * .8)
    for k in range(nd):
        a, q = k * 2.39996 + .6, r * .84 * math.sqrt((k + .5) / nd)
        px, py = x + q * math.cos(a) + r * .12, y + q * math.sin(a) + r * .14
        f = 1 - q / r * .5
        s += f'<ellipse cx="{px:.1f}" cy="{py:.1f}" rx="{r * .1 * f:.1f}" ry="{r * .085 * f:.1f}" fill="#8f9bbd" opacity=".55"/>'
    s += f'<ellipse cx="{x - r * .36:.1f}" cy="{y - r * .42:.1f}" rx="{r * .26:.1f}" ry="{r * .15:.1f}" fill="#fff" opacity=".95" transform="rotate(-35 {x - r * .36:.1f} {y - r * .42:.1f})"/>'
    return s


def qpt(p0, c, p1, t):
    return ((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * c[1] + t * t * p1[1])


def comet(p0, c, p1, w, col, core="#fff", op=.95, w0=0, op0=0):
    """A tapering trail along a curve, thin and faint at p0, w wide and bright at p1."""
    L, R, n = [], [], 28
    for k in range(n + 1):
        t = k / n
        x, y = qpt(p0, c, p1, t)
        x2, y2 = qpt(p0, c, p1, min(1, t + .01))
        x1, y1 = qpt(p0, c, p1, max(0, t - .01))
        dx, dy = x2 - x1, y2 - y1
        m = math.hypot(dx, dy) or 1
        hw = .5 * (w0 + (w - w0) * t ** (1.3 if w0 == 0 else 1))
        L.append((x - dy / m * hw, y + dx / m * hw))
        R.append((x + dy / m * hw, y - dx / m * hw))
    out = ""
    for k, (c2, o2) in ((1.0, (col, op)), (.42, (core, .95))):
        pts = [(qpt(p0, c, p1, i / n)[0] + (a[0] - qpt(p0, c, p1, i / n)[0]) * k, qpt(p0, c, p1, i / n)[1] + (a[1] - qpt(p0, c, p1, i / n)[1]) * k) for i, a in enumerate(L)]
        pts += [(qpt(p0, c, p1, i / n)[0] + (a[0] - qpt(p0, c, p1, i / n)[0]) * k, qpt(p0, c, p1, i / n)[1] + (a[1] - qpt(p0, c, p1, i / n)[1]) * k) for i, a in reversed(list(enumerate(R)))]
        g = lg([(0, c2, op0 * o2), (.5, c2, o2 * max(.6, op0)), (1, c2, o2)], p0[0], p0[1], p1[0], p1[1], True)
        out += f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="{g}"/>'
    return out


def jag(x, y, r0, r1, n, rnd, rot=0):
    pts = []
    for i in range(n * 2):
        a = rot + math.pi * i / n
        r = rnd.uniform(r1 * .85, r1 * 1.25) if i % 2 == 0 else rnd.uniform(r0 * .8, r0 * 1.1)
        pts.append(f"{x + r * math.cos(a):.1f},{y + r * math.sin(a):.1f}")
    return " ".join(pts)


def sparks(x, y, n, r0, r1, col, seed=1, w=3):
    rnd = random.Random(seed)
    s = ""
    for _ in range(n):
        a, q0 = rnd.uniform(0, 6.28), rnd.uniform(r0, r1)
        q1 = q0 + rnd.uniform(8, 26)
        s += f'<path d="M{x + q0 * math.cos(a):.1f},{y + q0 * math.sin(a):.1f} L{x + q1 * math.cos(a):.1f},{y + q1 * math.sin(a):.1f}" stroke="{col}" stroke-width="{rnd.uniform(w * .5, w):.1f}" stroke-linecap="round"/>'
    return s


def smoke(x, y, r, n, col, seed=1, op=.9):
    rnd = random.Random(seed)
    s = ""
    for _ in range(n):
        a, q = rnd.uniform(0, 6.28), rnd.uniform(.2, 1) * r
        s += sh(circ(round(x + q * math.cos(a)), round(y + q * math.sin(a) * .8), round(rnd.uniform(.28, .5) * r)), col, (-5, -6), .4, 0)
    return f'<g opacity="{op}">{s}</g>'


def boom(x, y, s=1.0, seed=3, hot="#ff5a1f"):
    rnd = random.Random(seed)
    out = glow(x, y, 190 * s, "#ff8a2a", .7) + smoke(x, y - 10 * s, 86 * s, 9, "#3a2230", seed)
    g = rg([(0, "#ffe45c", 1), (.55, hot, 1), (1, "#b3161a", 1)])
    out += f'<polygon points="{jag(x, y, 46 * s, 78 * s, 13, rnd, .2)}" fill="{g}" {st(3)}/>'
    out += f'<polygon points="{jag(x, y, 28 * s, 52 * s, 11, rnd, .5)}" fill="#ffd23f"/>'
    out += f'<polygon points="{jag(x, y, 13 * s, 30 * s, 9, rnd, .1)}" fill="#fffbe0"/>'
    out += sparks(x, y, 18, 80 * s, 120 * s, "#ffd86b", seed + 1)
    return out


def speed(cx, cy, n, r0, r1, col, op, seed=5, spread=(0, 6.28), w=.035):
    rnd = random.Random(seed)
    s = ""
    for _ in range(n):
        a = rnd.uniform(*spread)
        q0, q1, da = rnd.uniform(r0, r0 * 1.6), r1, rnd.uniform(w * .3, w)
        s += (f'<polygon points="{cx + q0 * math.cos(a):.0f},{cy + q0 * math.sin(a):.0f} {cx + q1 * math.cos(a - da):.0f},{cy + q1 * math.sin(a - da):.0f} '
              f'{cx + q1 * math.cos(a + da):.0f},{cy + q1 * math.sin(a + da):.0f}" fill="{col}" opacity="{op * rnd.uniform(.4, 1):.2f}"/>')
    return s


def dots(n, col, seed, ymax=H, rmax=2.2, op=.9):
    rnd = random.Random(seed)
    return "".join(f'<circle cx="{rnd.uniform(-40, W + 40):.0f}" cy="{rnd.uniform(-40, ymax):.0f}" r="{rnd.uniform(.7, rmax):.1f}" fill="{col}" opacity="{rnd.uniform(.3, op):.2f}"/>' for _ in range(n))


def embers(n, col, seed, box=(0, 0, W, H)):
    rnd = random.Random(seed)
    s = ""
    for _ in range(n):
        x, y, r = rnd.uniform(box[0], box[2]), rnd.uniform(box[1], box[3]), rnd.uniform(1.2, 3.6)
        s += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r * 2.6:.1f}" fill="{col}" opacity=".18"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.1f}" fill="{col}" opacity=".95"/>'
    return s


def tilt(body, a, k=1.13):
    return f'<g transform="translate(320 180) rotate({a}) scale({k}) translate(-320 -180)">{body}</g>'


def finish(body):
    v = rg([(0, "#000", 0), (.62, "#000", 0), (1, "#03030f", .62)], .5, .5, .72)
    out = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs><clipPath id="f"><rect width="{W}" height="{H}"/></clipPath>'
           f'<filter id="bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>'
           f'<filter id="bs" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>')
    body = f'<g clip-path="url(#f)">{body}<rect width="{W}" height="{H}" fill="{v}"/></g>'
    out += "".join(DEFS) + "</defs>" + body + "</svg>"
    DEFS.clear()
    return out


# ------------------------------------------------------------------ zombies (shared)
def zsil(x, y, s, col="#150b28", arms=1, flip=False, rot=0):
    f = -1 if flip else 1
    a = ('<path d="M-12,-46 L-30,-84 M12,-46 L26,-88" stroke-width="9"/>' if arms == 1 else '<path d="M-10,-44 L34,-52 M10,-40 L40,-40" stroke-width="9"/>')
    return (f'<g transform="translate({x},{y}) rotate({rot}) scale({f * s},{s})" fill="{col}" stroke="{col}" stroke-linecap="round">'
            f'<path d="M-14,-52 h28 l5,52 l-4,40 h-9 l-3,-36 l-3,36 h-9 l-4,-40 z" stroke-width="2"/>{a}<ellipse cx="2" cy="-66" rx="13" ry="15"/></g>')


def zhead(x, y, s, skin="#7fb85a", rim="#d8ff8a", rot=0, flip=False):
    f = -1 if flip else 1
    g = f'<g transform="translate({x},{y}) rotate({rot}) scale({f * s},{s})">'
    g += sh("M-60,120 q-6,-70 40,-78 h40 q46,8 40,78 z", "#5b2733", (-5, -5), .4, 2.2, rim, 5)
    g += sh("M-12,30 h24 v26 h-24 z", "#5f9446", (-3, 0), .5, 2.2)
    g += sh(rr(-32, -40, 64, 76, 22), skin, (-6, -5), .4, 2.4, rim, 6)
    g += f'<path d="M-32,-14 q4,-34 34,-30 q26,-2 30,22 q-18,-16 -34,-10 q-14,-12 -30,18 z" fill="#1d2a1c" {st(2)}/>'
    g += f'<ellipse cx="-13" cy="-4" rx="11" ry="9" fill="#16210f"/><ellipse cx="14" cy="-2" rx="9" ry="8" fill="#16210f"/>'
    g += f'<circle cx="-12" cy="-4" r="5.5" fill="#fff36b"/><circle cx="14" cy="-2" r="4.2" fill="#fff36b"/><circle cx="-11" cy="-4" r="1.8" fill="#1a1a0a"/><circle cx="14.5" cy="-2" r="1.5" fill="#1a1a0a"/>'
    g += f'<circle cx="-12" cy="-4" r="11" fill="#fff36b" opacity=".22"/><circle cx="14" cy="-2" r="9" fill="#fff36b" opacity=".22"/>'
    g += f'<path d="M-3,6 l-2,7 M4,6 l1,7" {st(2)}/>'
    g += f'<path d="M-20,18 q20,-8 40,0 q-2,18 -20,18 q-18,0 -20,-18 z" fill="#2a0d14" {st(2.2)}/>'
    g += '<path d="M-17,17 l4,7 l4,-8 l4,8 l5,-8 l4,8 l4,-8 l4,7 M-12,34 l3,-6 l4,5 l5,-6 l5,6 l4,-5" fill="none" stroke="#f1ecd2" stroke-width="2.6" stroke-linejoin="round"/>'
    g += f'<path d="M20,-26 l6,10 l-7,6 M-24,10 l7,3" fill="none" {st(1.8, "#3f6a2e")}/>'
    return g + "</g>"


def zhand(x, y, s, rot=0, skin="#7fb85a", rim="#d8ff8a"):
    g = f'<g transform="translate({x},{y}) rotate({rot}) scale({s})">'
    g += sh("M-16,40 h34 l8,90 h-50 z", "#5b2733", (-4, -3), .4, 2.2, rim, 5)
    for i, (fx, fr, fl) in enumerate([(-22, -24, 40), (-8, -8, 52), (8, 6, 50), (22, 22, 40)]):
        g += sh(rr(-6.5, -fl, 13, fl + 8, 6.5), skin, (-3, -3), .4, 2.2, rim, 4, f"translate({fx},-18) rotate({fr})")
        g += f'<path d="M-5,{-fl} l5,-9 l5,9 z" fill="#2a2416" transform="translate({fx},-18) rotate({fr})"/>'
    g += sh(rr(-9, -34, 14, 40, 7), skin, (-3, -3), .4, 2.2, rim, 4, "translate(-30,14) rotate(-62)")
    g += sh(rr(-28, -26, 56, 70, 18), skin, (-5, -5), .4, 2.4, rim, 6)
    g += f'<path d="M-14,2 q14,10 30,-2 M-10,22 q10,6 22,0" fill="none" {st(1.8, "#3f6a2e")}/>'
    return g + "</g>"


def golf_zombies():
    b = sky("#070a26", "#241452", "#7a2a5e", "#e0603a")
    b += dots(70, "#fff", 2, 170)
    b += glow(440, 96, 150, "#d9ffb0", .5) + f'<circle cx="440" cy="96" r="54" fill="{rg([(0, "#fbffe6", 1), (1, "#cfe89a", 1)], .4, .35, .7)}"/>'
    b += '<circle cx="424" cy="82" r="9" fill="#b9d488" opacity=".7"/><circle cx="458" cy="112" r="13" fill="#b9d488" opacity=".6"/><circle cx="452" cy="74" r="5" fill="#b9d488" opacity=".6"/>'
    b += f'<path d="M-80,236 q200,-30 400,-8 t420,-10 v240 h-820 z" fill="#1a0f33"/>'
    for i, (x, y, s, a, fl) in enumerate([(40, 250, .62, 1, 0), (96, 262, .8, 2, 0), (160, 248, .6, 1, 1), (214, 258, .74, 2, 0), (486, 250, .66, 1, 1), (268, 246, .56, 1, 0)]):
        b += zsil(x, y, s, "#120a24", a, fl)
    b += f'<rect x="-80" y="216" width="800" height="70" fill="{lg([(0, "#ff9a6a", 0), (.6, "#ff9a6a", .28), (1, "#ff9a6a", 0)])}"/>'
    b += boom(318, 212, 1.05, 4)
    b += zsil(250, 132, .7, "#1a0c1e", 1, 0, -50) + zsil(392, 120, .62, "#1a0c1e", 2, 1, 70) + zsil(318, 86, .5, "#1a0c1e", 1, 0, 160)
    b += comet((40, -30), (190, 60), (306, 196), 30, "#ffb02e") + ball(310, 200, 13)
    b += embers(26, "#ffb84a", 8, (120, 40, 520, 300))
    b += f'<rect x="-80" y="280" width="800" height="140" fill="{lg([(0, "#0a0618", 0), (1, "#0a0618", .9)])}"/>'
    b += zhand(250, 330, 1.25, -18) + zhead(520, 250, 2.5, rot=-8) + zhand(100, 388, 1.5, 24)
    return finish(tilt(b, -5))


def zombie_siege():
    b = sky("#1c0f14", "#7a2415", "#e8641e", "#ffc24a")
    b += glow(320, 250, 330, "#ffd76a", .55)
    b += smoke(120, 60, 110, 9, "#2a1416", 2, .7) + smoke(540, 40, 120, 9, "#2a1416", 3, .7)
    b += f'<path d="M-80,246 q220,-26 400,-6 t420,-12 v240 h-820 z" fill="#20100f"/>'
    for x, y, s, a, fl in [(60, 262, .7, 1, 0), (130, 256, .58, 2, 0), (470, 258, .64, 1, 1), (560, 266, .78, 2, 1), (400, 250, .5, 1, 1), (210, 252, .52, 1, 0)]:
        b += zsil(x, y, s, "#170b0c", a, fl)
    b += boom(320, 196, 1.3, 9, "#ff6a1f")
    b += zsil(214, 108, .74, "#1b0b0a", 1, 0, -64) + zsil(430, 92, .7, "#1b0b0a", 2, 1, 58) + zsil(330, 52, .56, "#1b0b0a", 1, 0, 170) + zsil(500, 170, .5, "#1b0b0a", 1, 1, 100)
    b += comet((690, -40), (500, 20), (336, 178), 32, "#fff0a0") + ball(332, 184, 14)
    b += embers(34, "#ffd070", 5, (60, 20, 580, 300))
    # fence, broken, with hands clawing over it
    b += zhead(118, 300, 1.7, "#86b860", "#ffd07a", 6) + zhead(566, 318, 1.5, "#7fae58", "#ffd07a", -10, True)
    rnd = random.Random(4)
    for k, x in enumerate(range(-40, 700, 62)):
        top = 262 + rnd.uniform(-10, 16) + (46 if k in (5, 6) else 0)
        rot = rnd.uniform(-4, 4) + (16 if k == 5 else -14 if k == 6 else 0)
        b += sh(f"M0,{top} l27,-20 l27,20 V440 H0 z", "#8a5a30", (-5, -4), .42, 2.6, "#ffc46a", 5, f"translate({x},0) rotate({rot:.1f} 27 400)")
        b += f'<path d="M{x + 16},{top + 26} v70 M{x + 38},{top + 14} v50" stroke="#5e3a1a" stroke-width="2" opacity=".8" transform="rotate({rot:.1f} {x + 27} 400)"/>'
    b += sh("M-80,322 h800 v20 h-800 z", "#7a4e28", (0, -5), .4, 2.6, "#ffc46a", 4)
    b += zhand(236, 300, .86, -8, "#86b860", "#ffd07a") + zhand(430, 306, .8, 12, "#7fae58", "#ffd07a") + zhand(30, 318, .7, -20, "#86b860", "#ffd07a")
    return finish(tilt(b, 4))


# ------------------------------------------------------------------ Shape It
def ring(x, y, rx, ry, col, w, rot=0, front=False):
    arc = f'M{x},{y - ry} A{rx},{ry} 0 0 0 {x},{y + ry}' if front else ell(x, y, rx, ry)
    t = f'transform="rotate({rot} {x} {y})"'
    return (f'<path d="{arc}" fill="none" stroke="{col}" stroke-width="{w * 2.6}" opacity=".5" filter="url(#bl)" {t}/>'
            f'<path d="{arc}" fill="none" stroke="{O}" stroke-width="{w + 4}" {t}/><path d="{arc}" fill="none" stroke="{col}" stroke-width="{w}" {t}/>'
            f'<path d="{arc}" fill="none" stroke="#fff" stroke-width="{w * .3:.1f}" opacity=".9" {t}/>')


def shape_it():
    b = sky("#060a2e", "#1b1464", "#5a1e8a", "#c2367e")
    b += glow(560, 80, 260, "#ff7ad1", .45) + dots(110, "#fff", 11)
    b += speed(560, 90, 46, 120, 900, "#9fd0ff", .18, 3)
    R = [(548, 92, 15, 27, "#ff6fa8", 4), (478, 116, 27, 48, "#ffd23f", 6), (384, 152, 46, 82, "#59f0d8", 9), (232, 204, 84, 150, "#6aa8ff", 14)]
    for x, y, rx, ry, c, w in R:
        b += ring(x, y, rx, ry, c, w, -12)
        b += f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}" opacity=".08" transform="rotate(-12 {x} {y})"/>'
    # the ball's curving flight, far to near, through every ring
    b += comet((600, 70), (520, 96), (478, 116), 8, "#ffe9a0", op=.8)
    b += comet((478, 116), (430, 128), (384, 152), 16, "#a8fff0", op=.85, w0=8, op0=.9)
    b += comet((384, 152), (310, 190), (232, 204), 34, "#9ccaff", op=.9, w0=16, op0=.9)
    b += comet((232, 204), (150, 216), (96, 262), 66, "#ffffff", "#fff", .9, w0=34, op0=.9)
    for x, y, rx, ry, c, w in R:
        b += ring(x, y, rx, ry, c, w, -12, True)
    b += glow(84, 276, 120, "#bfe0ff", .55) + ball(84, 276, 50)
    b += speed(84, 276, 22, 62, 240, "#fff", .5, 8, (2.4, 4.4), .02)
    return finish(tilt(b, -4))


# ------------------------------------------------------------------ Island Hopper
def island(x, y, w, grass="#6fd04f", rim="#fff2b0", pad=True, lit=(-8, -6)):
    h = w * 1.05
    d = (f"M{x - w},{y} q{w * .08},{h * .5} {w * .4},{h * .6} q{w * .22},{h * .12} {w * .52},{h * .55} q{w * .14},-{h * .52} {w * .5},-{h * .7} "
         f"q{w * .5},-{h * .08} {w * .58},-{h * .45} z")
    s = sh(d, "#c98b4d", lit, .45, 3, rim, 6)
    s += f'<path d="M{x - w * .55},{y + h * .2} q{w * .2},{h * .3} {w * .34},{h * .34} M{x + w * .26},{y + h * .2} q{w * .04},{h * .3} -{w * .1},{h * .46} M{x - w * .1},{y + h * .3} l{w * .1},{h * .34}" fill="none" stroke="#7d4f24" stroke-width="{max(1.5, w * .03):.1f}" stroke-linecap="round"/>'
    s += sh(ell(x, y, w, round(w * .27)), grass, (-w * .1, -w * .05), .3, 3, rim, 5)
    if pad:
        s += f'<ellipse cx="{x}" cy="{y}" rx="{w * .5}" ry="{w * .125}" fill="none" stroke="#fff" stroke-width="{max(2, w * .035):.1f}" opacity=".9"/><ellipse cx="{x}" cy="{y}" rx="{w * .22}" ry="{w * .055}" fill="#ffd23f" {st(2)}/>'
    return s


def puff(x, y, s, col="#fff", shade=.2):
    return sh("M-52,16 a20,20 0 0 1 8,-38 a28,28 0 0 1 52,-10 a22,22 0 0 1 36,22 a15,15 0 0 1 -2,26 z", col, (-4, -7), shade, 0, tf=f"translate({x},{y}) scale({s})")


def island_hopper():
    b = sky("#1b6fe0", "#4aa8f5", "#9fdcff", "#ffe9b8")
    b += glow(540, 70, 300, "#fff6c8", .9) + speed(540, 70, 30, 60, 900, "#fff", .22, 6, w=.05)
    b += puff(120, 60, .9) + puff(330, 36, .6) + puff(250, 318, 1.5) + puff(560, 300, 1.7) + puff(430, 340, 1.2)
    b += island(548, 104, 40, rim="#fffbe0") + island(388, 178, 70)
    b += comet((388, 172), (470, 20), (546, 98), 14, "#fff", op=.9)
    b += comet((150, 250), (270, 10), (388, 170), 26, "#fff", op=.95)
    b += ball(548, 92, 9)
    b += f'<ellipse cx="388" cy="176" rx="46" ry="12" fill="none" stroke="#fff7b8" stroke-width="5" opacity=".9"/>' + sparks(388, 172, 12, 30, 52, "#fff7b8", 3)
    b += island(140, 268, 150, "#63c446")
    b += f'<path d="M36,262 q8,-46 -6,-80" fill="none" {st(9, "#5a3517")}/>'
    for a in (-150, -110, -60, -20, 30):
        b += sh("M0,0 q30,-22 62,-4 q-34,-2 -62,4 z", "#2f9a3e", (0, -3), .3, 2.2, tf=f"translate(30,182) rotate({a}) scale(1.2)")
    b += glow(150, 250, 60, "#fff7b8", .8) + sparks(150, 256, 14, 26, 50, "#fff", 9) + ball(150, 236, 20)
    return finish(tilt(b, -6))


# ------------------------------------------------------------------ Golf HORSE
def horse():
    b = sky("#0e0b3a", "#3a1a78", "#b83a7a", "#ff9a4a")
    b += dots(60, "#fff", 4, 200) + glow(120, 330, 300, "#ffb45e", .6)
    b += glow(70, 60, 120, "#fff", .5) + glow(600, 40, 110, "#fff", .4)
    # hoop from below: backboard, rim, net
    b += sh("M330,-40 L640,-70 L690,170 L372,206 z", "#f4f6ff", (-10, -8), .3, 4, "#ffd9a0", 8)
    b += '<path d="M430,70 L560,56 L574,150 L440,166 z" fill="none" stroke="#ff5a36" stroke-width="7" stroke-linejoin="round"/>'
    b += sh("M520,200 L700,180 L700,214 L524,232 z", "#6f7699", (0, -6), .4, 3.5)
    net = ""
    top = [(262 + 248 * k / 8 + (0 if k else 0), 214 - 14 * math.sin(math.pi * k / 8)) for k in range(9)]
    bot = [(330 + 120 * k / 8, 356 + 8 * math.sin(math.pi * k / 8)) for k in range(9)]
    for k in range(9):
        net += f'M{top[k][0]:.0f},{top[k][1] + 22:.0f} L{bot[k][0]:.0f},{bot[k][1]:.0f} '
    for k in range(8):
        net += f'M{top[k][0]:.0f},{top[k][1] + 22:.0f} L{(top[k + 1][0] + bot[k + 1][0]) / 2:.0f},{(top[k + 1][1] + bot[k + 1][1]) / 2 + 10:.0f} L{bot[k][0]:.0f},{bot[k][1]:.0f} '
    backnet = f'<path d="{net}" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round" opacity=".95"/>'
    b += f'<ellipse cx="386" cy="218" rx="126" ry="34" fill="none" {st(19)}/><ellipse cx="386" cy="218" rx="126" ry="34" fill="none" stroke="#ff6a1f" stroke-width="12"/>'
    # the call and the copy: two balls on the same arc
    b += comet((-60, 330), (60, -40), (300, 60), 16, "#59f0d8", "#d8fff8", .85) + ball(300, 62, 15)
    b += f'<circle cx="300" cy="62" r="17" fill="#59f0d8" opacity=".35"/>'
    b += comet((-40, 380), (120, -30), (384, 190), 30, "#ffc23f") + glow(386, 200, 80, "#ffd76a", .7) + ball(386, 204, 30)
    b += backnet
    b += f'<path d="M260,218 a126,34 0 0 0 252,0" fill="none" {st(19)}/><path d="M260,218 a126,34 0 0 0 252,0" fill="none" stroke="#ff8a2f" stroke-width="12" stroke-linecap="round"/><path d="M270,226 a120,28 0 0 0 232,0" fill="none" stroke="#ffd0a0" stroke-width="3" opacity=".9"/>'
    b += sparks(386, 214, 16, 130, 160, "#ffe08a", 6)
    return finish(tilt(b, 5))


# ------------------------------------------------------------------ Shooting Gallery
def bull(x, y, r, sq=1.0, rot=0, w=3):
    s = f'<g transform="translate({x},{y}) rotate({rot}) scale({sq},1)">'
    s += sh(circ(0, 0, r), "#f7f3e8", (-r * .08, -r * .08), .3, w, "#ffe3a0", max(3, r * .07))
    for k, c in [(.76, "#e23b3b"), (.52, "#f7f3e8"), (.28, "#e23b3b")]:
        s += f'<circle r="{r * k:.1f}" fill="{c}" {st(w * .6)}/>'
    return s + "</g>"


def shooting_gallery():
    b = sky("#1a0710", "#5a1220", "#a8281f")
    for x in range(-60, 720, 44):
        b += f'<rect x="{x}" y="-80" width="22" height="520" fill="#000" opacity=".13"/>'
    b += glow(380, 170, 330, "#ffb34a", .5)
    rnd = random.Random(3)
    for _ in range(26):
        x, y, r = rnd.uniform(0, 640), rnd.uniform(0, 110), rnd.uniform(6, 16)
        b += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.0f}" fill="{rnd.choice(["#ffd76a", "#ff8a5a", "#fff3c0"])}" opacity="{rnd.uniform(.15, .5):.2f}"/>'
    # receding rows of targets
    b += sh("M-80,150 L720,112 L720,126 L-80,166 z", "#3a1a12", (0, -4), .4, 2.5)
    for x, y, r in [(70, 122, 26), (150, 116, 22), (560, 96, 20), (620, 90, 18), (498, 100, 16)]:
        b += f'<path d="M{x},{y + r} v{30}" {st(5)}/>' + bull(x, y, r, .8, 0, 2.4)
    b += sh("M-80,250 L720,220 L720,238 L-80,272 z", "#4a2216", (0, -4), .4, 2.5)
    for x, y, r in [(86, 214, 40), (590, 196, 34)]:
        b += f'<path d="M{x},{y + r} v{40}" {st(7)}/>' + bull(x, y, r, .82, 0, 2.8)
    # hero target, struck dead centre and breaking up
    b += f'<path d="M300,280 L316,420" {st(22)}/><path d="M300,280 L316,420" stroke="#6a3a1e" stroke-width="15" stroke-linecap="round"/>'
    b += bull(330, 186, 132, .88, -8, 3.6)
    b += f'<g transform="translate(330,186) rotate(-8) scale(.88,1)"><path d="M0,0 L-128,-30 M0,0 L-40,128 M0,0 L96,90 M0,0 L120,-52 M0,0 L20,-132 M0,0 L-88,-98" {st(3)}/><polygon points="{jag(0, 0, 14, 44, 9, random.Random(2))}" fill="#12091a"/></g>'
    b += glow(330, 186, 120, "#fff0a0", .9)
    rnd = random.Random(6)
    for _ in range(16):
        a, q, z = rnd.uniform(0, 6.28), rnd.uniform(110, 230), rnd.uniform(10, 30)
        x, y = 330 + q * math.cos(a), 186 + q * math.sin(a) * .8
        col = rnd.choice(["#e23b3b", "#f7f3e8", "#f7f3e8"])
        b += sh(f"M0,{-z} L{z * .7:.0f},{z * .5:.0f} L{-z * .6:.0f},{z * .4:.0f} z", col, (-3, -3), .35, 2.2, tf=f"translate({x:.0f},{y:.0f}) rotate({rnd.uniform(0, 360):.0f})")
    b += sparks(330, 186, 26, 60, 150, "#ffe08a", 5, 3.4)
    b += comet((-60, 40), (120, 60), (318, 178), 36, "#ffd23f") + f'<polygon points="{jag(330, 186, 16, 40, 10, random.Random(7))}" fill="#fffbe0"/>' + ball(330, 186, 19)
    return finish(tilt(b, 6))


# ------------------------------------------------------------------ Trouble Shooters
def warn(x, y, s):
    return (sh("M0,-30 L30,22 H-30 z", "#ffd23f", (-3, -3), .3, 3, tf=f"translate({x},{y}) scale({s})")
            + f'<g transform="translate({x},{y}) scale({s})"><path d="M0,-12 v16" {st(6)}/><circle cx="0" cy="13" r="3.4" fill="{O}"/></g>')


def trouble_shooters():
    b = sky("#0a1030", "#1c2f66", "#3f5fa0", "#ff8a4a")
    b += dots(40, "#fff", 3, 130)
    # siren beams
    b += f'<polygon points="470,74 -80,-60 -80,120" fill="#ff3b3b" opacity=".22"/><polygon points="470,74 720,-20 720,110" fill="#ff3b3b" opacity=".26"/>'
    b += f'<path d="M-80,214 q130,-60 300,-20 q150,-50 300,-10 q90,-20 200,10 v260 h-800 z" fill="#17254f"/>'
    b += f'<path d="M-80,262 q200,-40 420,-6 t380,-10 v200 h-800 z" fill="#101a3c"/>'
    # trouble breaking out at three depths
    for x, y, s in [(410, 216, .7), (540, 250, 1.0), (600, 190, .5), (300, 232, .55)]:
        b += glow(x, y, 90 * s, "#ff4a2a", .85)
        for k in (1, .62):
            b += f'<ellipse cx="{x}" cy="{y}" rx="{52 * s * k:.0f}" ry="{15 * s * k:.0f}" fill="none" stroke="#ff5a3a" stroke-width="{4 * s + 1:.1f}" opacity="{.5 + .4 * (1 - k):.2f}"/>'
        b += sh("M0,-46 q26,26 16,48 q12,-6 10,-20 q18,32 -6,48 q-20,12 -42,0 q-22,-18 -8,-44 q2,14 10,16 q-6,-26 20,-48 z", "#ff5a1f", (-3, -3), .28, 2.6, tf=f"translate({x},{y - 8 * s}) scale({s})")
        b += f'<path d="M0,-8 q10,14 4,26 q-8,8 -16,0 q-6,-10 4,-20 q2,6 4,6 q-2,-8 4,-12 z" fill="#ffe45c" transform="translate({x},{y - 8 * s}) scale({s})"/>'
        b += warn(x, y - 78 * s, .62 * s + .25)
    # siren
    b += glow(470, 70, 90, "#ff5a5a", .9) + sh("M452,74 a18,20 0 0 1 36,0 z", "#ff3b3b", (-3, -3), .3, 2.6) + sh(rr(446, 74, 48, 10, 3), "#2a2f4a", (0, -3), .3, 2.6)
    # the hero: the ball in its hard hat, coming in fast
    b += speed(200, 220, 34, 120, 900, "#fff", .34, 4, (2.5, 3.9), .03)
    b += comet((-160, 90), (10, 150), (176, 214), 120, "#ffd23f", "#fff3c0", .55)
    b += glow(200, 222, 150, "#ffe9a0", .5) + ball(200, 226, 82)
    hat = "M112,198 a88,84 0 0 1 176,0 z"
    b += sh(hat, "#ffc21f", (-12, -10), .3, 3.6, "#fff6c0", 9, "rotate(-10 200 226)")
    b += f'<g transform="rotate(-10 200 226)"><path d="M200,116 v80 M160,128 q-8,34 -6,68 M240,128 q8,34 6,68" fill="none" {st(3)}/>'
    b += sh(rr(94, 192, 222, 22, 10), "#ffae10", (0, -6), .3, 3.6, "#fff6c0", 5) + "</g>"
    b += embers(18, "#ffb84a", 12, (260, 60, 640, 300))
    return finish(tilt(b, -6))


# ------------------------------------------------------------------ Cannon Duel
def cannon(x, y, s, ang, col="#3a4060", rim="#ffd9a0", flip=False):
    f = -1 if flip else 1
    g = f'<g transform="translate({x},{y}) scale({f * s},{s})">'
    g += f'<g transform="rotate({ang})">' + sh(rr(-40, -30, 190, 60, 20), col, (-4, -8), .42, 3 / s + 1, rim, 6)
    g += sh(rr(132, -37, 26, 74, 8), col, (-3, -8), .42, 3 / s + 1, rim, 5) + sh(rr(20, -32, 14, 64, 3), "#d9a520", (0, -8), .4, 2 / s + 1)
    g += sh(rr(84, -32, 10, 64, 3), "#d9a520", (0, -8), .4, 2 / s + 1) + sh(circ(-40, 0, 16), col, (-3, -4), .4, 3 / s + 1) + "</g>"
    g += sh("M-70,62 h124 l-22,-50 h-80 z", "#7a4a22", (-4, -4), .42, 3 / s + 1, rim, 5)
    g += sh(circ(-8, 62, 46), "#a86a30", (-5, -6), .42, 3 / s + 1, rim, 6)
    g += f'<circle cx="-8" cy="62" r="30" fill="#2a1a12" opacity=".55"/>'
    for a in range(0, 180, 30):
        g += f'<path d="M{-8 + 44 * math.cos(math.radians(a)):.0f},{62 + 44 * math.sin(math.radians(a)):.0f} L{-8 - 44 * math.cos(math.radians(a)):.0f},{62 - 44 * math.sin(math.radians(a)):.0f}" stroke="#c98a48" stroke-width="{5}" stroke-linecap="round"/>'
    g += sh(circ(-8, 62, 11), "#3a2414", (-2, -2), .3, 2)
    return g + "</g>"


def cannon_duel():
    b = sky("#0c1a3a", "#1f4a7a", "#e8843a", "#ffd27a")
    b += glow(330, 250, 340, "#ffcf7a", .6)
    b += smoke(600, 60, 100, 8, "#3a2a3a", 4, .55) + smoke(60, 40, 90, 8, "#3a2a3a", 6, .5)
    b += f'<path d="M-80,250 q160,-50 330,-14 q150,-56 470,-20 v260 h-800 z" fill="#1c2a4a"/>'
    # their gun, far off, firing back
    b += f'<path d="M430,238 q70,-40 190,-22 l100,14 v80 h-290 z" fill="#14203c"/>'
    b += cannon(560, 196, .34, -30, "#6a2a34", "#ffd9a0", True)
    b += boom(498, 168, .36, 12) + smoke(520, 150, 40, 6, "#58465a", 3, .8)
    b += comet((496, 166), (360, 40), (150, 150), 22, "#ff6a5a", "#ffe0d0", .9) + ball(150, 150, 13)
    # our shot on its way
    b += comet((318, 150), (410, 40), (478, 84), 18, "#ffd23f") + ball(478, 84, 10)
    # hero gun, firing
    b += f'<path d="M-80,330 q160,-40 380,10 v120 h-380 z" fill="#0e1830"/>'
    b += boom(318, 150, .8, 5) + smoke(372, 110, 76, 8, "#6a5870", 8, .85)
    b += cannon(120, 250, 1.3, -27)
    b += sparks(318, 150, 18, 60, 110, "#ffe08a", 4, 3.6) + embers(20, "#ffc04a", 3, (200, 40, 560, 300))
    return finish(tilt(b, -4))


# ------------------------------------------------------------------ Carnival Derby
def nag(x, y, s, coat, mane, plate, rim="#fff0c0"):
    g = f'<g transform="translate({x},{y}) scale({s})">'
    g += sh("M-40,96 C-60,40 -30,-6 20,-30 L12,-62 L40,-40 C74,-34 108,-2 126,36 C132,54 118,66 102,60 C84,48 66,46 52,50 C40,70 42,84 48,96 Z", coat, (-6, -7), .38, 3 / s + 1.2, rim, 6)
    g += sh("M14,-34 C-34,-18 -70,30 -62,96 L-28,96 C-36,50 -10,8 22,-12 Z", mane, (-4, -5), .4, 3 / s + 1)
    g += f'<ellipse cx="62" cy="6" rx="8" ry="9" fill="#fff"/><circle cx="64" cy="7" r="5" fill="{O}"/><circle cx="66" cy="5" r="1.8" fill="#fff"/>'
    g += f'<ellipse cx="114" cy="38" rx="4" ry="5.5" fill="{O}"/><path d="M118,54 q-10,6 -22,0" fill="none" {st(2.6)}/><path d="M50,-22 l10,-8" {st(2.6)}/>'
    g += f'<path d="M40,36 q26,10 60,-2 M56,52 l-10,-22" fill="none" stroke="{plate}" stroke-width="6" stroke-linecap="round"/>'
    return g + "</g>"


def carnival_derby():
    b = sky("#2a0f4a", "#8a2a6a", "#ff7a3a", "#ffd76a")
    b += glow(640, 180, 380, "#fff0a0", .7) + speed(700, 180, 60, 150, 1100, "#fff", .3, 7, (2.5, 3.8), .02)
    rnd = random.Random(8)
    for _ in range(22):
        x, y, r = rnd.uniform(0, 640), rnd.uniform(0, 90), rnd.uniform(5, 14)
        b += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.0f}" fill="{rnd.choice(["#ffd76a", "#ff8ac0", "#8ae8ff"])}" opacity="{rnd.uniform(.2, .55):.2f}"/>'
    # finish post and chequered tape
    b += sh(rr(586, -60, 18, 480, 4), "#f4f6ff", (-4, 0), .35, 3)
    for k in range(16):
        b += f'<rect x="586" y="{-60 + k * 30}" width="18" height="15" fill="{O}"/>'
    for i, (y, coat, mane, plate, x, s) in enumerate([(40, "#e8e2d2", "#8a8fa8", "#2f7fd0", 400, .82), (118, "#4a3436", "#1a0f1a", "#2fae6a", 246, 1.08), (206, "#b5713a", "#4a2610", "#e8343f", 372, 1.5)]):
        ry = y + 96 * s
        b += f'<rect x="-80" y="{ry - 4:.0f}" width="800" height="{14 * s:.0f}" fill="#1a0f2a" opacity=".7"/><rect x="-80" y="{ry - 4:.0f}" width="800" height="{4 * s:.0f}" fill="#ffd76a" opacity=".8"/>'
        b += comet((-120, y + 30 * s), (x - 200, y + 20 * s), (x - 50 * s, y + 30 * s), 80 * s, "#fff", "#fff", .2)
        b += nag(x, y, s, coat, mane, plate)
        b += smoke(x - 80 * s, ry - 6, 26 * s, 5, "#f4d9b0", i + 2, .7)
    b += sparks(590, 300, 16, 20, 70, "#fff3b0", 3)
    b += comet((300, 420), (430, 250), (548, 318), 22, "#ffd23f") + ball(548, 318, 15)
    return finish(tilt(b, -3))


# ------------------------------------------------------------------ Carnival Booth
def can(x, y, s, col, rot=0, dent=False, rim="#fff0c0"):
    g = f'<g transform="translate({x},{y}) rotate({rot}) scale({s})">'
    body = "M-30,-44 q30,10 60,0 V44 q-30,12 -60,0 z" if not dent else "M-30,-44 q30,10 60,0 L22,-4 L30,44 q-30,12 -60,0 L-22,4 z"
    g += sh(body, "#c4cad8", (-7, -3), .42, 3 / s + 1, rim, 5)
    band = "M-30,-24 q30,10 60,0 V24 q-30,12 -60,0 z" if not dent else "M-28,-24 q30,10 56,0 L23,-4 L27,24 q-28,12 -54,0 L-23,4 z"
    g += sh(band, col, (-7, -3), .38, 2 / s + 1)
    g += sh(ell(0, -44, 30, 9), "#eef1f8", (-3, -2), .25, 3 / s + 1)
    g += f'<circle cx="0" cy="3" r="13" fill="#fff3c0" {st(2 / s + 1)}/><path d="M-6,3 l5,5 l8,-10" fill="none" {st(2.4 / s + 1, col)}/>'
    g += f'<rect x="-20" y="-40" width="6" height="80" rx="3" fill="#fff" opacity=".45"/>'
    return g + "</g>"


def carnival_booth():
    b = sky("#0f2a5a", "#1f6aa8", "#4ac0e0")
    for k in range(9):
        b += sh(f"M0,-80 h82 v96 q-41,40 -82,0 z", "#e8343f" if k % 2 == 0 else "#f7f3e8", (-6, 0), .3, 3, tf=f"translate({-50 + k * 82},0)")
    b += glow(330, 200, 300, "#fff3b0", .55)
    rnd = random.Random(5)
    for _ in range(20):
        x, y, r = rnd.uniform(0, 640), rnd.uniform(60, 150), rnd.uniform(5, 13)
        b += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.0f}" fill="{rnd.choice(["#ffd76a", "#fff", "#ff9ac0"])}" opacity="{rnd.uniform(.2, .5):.2f}"/>'
    b += sh("M-80,300 h800 v40 h-800 z", "#b5713a", (0, -8), .4, 3, "#ffe0a0", 5) + f'<rect x="-80" y="336" width="800" height="100" fill="#5a3014"/><rect x="-80" y="336" width="800" height="100" fill="none" {st(3)}/>'
    b += can(70, 250, 1.0, "#2fae6a") + can(590, 250, 1.0, "#ffb020") + can(140, 252, .96, "#e8343f")
    b += boom(330, 214, .9, 6, "#ff7a1f")
    b += can(214, 96, 1.0, "#2f7fd0", -48, True) + can(452, 84, 1.05, "#e8343f", 62, True) + can(336, 44, .8, "#ffb020", 170) + can(520, 190, .86, "#2fae6a", 104) + can(140, 170, .8, "#ffb020", -110, True)
    b += comet((-80, 380), (120, 300), (316, 222), 34, "#ffffff") + ball(326, 216, 18)
    b += can(446, 250, 1.9, "#e8343f", 24, True)
    b += sparks(330, 214, 22, 70, 150, "#ffe9a0", 2, 3.4)
    return finish(tilt(b, 5))


# ------------------------------------------------------------------ Wedge Ladder
def wedge_ladder():
    b = sky("#12205a", "#3a5ab8", "#ff9a6a", "#ffe3a0")
    b += glow(470, 300, 360, "#fff0b0", .8) + dots(40, "#fff", 6, 120)
    b += puff(90, 70, .8, "#ffd9c0", .25) + puff(580, 250, 1.1, "#ffe9d0", .2)
    # the ladder: rungs of light climbing away
    R = [(430, 300, 150, "#8fe06a"), (452, 232, 116, "#59f0d8"), (470, 174, 88, "#ffd23f"), (484, 126, 66, "#ff9a4a"), (496, 86, 48, "#ff6fa8"), (506, 54, 34, "#c58aff")]
    b += f'<path d="M{R[0][0] - R[0][2]},{R[0][1]} L{R[-1][0] - R[-1][2]},{R[-1][1]} M{R[0][0] + R[0][2]},{R[0][1]} L{R[-1][0] + R[-1][2]},{R[-1][1]}" fill="none" {st(10)}/>'
    b += f'<path d="M{R[0][0] - R[0][2]},{R[0][1]} L{R[-1][0] - R[-1][2]},{R[-1][1]} M{R[0][0] + R[0][2]},{R[0][1]} L{R[-1][0] + R[-1][2]},{R[-1][1]}" fill="none" stroke="#f4f6ff" stroke-width="5" stroke-linecap="round"/>'
    for i, (x, y, w, c) in enumerate(R):
        h = max(7, w * .17)
        b += f'<rect x="{x - w}" y="{y - h / 2:.0f}" width="{2 * w}" height="{h:.0f}" rx="{h / 2:.0f}" fill="{c}" opacity=".55" filter="url(#bl)"/>'
        b += sh(rr(x - w, round(y - h / 2), 2 * w, round(h), round(h / 2)), c, (0, -h * .3), .3, 3, "#fff", 3)
    # the shot: climbing to the third rung
    b += comet((150, 300), (250, -40), (466, 160), 28, "#ffffff") + glow(468, 168, 70, "#fff7c0", .9) + sparks(468, 170, 14, 26, 56, "#fff", 4) + ball(468, 160, 15)
    # hero: the wedge, through the turf
    b += f'<path d="M-80,330 q200,-30 420,6 v120 h-420 z" fill="#2f8a3c"/><path d="M-80,330 q200,-30 420,6" fill="none" {st(3)}/>'
    rnd = random.Random(9)
    for _ in range(22):
        a, q = rnd.uniform(-2.6, -.7), rnd.uniform(40, 150)
        x, y = 190 + q * math.cos(a), 300 + q * math.sin(a)
        b += sh(rr(-6, -4, 12, 8, 3), rnd.choice(["#3fa84a", "#6a4a2a", "#2f8a3c"]), (-2, -2), .3, 1.8, tf=f"translate({x:.0f},{y:.0f}) rotate({rnd.uniform(0, 180):.0f})")
    b += f'<path d="M-60,-40 L96,226" {st(22)}/><path d="M-60,-40 L96,226" stroke="{lg([(0, "#8a93b0", 1), (.5, "#f4f6ff", 1), (1, "#8a93b0", 1)], 0, 0, 1, 0)}" stroke-width="15" stroke-linecap="round"/>'
    head = "M78,196 L120,214 C150,226 196,258 236,300 C246,312 236,326 220,324 L96,318 C76,316 66,300 68,284 Z"
    b += sh(head, "#d8deee", (-8, -8), .42, 3.6, "#fff6d0", 7)
    for k in range(7):
        b += f'<path d="M{104 + k * 2},{232 + k * 12} L{150 + k * 12},{248 + k * 11}" stroke="#7a84a6" stroke-width="2.6" stroke-linecap="round"/>'
    b += sparks(200, 304, 12, 30, 80, "#fff3b0", 7)
    return finish(tilt(b, -5))


# ------------------------------------------------------------------ Golf Bowling
def pin(x, y, s, rot=0, rim="#ffe9b0"):
    d = "M0,-78 q18,0 16,24 q-2,16 7,38 q16,40 0,84 h-46 q-16,-44 0,-84 q9,-22 7,-38 q-2,-24 16,-24 z"
    g = f'<g transform="translate({x},{y}) rotate({rot}) scale({s})">' + sh(d, "#f7f5ee", (-8, -4), .36, 3 / s + 1.2, rim, 6)
    g += '<path d="M-15,-34 q15,7 30,0 M-13,-22 q13,6 26,0" fill="none" stroke="#e02f3a" stroke-width="6.5" stroke-linecap="round"/>'
    g += '<rect x="-9" y="-70" width="6" height="124" rx="3" fill="#fff" opacity=".7"/>'
    return g + "</g>"


def golf_bowling():
    b = sky("#0c0a24", "#2a1a5a", "#7a2a6a")
    b += glow(330, 150, 340, "#ffd98a", .75) + speed(330, 170, 44, 110, 900, "#fff3c0", .2, 4)
    # the lane, glossy
    lane = lg([(0, "#ffd98a", 1), (1, "#a8642a", 1)])
    b += f'<polygon points="250,180 410,180 760,440 -120,440" fill="{lane}" {st(3)}/>'
    for k in (-2, -1, 0, 1, 2):
        b += f'<path d="M{330 + k * 30},180 L{330 + k * 190},440" stroke="#7a4418" stroke-width="2" opacity=".6"/>'
    b += f'<polygon points="250,180 410,180 470,224 190,224" fill="#fff" opacity=".22"/>'
    b += boom(330, 180, 1.0, 8, "#ff8a1f")
    b += pin(238, 96, .9, -52) + pin(420, 84, .95, 46) + pin(330, 40, .7, 12) + pin(150, 190, .8, -100) + pin(520, 160, .78, 118) + pin(284, 150, .6, -24) + pin(388, 150, .62, 30)
    b += comet((120, 460), (250, 330), (322, 214), 46, "#ffffff") + ball(330, 204, 26)
    b += pin(520, 300, 2.5, 34)
    b += sparks(330, 190, 24, 80, 170, "#ffe9a0", 3, 3.6)
    return finish(tilt(b, -5))


GAMES = [
    ("zombies", "Golf Zombies", golf_zombies), ("shape-it", "Shape It", shape_it), ("zombie-siege", "Zombie Siege", zombie_siege),
    ("island-hopper", "Island Hopper", island_hopper), ("horse", "Golf HORSE", horse), ("shooting-gallery", "Shooting Gallery", shooting_gallery),
    ("trouble-shooters", "Trouble Shooters", trouble_shooters), ("cannon-duel", "Cannon Duel", cannon_duel), ("carnival-derby", "Carnival Derby", carnival_derby),
    ("carnival-booth", "Carnival Booth", carnival_booth), ("wedge-ladder", "Wedge Ladder", wedge_ladder), ("golf-bowling", "Golf Bowling", golf_bowling),
]

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "out2"
    os.makedirs(out, exist_ok=True)
    for key, name, fn in GAMES:
        p = f"{out}/{key}.svg"
        open(p, "w").write(fn())
        if "--png" in sys.argv:
            subprocess.run(["rsvg-convert", "-w", "960", p, "-o", f"{out}/{key}.png"], check=True)
    print("ok")
