#!/usr/bin/env python3
"""Cartoon thumbnails for the VibeGolf mini games (round 1 concepts).
Each is a 640x360 SVG: flat colour, one bold navy outline, the golf ball in every picture."""
import math, os, subprocess, sys

O = "#1a1c3a"
W, H = 640, 360


def st(w=4, c=O):
    return f'stroke="{c}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'


def ball(x, y, r=16):
    d = r * 0.16
    dim = "".join(f'<circle cx="{x + a * r:.1f}" cy="{y + b * r:.1f}" r="{d:.1f}" fill="#c9d1e6"/>'
                  for a, b in [(0.25, 0.3), (-0.15, 0.45), (0.5, -0.05), (0.05, 0.02), (-0.4, 0.15)])
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" {st(max(3, r * 0.22))}/>{dim}'
            f'<path d="M{x - r * .55:.1f},{y - r * .35:.1f} a{r * .7:.1f},{r * .7:.1f} 0 0 1 {r * .5:.1f},-{r * .35:.1f}" fill="none" stroke="#fff" stroke-width="{r * .16:.1f}" stroke-linecap="round"/>')


def trail(d, w=7):
    return (f'<path d="{d}" fill="none" stroke="{O}" stroke-width="{w + 5}" stroke-dasharray="0.1 {w * 2.6:.0f}" stroke-linecap="round"/>'
            f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{w}" stroke-dasharray="0.1 {w * 2.6:.0f}" stroke-linecap="round"/>')


def star(x, y, r1, r2, n, fill, rot=0, w=4):
    pts = []
    for i in range(n * 2):
        a = rot + math.pi * i / n
        r = r1 if i % 2 == 0 else r2
        pts.append(f"{x + r * math.cos(a):.1f},{y + r * math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" {st(w)}/>'


def boom(x, y, s=1.0):
    return (star(x, y, 62 * s, 34 * s, 11, "#ff5a36", 0.2) + star(x, y, 44 * s, 24 * s, 10, "#ffb020", 0.5, 3)
            + star(x, y, 26 * s, 13 * s, 9, "#fff3b0", 0.1, 0))


def rays(cx, cy, c1, c2, n=14, rot=0.0):
    out = f'<rect width="{W}" height="{H}" fill="{c1}"/>'
    for i in range(n):
        a0 = rot + 2 * math.pi * i / n
        a1 = a0 + math.pi / n
        out += (f'<polygon points="{cx},{cy} {cx + 900 * math.cos(a0):.0f},{cy + 900 * math.sin(a0):.0f} '
                f'{cx + 900 * math.cos(a1):.0f},{cy + 900 * math.sin(a1):.0f}" fill="{c2}"/>')
    return out


def cloud(x, y, s=1.0, fill="#fff", w=4):
    return (f'<g transform="translate({x},{y}) scale({s})"><path d="M-46,14 a18,18 0 0 1 8,-34 a26,26 0 0 1 48,-8 '
            f'a20,20 0 0 1 32,20 a14,14 0 0 1 -2,22 z" fill="{fill}" {st(w / s)}/></g>')


def stars(pts, fill="#fff"):
    return "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>' for x, y, r in pts)


SKYDOTS = [(40, 30, 2), (110, 70, 1.5), (180, 24, 2), (260, 60, 1.5), (330, 20, 2), (420, 50, 1.5), (500, 26, 2),
           (590, 64, 1.5), (610, 20, 2), (70, 120, 1.5), (560, 130, 1.5), (300, 100, 1.2), (470, 110, 1.2)]


def zombie(x, y, s, skin="#8fd16a", shirt="#7a5cc4", flip=False, arms="up"):
    f = -1 if flip else 1
    if arms == "up":
        a = (f'<path d="M-20,40 L-46,-6" fill="none" {st(18)}/><path d="M-20,40 L-46,-6" fill="none" stroke="{shirt}" stroke-width="11" stroke-linecap="round"/>'
             f'<circle cx="-48" cy="-12" r="10" fill="{skin}" {st(4)}/>'
             f'<path d="M20,40 L50,2" fill="none" {st(18)}/><path d="M20,40 L50,2" fill="none" stroke="{shirt}" stroke-width="11" stroke-linecap="round"/>'
             f'<circle cx="53" cy="-4" r="10" fill="{skin}" {st(4)}/>')
    else:
        a = (f'<path d="M-18,44 L44,34" fill="none" {st(18)}/><path d="M-18,44 L44,34" fill="none" stroke="{shirt}" stroke-width="11" stroke-linecap="round"/>'
             f'<circle cx="50" cy="33" r="10" fill="{skin}" {st(4)}/>'
             f'<path d="M14,54 L58,52" fill="none" {st(18)}/><path d="M14,54 L58,52" fill="none" stroke="{shirt}" stroke-width="11" stroke-linecap="round"/>'
             f'<circle cx="64" cy="52" r="10" fill="{skin}" {st(4)}/>')
    return (f'<g transform="translate({x},{y}) scale({f * s},{s})">'
            f'<path d="M-24,30 h48 l6,80 h-60 z" fill="{shirt}" {st(4)}/>'
            f'<path d="M-6,62 l10,10 l8,-12 l8,12" fill="none" {st(3)}/>'
            f'{a}'
            f'<rect x="-28" y="-34" width="56" height="62" rx="18" fill="{skin}" {st(4)}/>'
            f'<path d="M-26,-22 q10,-22 30,-12 q14,-12 22,8 z" fill="#2c3a2a" {st(3)}/>'
            f'<circle cx="-9" cy="-6" r="10" fill="#fff8c9" {st(3)}/><circle cx="-7" cy="-5" r="3.5" fill="{O}"/>'
            f'<circle cx="13" cy="-3" r="6" fill="#fff8c9" {st(3)}/><circle cx="14" cy="-3" r="2.2" fill="{O}"/>'
            f'<path d="M-14,14 l6,-5 l6,6 l6,-6 l6,6 l6,-5" fill="none" {st(3.5)}/>'
            f'</g>')


def wrap(body, extra_defs=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
            f'<defs><clipPath id="f"><rect width="{W}" height="{H}"/></clipPath>{extra_defs}</defs>'
            f'<g clip-path="url(#f)">{body}</g></svg>')


# ---------------------------------------------------------------- 1 Golf Zombies
def golf_zombies():
    b = f'<rect width="{W}" height="{H}" fill="#2a1b52"/>'
    b += f'<rect y="200" width="{W}" height="160" fill="#3b2468"/>'
    b += stars(SKYDOTS, "#ffe9a8")
    b += f'<circle cx="572" cy="118" r="42" fill="#ffe9a8" {st(4)}/><circle cx="558" cy="106" r="8" fill="#f2d27c"/><circle cx="586" cy="132" r="10" fill="#f2d27c"/>'
    # ferris wheel
    cx, cy, r = 150, 150, 92
    b += f'<path d="M{cx},{cy} L{cx - 50},262 M{cx},{cy} L{cx + 50},262" fill="none" {st(7, "#150d33")}/>'
    b += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" {st(7, "#150d33")}/><circle cx="{cx}" cy="{cy}" r="{r - 22}" fill="none" {st(3, "#150d33")}/>'
    for i in range(8):
        a = i * math.pi / 4 + 0.2
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        b += f'<path d="M{cx},{cy} L{x:.0f},{y:.0f}" {st(3, "#150d33")}/>'
        col = ["#ff5a7a", "#ffb020", "#4fd6c8", "#ff5a7a"][i % 4]
        b += f'<rect x="{x - 11:.0f}" y="{y - 2:.0f}" width="22" height="16" rx="5" fill="{col}" {st(3, "#150d33")}/>'
    # midway tents
    b += f'<path d="M330,262 v-44 l46,-30 l46,30 v44 z" fill="#c8364e" {st(4, "#150d33")}/><path d="M361,198 v64 M391,198 v64" {st(3, "#150d33")}/>'
    b += f'<path d="M0,262 h640 v98 h-640 z" fill="#4a2d7a" {st(4)}/>'
    # blast + ball
    b += boom(330, 170, 1.25)
    b += trail("M520,-14 Q450,50 372,140")
    b += ball(350, 158, 15)
    # zombies foreground
    b += zombie(105, 268, 1.25, "#8fd16a", "#c2573f")
    b += zombie(250, 290, 1.05, "#a7dd72", "#3f7fc2", arms="fwd")
    b += zombie(470, 282, 1.15, "#7cc76a", "#d39a2f", flip=True)
    b += zombie(590, 300, 0.95, "#9bd97a", "#8b5cc4", flip=True, arms="fwd")
    return wrap(b)


# ---------------------------------------------------------------- 2 Shape It
def shape_it():
    b = f'<rect width="{W}" height="{H}" fill="#141a4d"/>'
    b += f'<ellipse cx="320" cy="400" rx="520" ry="150" fill="#1f2a73"/>'
    b += stars(SKYDOTS)
    # planet
    b += '<g transform="rotate(-18 536 92)">'
    b += f'<ellipse cx="536" cy="92" rx="92" ry="20" fill="none" {st(12)}/><ellipse cx="536" cy="92" rx="92" ry="20" fill="none" stroke="#ffd36b" stroke-width="6"/>'
    b += '</g>'
    b += f'<circle cx="536" cy="92" r="52" fill="#ff8a4c" {st(4)}/>'
    b += f'<path d="M490,76 q44,14 94,-4 M487,98 q52,16 98,-2 M498,118 q40,10 74,-2" fill="none" stroke="#ffb27d" stroke-width="7" stroke-linecap="round"/>'
    b += '<g transform="rotate(-18 536 92)">'
    b += f'<path d="M444,92 A92,20 0 0 0 628,92" fill="none" {st(12)}/><path d="M444,92 A92,20 0 0 0 628,92" fill="none" stroke="#ffd36b" stroke-width="6" stroke-linecap="round"/>'
    b += '</g>'
    # gates (near to far) and curving flight
    gates = [(150, 236, 78, "#4fe3d0"), (300, 150, 54, "#ffd23f"), (392, 122, 36, "#ff6fa8")]
    path = "M-10,372 C80,330 110,270 150,236 S250,150 300,150 S360,136 392,122"
    for i, (x, y, r, c) in enumerate(gates):
        b += f'<ellipse cx="{x}" cy="{y}" rx="{r * .62:.0f}" ry="{r}" fill="none" {st(16)}/>'
        b += f'<ellipse cx="{x}" cy="{y}" rx="{r * .62:.0f}" ry="{r}" fill="none" stroke="{c}" stroke-width="9"/>'
        b += f'<ellipse cx="{x}" cy="{y}" rx="{r * .62:.0f}" ry="{r}" fill="{c}" opacity="0.14"/>'
    b += trail(path, 7)
    # redraw near halves of gates over the trail so the ball reads as going through
    for x, y, r, c in gates:
        b += f'<path d="M{x},{y - r} A{r * .62:.0f},{r} 0 0 0 {x},{y + r}" fill="none" {st(16)}/>'
        b += f'<path d="M{x},{y - r} A{r * .62:.0f},{r} 0 0 0 {x},{y + r}" fill="none" stroke="{c}" stroke-width="9" stroke-linecap="round"/>'
    b += ball(412, 114, 13)
    # shape arrows hint: draw / fade
    b += f'<path d="M60,84 q-34,40 6,84" fill="none" {st(12)}/><path d="M60,84 q-34,40 6,84" fill="none" stroke="#4fe3d0" stroke-width="6" stroke-linecap="round"/>'
    b += f'<polygon points="48,70 78,80 56,98" fill="#4fe3d0" {st(3)}/>'
    return wrap(b)


# ---------------------------------------------------------------- 3 Zombie Siege
def zombie_siege():
    b = f'<rect width="{W}" height="{H}" fill="#123a4a"/>'
    b += stars(SKYDOTS, "#d8fff2")
    b += f'<circle cx="110" cy="76" r="42" fill="#eafff4" {st(4)}/><circle cx="96" cy="66" r="8" fill="#c5ecd9"/><circle cx="124" cy="90" r="10" fill="#c5ecd9"/>'
    b += f'<path d="M0,210 q160,-40 320,-14 t320,-10 v190 h-640 z" fill="#1e5a4a" {st(4)}/>'
    # barn + windmill
    b += f'<path d="M470,196 v-56 l30,-34 h44 l30,34 v56 z" fill="#b8402f" {st(4)}/><rect x="508" y="160" width="28" height="36" fill="#6e231a" {st(3)}/><path d="M508,160 l28,36 M536,160 l-28,36" {st(2.5, "#f4e6c8")}/>'
    b += f'<path d="M596,204 l10,-84 l10,84 z" fill="#5a6f6a" {st(3)}/>' + star(606, 118, 30, 6, 4, "#cfe5df", 0.4, 3)
    # field zombies (small, far)
    b += zombie(250, 180, 0.5, "#8fd16a", "#7a5cc4")
    b += zombie(330, 196, 0.6, "#a7dd72", "#c2573f", arms="fwd")
    b += zombie(190, 214, 0.7, "#7cc76a", "#3f7fc2", flip=True)
    b += boom(300, 150, 0.95)
    # tossed zombie
    b += f'<g transform="rotate(-140 410 78)">' + zombie(410, 78, 0.55, "#9bd97a", "#d39a2f") + '</g>'
    # bomb-ball with fuse
    b += trail("M660,20 Q500,30 330,128")
    b += ball(318, 140, 14)
    # near zombies reaching the fence
    b += zombie(120, 262, 1.2, "#8fd16a", "#c2573f")
    b += zombie(540, 268, 1.15, "#a7dd72", "#7a5cc4", flip=True)
    # fence foreground
    for x in range(-10, 660, 58):
        b += f'<path d="M{x},372 v-92 l20,-18 l20,18 v92 z" fill="#c99a5b" {st(4)}/><path d="M{x + 12},300 v50" {st(2.5, "#a57a41")}/>'
    b += f'<rect x="-10" y="304" width="660" height="16" fill="#b58648" {st(4)}/>'
    b += f'<path d="M0,292 q40,-14 80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0" fill="none" {st(3, "#3b3f4a")}/>'
    return wrap(b)


# ---------------------------------------------------------------- 4 Island Hopper
def island(x, y, w, grass="#6fcf4f", pad=None):
    h = w * 0.95
    s = (f'<path d="M{x - w},{y} q{w * .1},{h * .5} {w * .45},{h * .62} q{w * .2},{h * .1} {w * .5},{h * .5} '
         f'q{w * .15},-{h * .5} {w * .5},-{h * .66} q{w * .45},-{h * .1} {w * .55},-{h * .46} z" fill="#d9a35f" {st(4)}/>')
    s += f'<path d="M{x - w * .5},{y + h * .2} q{w * .2},{h * .3} {w * .35},{h * .34} M{x + w * .3},{y + h * .16} q{w * .05},{h * .3} -{w * .1},{h * .5}" fill="none" {st(3, "#a8743a")}/>'
    s += f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{w * .26}" fill="{grass}" {st(4)}/>'
    if pad:
        s += f'<ellipse cx="{x}" cy="{y - 1}" rx="{w * .5}" ry="{w * .12}" fill="none" stroke="#fff" stroke-width="4"/>'
        s += f'<ellipse cx="{x}" cy="{y - 1}" rx="{w * .24}" ry="{w * .06}" fill="{pad}" {st(3)}/>'
    return s


def island_hopper():
    b = '<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#39a9f0"/><stop offset="1" stop-color="#bfeaff"/></linearGradient></defs>'
    b += f'<rect width="{W}" height="{H}" fill="url(#sk)"/>'
    b += cloud(90, 70, 1.0) + cloud(560, 250, 1.2) + cloud(330, 40, 0.7)
    b += f'<path d="M-10,330 q60,-30 120,-6 q70,-34 150,-4 q80,-30 160,0 q80,-28 150,2 q50,-20 90,0 v60 h-670 z" fill="#fff" {st(4)}/>'
    b += island(520, 96, 62, pad="#ffd23f")
    b += island(318, 168, 84, pad="#ffd23f")
    b += island(108, 236, 100)
    # palm-ish tree on far island + flag
    b += f'<path d="M560,92 v-40" {st(4)}/><polygon points="560,52 588,60 560,70" fill="#ff4d5e" {st(3)}/>'
    b += f'<path d="M60,232 q4,-30 -4,-52" fill="none" {st(6, "#7a4a22")}/>'
    b += star(56, 176, 30, 10, 5, "#3fae45", 0.3, 3)
    # hops
    b += trail("M120,226 Q200,40 318,160")
    b += trail("M318,160 Q410,10 520,90", 6)
    b += ball(124, 216, 14)
    b += star(318, 160, 26, 12, 8, "#fff7b8", 0.2, 3) + ball(318, 150, 11)
    return wrap(b)


# ---------------------------------------------------------------- 5 Golf HORSE
def horse():
    b = '<defs><linearGradient id="du" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2a78"/><stop offset=".6" stop-color="#d5567d"/><stop offset="1" stop-color="#ffb45e"/></linearGradient></defs>'
    b += f'<rect width="{W}" height="{H}" fill="url(#du)"/>'
    b += stars(SKYDOTS[:9])
    # houses silhouette
    for x, w in [(0, 90), (96, 70), (470, 80), (556, 90)]:
        b += f'<path d="M{x},250 v-44 l{w / 2},-30 l{w / 2},30 v44 z" fill="#31265f" {st(4)}/><rect x="{x + w / 2 - 10}" y="214" width="20" height="18" fill="#ffd86b" {st(3)}/>'
    b += f'<path d="M-10,250 h660 v120 h-660 z" fill="#3b3f63" {st(4)}/>'
    # LED rings on the street
    for x, y, r, c in [(150, 318, 86, "#4fe3d0"), (330, 286, 56, "#ffd23f"), (470, 266, 36, "#ff6fa8")]:
        b += f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r * .3:.0f}" fill="none" {st(12)}/><ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r * .3:.0f}" fill="none" stroke="{c}" stroke-width="6"/>'
        b += f'<ellipse cx="{x}" cy="{y}" rx="{r * .4:.0f}" ry="{r * .12:.0f}" fill="{c}" {st(3)}/>'
    # giant hoop: backboard, rim, net
    b += f'<path d="M560,372 v-250" {st(16)}/><path d="M560,372 v-250" stroke="#8a90b8" stroke-width="8"/>'
    b += f'<path d="M560,140 h-70" {st(14)}/><path d="M560,140 h-70" stroke="#8a90b8" stroke-width="6"/>'
    b += f'<rect x="372" y="42" width="130" height="96" rx="8" fill="#fff" {st(5)}/><rect x="410" y="84" width="54" height="40" fill="none" {st(4, "#ff5a36")}/>'
    b += f'<path d="M392,146 l14,62 h62 l14,-62 M410,146 l8,62 M437,146 v62 M464,146 l-8,62 M397,166 h80 M402,188 h70" fill="none" {st(3, "#fff")}/>'
    b += f'<ellipse cx="437" cy="146" rx="48" ry="11" fill="none" {st(12)}/><ellipse cx="437" cy="146" rx="48" ry="11" fill="none" stroke="#ff7a2f" stroke-width="6"/>'
    b += trail("M-10,300 Q200,-120 437,120")
    b += ball(437, 128, 15)
    b += f'<path d="M389,146 a48,11 0 0 0 96,0" fill="none" {st(12)}/><path d="M389,146 a48,11 0 0 0 96,0" fill="none" stroke="#ff7a2f" stroke-width="6"/>'
    # letter board
    b += f'<rect x="28" y="28" width="250" height="70" rx="10" fill="#151733" {st(5)}/>'
    for i, ch in enumerate("HORSE"):
        lit = i < 2
        b += (f'<text x="{56 + i * 48}" y="80" font-family="Poppins" font-weight="800" font-size="46" text-anchor="middle" '
              f'fill="{"#ffd23f" if lit else "#3a3f6e"}">{ch}</text>')
    return wrap(b)


# ---------------------------------------------------------------- 6 Shooting Gallery
def target(x, y, r, w=4):
    s = ""
    for k, c in [(1, "#fff"), (.72, "#e8343f"), (.46, "#fff"), (.2, "#e8343f")]:
        s += f'<circle cx="{x}" cy="{y}" r="{r * k:.1f}" fill="{c}" {st(w if k == 1 else w * .7)}/>'
    return s


def duck(x, y, s=1, c="#ffd23f", flip=False):
    f = -1 if flip else 1
    return (f'<g transform="translate({x},{y}) scale({f * s},{s})"><path d="M-30,0 q0,22 26,22 h14 q22,0 22,-24 q-16,10 -28,2 q8,-12 0,-24 q-12,-12 -24,-2 q-16,-2 -22,6 q10,6 18,4 q-2,10 -6,16 z" fill="{c}" {st(3.5 / s)}/>'
            f'<circle cx="-8" cy="-16" r="3" fill="{O}"/><path d="M-32,-12 l-12,4 l12,4" fill="#ff8a2a" {st(3 / s)}/></g>')


def shooting_gallery():
    b = rays(320, 170, "#ffcf4a", "#ffbd2e", 16, 0.1)
    # left: backwoods (pines, cabin)
    b += f'<path d="M-10,372 v-150 q70,-40 150,-10 q40,20 60,160 z" fill="#3f9a4a" {st(4)}/>'
    for x, y, s in [(40, 210, 1.2), (120, 190, 1.0)]:
        b += f'<g transform="translate({x},{y}) scale({s})"><rect x="-6" y="30" width="12" height="26" fill="#7a4a22" {st(3)}/><path d="M0,-70 l30,40 h-14 l24,34 h-16 l24,34 h-104 l24,-34 h-16 l24,-34 h-14 z" fill="#1f7a3c" {st(4)}/></g>'
    b += f'<path d="M56,300 v-40 l34,-26 l34,26 v40 z" fill="#b5713a" {st(4)}/><path d="M56,274 h68 M56,288 h68" {st(2.5)}/><rect x="80" y="276" width="18" height="24" fill="#5a3215" {st(3)}/>'
    # right: old west (mesa, cactus, water tower)
    b += f'<path d="M650,372 v-160 h-60 v-28 h-90 v40 h-40 q-20,60 -40,148 z" fill="#e0763a" {st(4)}/>'
    b += f'<path d="M560,300 v-66 M560,270 h-20 v-20 M560,256 h20 v-22" fill="none" {st(18)}/><path d="M560,300 v-66 M560,270 h-20 v-20 M560,256 h20 v-22" fill="none" stroke="#3fae6a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'
    b += f'<path d="M604,184 l-8,-60 h40 l-8,60" fill="none" {st(4)}/><rect x="588" y="80" width="56" height="46" rx="4" fill="#a8683a" {st(4)}/><path d="M584,80 l32,-22 l32,22 z" fill="#7a4424" {st(4)}/>'
    # bottom: carnival duck rail + bulbs
    b += f'<rect x="-10" y="318" width="660" height="60" fill="#2f6fd0" {st(4)}/>'
    b += f'<path d="M-10,318 q20,-16 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0" fill="#5fa0f2" {st(3)}/>'
    for i, x in enumerate([210, 300, 430]):
        b += duck(x, 300, 0.95, ["#ffd23f", "#ff6fa8", "#4fe3d0"][i])
    for i, x in enumerate(range(20, 640, 46)):
        b += f'<circle cx="{x}" cy="12" r="9" fill="{["#fff3b0", "#ff6fa8", "#4fe3d0"][i % 3]}" {st(3)}/>'
    # hero: big target on a post, hit dead centre
    b += f'<rect x="308" y="236" width="24" height="90" fill="#8a5a2e" {st(4)}/>'
    b += target(320, 160, 96, 5)
    b += star(320, 160, 54, 22, 10, "#ffe45c", 0.3, 4)
    b += trail("M-10,60 Q150,40 296,146")
    b += ball(320, 160, 17)
    # small targets around
    b += target(226, 212, 24, 3.5) + target(470, 130, 22, 3.5) + target(150, 250, 18, 3) + target(500, 250, 18, 3)
    return wrap(b)


# ---------------------------------------------------------------- 7 Trouble Shooters
def gopher(x, y, s=1):
    return (f'<g transform="translate({x},{y}) scale({s})">'
            f'<path d="M-30,40 v-50 a30,34 0 0 1 60,0 v50 z" fill="#a9713c" {st(4)}/>'
            f'<circle cx="-22" cy="-30" r="9" fill="#a9713c" {st(3.5)}/><circle cx="22" cy="-30" r="9" fill="#a9713c" {st(3.5)}/>'
            f'<ellipse cx="0" cy="6" rx="18" ry="14" fill="#e9c79a" {st(3)}/>'
            f'<circle cx="-11" cy="-14" r="5" fill="{O}"/><circle cx="11" cy="-14" r="5" fill="{O}"/><circle cx="-9" cy="-16" r="1.6" fill="#fff"/><circle cx="13" cy="-16" r="1.6" fill="#fff"/>'
            f'<ellipse cx="0" cy="-2" rx="6" ry="4" fill="{O}"/><rect x="-7" y="6" width="14" height="13" rx="2" fill="#fff" {st(2.5)}/><path d="M0,6 v13" {st(2)}/>'
            f'<path d="M-52,44 q10,-22 30,-12 q20,-14 40,0 q22,-10 34,12 z" fill="#6b4423" {st(4)}/></g>')


def flame(x, y, s=1):
    return (f'<g transform="translate({x},{y}) scale({s})"><path d="M0,-60 q34,34 22,62 q16,-8 14,-26 q22,40 -8,62 q-28,16 -56,0 q-28,-22 -10,-58 q2,18 14,22 q-8,-34 24,-62 z" fill="#ff5a36" {st(4 / s)}/>'
            f'<path d="M0,-18 q16,20 8,40 q-8,14 -22,4 q-10,-14 4,-30 q2,8 6,8 q-2,-12 4,-22 z" fill="#ffd23f"/></g>')


def trouble_shooters():
    cp = ('<clipPath id="p1"><polygon points="0,0 250,0 170,360 0,360"/></clipPath>'
          '<clipPath id="p2"><polygon points="250,0 470,0 390,360 170,360"/></clipPath>'
          '<clipPath id="p3"><polygon points="470,0 640,0 640,360 390,360"/></clipPath>')
    # panel 1: gophers on the green
    b = '<g clip-path="url(#p1)">'
    b += f'<rect width="320" height="360" fill="#8fdcff"/>' + cloud(70, 50, .7)
    b += f'<path d="M-10,150 q120,-50 300,-10 v230 h-300 z" fill="#58b947" {st(4)}/>'
    b += f'<ellipse cx="110" cy="270" rx="130" ry="62" fill="#8fe06a" {st(4)}/>'
    b += f'<path d="M170,236 v-96" {st(4)}/><polygon points="170,140 212,152 170,166" fill="#ff4d5e" {st(3)}/>'
    b += gopher(92, 248, 1.25) + gopher(40, 180, .6)
    b += '</g>'
    # panel 2: wildfire
    b += '<g clip-path="url(#p2)">'
    b += f'<rect x="160" width="320" height="360" fill="#ff9d4a"/>'
    b += f'<circle cx="330" cy="70" r="34" fill="#ffe08a" {st(4)}/>'
    b += f'<path d="M160,210 q100,-70 200,-20 q60,-30 130,10 v170 h-330 z" fill="#8a4a2a" {st(4)}/>'
    for x, y, s in [(230, 250, 1.0), (392, 232, .9)]:
        b += f'<g transform="translate({x},{y}) scale({s})"><rect x="-5" y="24" width="10" height="20" fill="#4a2a12" {st(3)}/><path d="M0,-50 l26,40 h-12 l20,34 h-68 l20,-34 h-12 z" fill="#2c6a3a" {st(4)}/></g>'
    b += flame(300, 212, 1.5) + flame(236, 196, .7) + flame(388, 180, .7)
    b += f'<path d="M262,340 v-28 l22,-16 l22,16 v28 z" fill="#f4e6c8" {st(4)}/><path d="M256,314 l28,-22 l28,22" fill="none" {st(5, "#b8402f")}/>'
    b += '</g>'
    # panel 3: the dam
    b += '<g clip-path="url(#p3)">'
    b += f'<rect x="380" width="270" height="360" fill="#9fd8f5"/>'
    b += f'<path d="M380,120 l80,-70 l60,50 l50,-40 l80,70 v120 h-270 z" fill="#7f95b8" {st(4)}/><path d="M446,62 l14,-12 l16,14 l-10,6 l-8,-6 z M560,68 l10,-8 l14,12 l-12,4 z" fill="#fff"/>'
    b += f'<path d="M380,150 h270 v230 h-270 z" fill="#b9bec9" {st(4)}/>'
    b += f'<path d="M380,196 h270 M380,246 h270 M380,296 h270 M470,150 v46 M560,150 v46 M510,196 v50 M600,196 v50 M450,246 v50 M550,246 v50" {st(2.5, "#8d93a3")}/>'
    b += f'<path d="M500,170 l14,22 l-16,18 l20,26 l-10,18" fill="none" {st(5)}/>'
    b += f'<path d="M506,214 q60,10 76,120 q4,30 -40,30 q-10,-90 -44,-134 z" fill="#3aa0f0" {st(4)}/><path d="M528,236 q30,40 34,96" fill="none" stroke="#bfe6ff" stroke-width="5" stroke-linecap="round"/>'
    b += '<g transform="translate(596,196)"><path d="M0,-14 l14,24 h-28 z" fill="#ffd23f" ' + st(3) + f'/><path d="M0,-4 v8" {st(3)}/><circle cx="0" cy="7.5" r="1.6" fill="{O}"/></g>'
    b += '</g>'
    b += f'<path d="M250,-10 L170,370 M470,-10 L390,370" {st(10)}/><path d="M250,-10 L170,370 M470,-10 L390,370" stroke="#fff" stroke-width="4"/>'
    # hero: the ball in a hard hat, incoming
    b += trail("M660,30 Q520,-10 352,96")
    b += star(320, 122, 66, 44, 12, "#fff", 0.15, 4)
    b += ball(320, 126, 30)
    b += f'<path d="M286,112 a34,32 0 0 1 68,0 z" fill="#ffd23f" {st(4)}/><path d="M278,112 h84" {st(8)}/><path d="M278,112 h84" stroke="#ffb020" stroke-width="3" stroke-linecap="round"/><path d="M320,82 v28" {st(3)}/>'
    return wrap(b, cp)


# ---------------------------------------------------------------- 8 Cannon Duel
def cannon(x, y, s=1, flip=False, col="#3b4160"):
    f = -1 if flip else 1
    return (f'<g transform="translate({x},{y}) scale({f * s},{s})">'
            f'<g transform="rotate(-28)"><rect x="-26" y="-22" width="112" height="44" rx="12" fill="{col}" {st(4 / s)}/><rect x="74" y="-27" width="18" height="54" rx="6" fill="{col}" {st(4 / s)}/><rect x="-4" y="-22" width="10" height="44" fill="#ffd23f" {st(3 / s)}/><circle cx="-26" cy="0" r="12" fill="{col}" {st(4 / s)}/></g>'
            f'<path d="M-44,40 h74 l-12,-30 h-50 z" fill="#8a5a2e" {st(4 / s)}/>'
            f'<circle cx="-6" cy="40" r="26" fill="#c98a4a" {st(4 / s)}/><circle cx="-6" cy="40" r="7" fill="{O}"/>'
            f'<path d="M-6,14 v52 M-32,40 h52 M-24,22 l36,36 M12,22 l-36,36" {st(3 / s)}/></g>')


def cannon_duel():
    cp = ('<clipPath id="c1"><polygon points="0,0 240,0 190,360 0,360"/></clipPath>'
          '<clipPath id="c2"><polygon points="240,0 450,0 400,360 190,360"/></clipPath>'
          '<clipPath id="c3"><polygon points="450,0 640,0 640,360 400,360"/></clipPath>')
    # hill forts
    b = '<g clip-path="url(#c1)">'
    b += f'<rect width="260" height="360" fill="#7fd0ff"/>' + cloud(60, 46, .6) + cloud(190, 90, .5)
    b += f'<path d="M-10,220 q110,-70 270,-20 v170 h-270 z" fill="#5fbf4a" {st(4)}/>'
    b += f'<path d="M90,196 v-84 h-10 v-20 h14 v10 h12 v-10 h14 v10 h12 v-10 h14 v20 h-10 v84 z" fill="#c9ced8" {st(4)}/><rect x="110" y="126" width="12" height="20" rx="6" fill="{O}"/><path d="M118,92 v-34" {st(3)}/><polygon points="118,58 144,66 118,76" fill="#ff4d5e" {st(3)}/>'
    b += f'<path d="M150,196 v-44 h8 v-8 h8 v8 h8 v-8 h8 v8 h8 v44 z" fill="#aeb4c2" {st(4)}/>'
    b += '</g>'
    # pirate bay
    b += '<g clip-path="url(#c2)">'
    b += f'<rect x="180" width="280" height="360" fill="#ff9a5a"/><circle cx="330" cy="150" r="44" fill="#ffe08a" {st(4)}/>'
    b += f'<path d="M180,196 q20,-12 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 v170 h-290 z" fill="#2f7fd0" {st(4)}/>'
    b += '<g transform="translate(70,62) scale(.78)">'
    b += f'<path d="M268,196 q10,34 40,34 h60 q26,0 34,-40 h-40 v-10 h-60 v16 z" fill="#7a4424" {st(4)}/>'
    b += f'<path d="M330,186 v-110" {st(5)}/><path d="M292,94 q40,-14 78,0 q-8,36 0,66 q-40,-12 -78,0 q8,-34 0,-66 z" fill="#fff" {st(4)}/><path d="M298,112 q32,-8 66,0 M298,136 q32,-8 66,0" stroke="#e8343f" stroke-width="7" fill="none"/>'
    b += f'<polygon points="330,76 330,58 356,67" fill="{O}"/></g>'
    b += '</g>'
    # space battleships
    b += '<g clip-path="url(#c3)">'
    b += f'<rect x="390" width="260" height="360" fill="#171a4a"/>' + stars([(x, y, r) for x, y, r in SKYDOTS if x > 400] + [(470, 200, 1.5), (600, 180, 2), (520, 150, 1.3)])
    b += f'<circle cx="610" cy="250" r="110" fill="#5a6ad8" {st(4)}/><path d="M520,220 q60,30 130,10 M510,262 q70,30 140,8" fill="none" stroke="#8a98f0" stroke-width="8" stroke-linecap="round"/>'
    b += f'<path d="M452,150 l60,-34 h110 l24,18 v24 l-30,18 h-150 z" fill="#8f96b8" {st(4)}/><path d="M512,116 l10,-20 h44 l8,20" fill="#6b7296" {st(4)}/><path d="M486,150 h120" {st(3)}/>'
    for x in (520, 546, 572, 598):
        b += f'<rect x="{x}" y="128" width="12" height="9" fill="#ffe08a" {st(2)}/>'
    b += f'<path d="M646,140 h24 M646,152 h30" stroke="#4fe3d0" stroke-width="6" stroke-linecap="round"/>'
    b += '</g>'
    b += f'<path d="M240,-10 L190,370 M450,-10 L400,370" {st(10)}/><path d="M240,-10 L190,370 M450,-10 L400,370" stroke="#fff" stroke-width="4"/>'
    # foreground: two cannons facing off, the ball crossing
    b += f'<path d="M-10,372 v-52 q80,-30 170,0 v52 z" fill="#3a8a3a" {st(4)}/><path d="M650,372 v-52 q-80,-30 -170,0 v52 z" fill="#3a3f78" {st(4)}/>'
    b += cannon(84, 290, 1.15) + cannon(556, 290, 1.15, flip=True, col="#7a2f3a")
    b += star(196, 222, 34, 16, 9, "#ffb020", 0.2, 3.5) + star(196, 222, 18, 8, 8, "#fff3b0", 0.5, 0)
    b += trail("M214,208 Q320,-30 428,146")
    b += ball(436, 158, 17)
    return wrap(b, cp)


# ---------------------------------------------------------------- 9 Carnival Derby
def carnival_derby():
    b = rays(320, 420, "#fff0c2", "#ffe39a", 18, 0.05)
    lanes = [(40, "#e8343f"), (240, "#2f7fd0"), (440, "#2fae6a")]
    for x, c in lanes:
        b += f'<rect x="{x}" y="46" width="160" height="330" fill="#fff" {st(4)}/>'
        for k in range(7):
            b += f'<path d="M{x},{96 + k * 42} h160" {st(2.5, "#d9d2bd")}/>'
        b += f'<rect x="{x}" y="46" width="160" height="14" fill="{c}" {st(4)}/>'
    # finish banner
    b += f'<rect x="-10" y="6" width="660" height="34" fill="#fff" {st(4)}/>'
    for i in range(0, 34):
        for j in range(2):
            if (i + j) % 2 == 0:
                b += f'<rect x="{-10 + i * 20}" y="{6 + j * 17}" width="20" height="17" fill="{O}"/>'
    b += f'<rect x="-10" y="6" width="660" height="34" fill="none" {st(4)}/>'
    # horse (lane 1) - leading
    b += ('<g transform="translate(74,92) scale(1.25)">'
          f'<path d="M0,84 C-6,40 4,6 30,-10 L26,-32 L42,-16 C62,-12 82,12 90,36 C92,48 82,54 72,50 C62,42 52,42 44,44 C38,58 42,74 46,84 Z" fill="#b5713a" {st(3.4)}/>'
          f'<path d="M24,-14 C2,0 -10,36 -4,84 L10,84 C6,40 14,10 30,-4 Z" fill="#5a3215" {st(3)}/>'
          f'<circle cx="52" cy="10" r="5" fill="{O}"/><circle cx="54" cy="8" r="1.6" fill="#fff"/><path d="M80,40 q-6,4 -12,0" fill="none" {st(2.6)}/><circle cx="84" cy="30" r="2" fill="{O}"/>'
          f'<path d="M36,30 q16,6 40,-2 M48,44 l-6,-14" fill="none" {st(3, "#e8343f")}/>'
          f'<path d="M-8,84 h60 v14 h-60 z" fill="#e8343f" {st(3.4)}/></g>')
    # clown (lane 2)
    b += ('<g transform="translate(320,210)">'
          f'<circle cx="-44" cy="-6" r="24" fill="#ff8a2a" {st(4)}/><circle cx="44" cy="-6" r="24" fill="#ff8a2a" {st(4)}/>'
          f'<circle cx="0" cy="0" r="46" fill="#fff" {st(4)}/>'
          f'<path d="M-16,-44 l16,-40 l16,40 z" fill="#2f7fd0" {st(4)}/><circle cx="0" cy="-86" r="7" fill="#ffd23f" {st(3)}/>'
          f'<path d="M-24,-22 v14 M-31,-15 h14 M24,-22 v14 M17,-15 h14" {st(4, "#2f7fd0")}/><circle cx="-24" cy="-15" r="4" fill="{O}"/><circle cx="24" cy="-15" r="4" fill="{O}"/>'
          f'<ellipse cx="0" cy="22" rx="26" ry="18" fill="#e8343f" {st(4)}/><ellipse cx="0" cy="22" rx="16" ry="10" fill="{O}"/>'
          f'<circle cx="0" cy="-2" r="10" fill="#e8343f" {st(3.5)}/></g>')
    # water stream into the clown's mouth
    b += f'<path d="M250,372 Q262,280 316,236" fill="none" {st(12)}/><path d="M250,372 Q262,280 316,236" fill="none" stroke="#4fc3ff" stroke-width="6" stroke-linecap="round"/>'
    # rocket (lane 3)
    b += ('<g transform="translate(520,200)">'
          f'<path d="M-14,60 q14,50 14,70 q0,-20 14,-70 z" fill="#ffb020" {st(4)}/><path d="M-6,60 q6,26 6,40 q0,-14 6,-40 z" fill="#fff3b0"/>'
          f'<path d="M-26,40 l-22,30 l26,-8 z M26,40 l22,30 l-26,-8 z" fill="#e8343f" {st(4)}/>'
          f'<path d="M0,-80 q34,40 28,140 h-56 q-6,-100 28,-140 z" fill="#fff" {st(4)}/><path d="M0,-80 q16,18 22,44 h-44 q6,-26 22,-44 z" fill="#e8343f" {st(4)}/>'
          f'<circle cx="0" cy="0" r="13" fill="#7fd0ff" {st(4)}/><path d="M-27,36 h54" {st(3)}/></g>')
    # lane numbers + ball
    for i, (x, c) in enumerate(lanes):
        b += f'<circle cx="{x + 22}" cy="336" r="16" fill="{c}" {st(3.5)}/><text x="{x + 22}" y="344" font-family="Poppins" font-weight="800" font-size="22" text-anchor="middle" fill="#fff">{i + 1}</text>'
    b += star(170, 318, 30, 14, 9, "#ffd23f", 0.2, 3.5) + ball(170, 318, 15)
    return wrap(b)


# ---------------------------------------------------------------- 10 Carnival Booth
def can(x, y, s=1, c="#e8343f", rot=0):
    return (f'<g transform="translate({x},{y}) rotate({rot}) scale({s})"><rect x="-22" y="-34" width="44" height="68" rx="4" fill="#c9ced8" {st(4 / s)}/>'
            f'<rect x="-22" y="-20" width="44" height="38" fill="{c}" {st(3.5 / s)}/><ellipse cx="0" cy="-34" rx="22" ry="6" fill="#e6e9f0" {st(3.5 / s)}/>'
            f'<circle cx="0" cy="-1" r="10" fill="#fff3b0" {st(3 / s)}/></g>')


def carnival_booth():
    b = f'<rect width="{W}" height="{H}" fill="#56c7e8"/>'
    # painted backdrop sun + waves
    b += star(520, 120, 60, 40, 12, "#ffd23f", 0.1, 4) + f'<circle cx="520" cy="120" r="34" fill="#ffe98a" {st(4)}/>'
    b += cloud(120, 130, .8)
    # ducks rail
    b += f'<path d="M-10,214 q20,-16 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 v40 h-680 z" fill="#2f7fd0" {st(4)}/>'
    b += duck(110, 196, .9) + duck(250, 196, .9, "#ff6fa8") + duck(600, 196, .9, "#fff")
    # shelf
    b += f'<rect x="-10" y="296" width="660" height="22" fill="#b5713a" {st(4)}/><rect x="-10" y="318" width="660" height="60" fill="#7a4424" {st(4)}/>'
    b += can(90, 262, 1, "#e8343f") + can(190, 262, 1, "#2fae6a") + can(540, 262, 1, "#ffb020")
    # the hit
    b += star(384, 236, 52, 26, 10, "#ffe45c", 0.2, 4)
    b += can(440, 180, 1.1, "#2f7fd0", 38) + can(330, 150, .9, "#e8343f", -50)
    b += trail("M-10,330 Q190,250 366,240")
    b += ball(384, 236, 16)
    # bell top right corner
    b += f'<path d="M286,70 q0,-34 26,-34 q26,0 26,34 l8,12 h-68 z" fill="#ffd23f" {st(4)}/><circle cx="312" cy="88" r="7" fill="#ffb020" {st(3)}/>'
    # canopy
    for i in range(0, 9):
        c = "#e8343f" if i % 2 == 0 else "#fff"
        b += f'<path d="M{-10 + i * 74},-4 h74 v40 q-37,30 -74,0 z" fill="{c}" {st(4)}/>'
    return wrap(b)


# ---------------------------------------------------------------- 11 Wedge Ladder
def wedge_ladder():
    b = '<defs><linearGradient id="sr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5aa9f0"/><stop offset=".7" stop-color="#ffc98a"/><stop offset="1" stop-color="#ffe9a8"/></linearGradient></defs>'
    b += f'<rect width="{W}" height="{H}" fill="url(#sr)"/>'
    b += f'<circle cx="320" cy="150" r="58" fill="#fff3b0" {st(4)}/>'
    b += cloud(596, 58, .55)
    b += f'<path d="M-10,150 h660 v230 h-660 z" fill="#6fbf4f" {st(4)}/>'
    # control tower
    b += f'<path d="M92,150 l6,-70 h20 l6,70 z" fill="#e6e9f0" {st(4)}/><path d="M84,80 h48 l-6,-24 h-36 z" fill="#7fd0ff" {st(4)}/><path d="M108,56 v-16" {st(3)}/><circle cx="108" cy="38" r="5" fill="#ff4d5e" {st(2.5)}/>'
    # hot-air balloon
    b += '<g transform="translate(-318,0)">'
    b += f'<path d="M520,36 q40,0 40,40 q0,26 -28,50 h-24 q-28,-24 -28,-50 q0,-40 40,-40 z" fill="#e8343f" {st(4)}/><path d="M520,36 q16,40 6,90 M520,36 q-16,40 -6,90" fill="none" {st(3, "#ffd23f")}/><rect x="510" y="134" width="20" height="14" fill="#b5713a" {st(3)}/><path d="M508,126 l4,8 M532,126 l-4,8" {st(2.5)}/></g>'
    # runway as ladder: perspective trapezoid with rungs
    xl0, xr0, xl1, xr1, y0, y1 = 300, 340, 120, 520, 150, 372
    b += f'<polygon points="{xl0},{y0} {xr0},{y0} {xr1},{y1} {xl1},{y1}" fill="#4a4f66" {st(4)}/>'
    rungs = [(.08, .2, "#ff6fa8", "70"), (.2, .38, "#ffd23f", "60"), (.38, .64, "#4fe3d0", "50"), (.64, 1.0, "#8fe06a", "40")]
    for t0, t1, c, n in rungs:
        def X(t, left):
            return (xl0 + (xl1 - xl0) * t) if left else (xr0 + (xr1 - xr0) * t)
        ya, yb = y0 + (y1 - y0) * t0, y0 + (y1 - y0) * t1
        pad = 0.12
        b += (f'<polygon points="{X(t0, 1) + (X(t0, 0) - X(t0, 1)) * pad:.0f},{ya + 3:.0f} {X(t0, 0) - (X(t0, 0) - X(t0, 1)) * pad:.0f},{ya + 3:.0f} '
              f'{X(t1, 0) - (X(t1, 0) - X(t1, 1)) * pad:.0f},{yb - 3:.0f} {X(t1, 1) + (X(t1, 0) - X(t1, 1)) * pad:.0f},{yb - 3:.0f}" fill="{c}" {st(3.5)}/>')
        fs = 14 + 60 * (t1 - t0) + 26 * t0
        b += f'<text x="320" y="{(ya + yb) / 2 + fs * .36:.0f}" font-family="Poppins" font-weight="800" font-size="{fs:.0f}" text-anchor="middle" fill="{O}">{n}</text>'
    # ball dropping onto the 50 rung
    b += trail("M650,250 Q520,-90 380,250")
    b += star(378, 264, 28, 13, 9, "#fff", 0.2, 3.5) + ball(378, 260, 13)
    # up arrow (climb)
    b += f'<path d="M64,330 v-86" {st(16)}/><polygon points="36,256 64,214 92,256" fill="#fff" {st(4)}/><path d="M64,330 v-80" stroke="#fff" stroke-width="8" stroke-linecap="round"/>'
    return wrap(b)


# ---------------------------------------------------------------- 12 Golf Bowling
def pin(x, y, s=1, rot=0):
    return (f'<g transform="translate({x},{y}) rotate({rot}) scale({s})"><path d="M0,-70 q16,0 14,22 q-2,14 6,34 q14,36 0,74 h-40 q-14,-38 0,-74 q8,-20 6,-34 q-2,-22 14,-22 z" fill="#fff" {st(4 / s)}/>'
            f'<path d="M-13,-30 q13,6 26,0 M-11,-20 q11,5 22,0" fill="none" stroke="#e8343f" stroke-width="5" stroke-linecap="round"/></g>')


def golf_bowling():
    b = rays(330, 150, "#ffe1a8", "#ffd58c", 16, 0.2)
    # window + block
    b += f'<rect x="30" y="30" width="110" height="96" rx="6" fill="#9fdcff" {st(5)}/><path d="M85,30 v96 M30,78 h110" {st(4)}/>' + cloud(74, 60, .35, w=3)
    b += f'<rect x="530" y="150" width="70" height="70" rx="6" fill="#2fae6a" {st(4)}/><text x="565" y="204" font-family="Poppins" font-weight="800" font-size="46" text-anchor="middle" fill="#fff">A</text>'
    # floor + rug lane
    b += f'<path d="M-10,218 h660 v160 h-660 z" fill="#d9a35f" {st(4)}/><path d="M-10,270 h660 M-10,326 h660" {st(2.5, "#b9803f")}/>'
    b += f'<polygon points="250,218 410,218 560,372 100,372" fill="#2f5fd0" {st(4)}/><polygon points="270,218 390,218 520,372 140,372" fill="#4f8af0"/>'
    for t in (.25, .55, .85):
        y = 218 + 154 * t
        b += f'<circle cx="330" cy="{y:.0f}" r="{4 + 8 * t:.0f}" fill="#fff"/>'
    # pins flying
    b += star(330, 176, 70, 36, 12, "#ffe45c", 0.1, 4)
    b += pin(330, 110, 1.0, 0) + pin(236, 130, .95, -48) + pin(430, 126, .95, 52) + pin(170, 210, .8, -96) + pin(498, 80, .8, 110) + pin(280, 52, .7, -20) + pin(392, 44, .7, 160)
    b += trail("M100,372 Q250,300 316,214")
    b += ball(330, 196, 22)
    return wrap(b)


GAMES = [
    ("zombies", "Golf Zombies", golf_zombies),
    ("shape-it", "Shape It", shape_it),
    ("zombie-siege", "Zombie Siege", zombie_siege),
    ("island-hopper", "Island Hopper", island_hopper),
    ("horse", "Golf HORSE", horse),
    ("shooting-gallery", "Shooting Gallery", shooting_gallery),
    ("trouble-shooters", "Trouble Shooters", trouble_shooters),
    ("cannon-duel", "Cannon Duel", cannon_duel),
    ("carnival-derby", "Carnival Derby", carnival_derby),
    ("carnival-booth", "Carnival Booth", carnival_booth),
    ("wedge-ladder", "Wedge Ladder", wedge_ladder),
    ("golf-bowling", "Golf Bowling", golf_bowling),
]

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "out"
    os.makedirs(out, exist_ok=True)
    for key, name, fn in GAMES:
        p = f"{out}/{key}.svg"
        open(p, "w").write(fn())
        subprocess.run(["rsvg-convert", "-w", "1280", p, "-o", f"{out}/{key}.png"], check=True)
    print("ok")
