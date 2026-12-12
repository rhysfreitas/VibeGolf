# Shooting Gallery concept book 1: Backwoods Camp. White pages, vector, landscape letter.
import json, math, sys
import cairocffi as cairo
from data import TIERS, CAM, YD, targets, screen

OUT = sys.argv[1] if len(sys.argv) > 1 else 'Shooting-Gallery-Backwoods-Camp-concept-book.pdf'
W, H = 792, 612
TS = targets()
ODDS = json.load(open('odds.json'))
FL = json.load(open('flights.json'))
INK = (0.13, 0.14, 0.16); GREY = (0.45, 0.47, 0.5); LIGHT = (0.8, 0.81, 0.83)
RED = (0.84, 0.16, 0.13); GOLD = (0.83, 0.6, 0.08); BLUE = (0.14, 0.42, 0.78); GREEN = (0.2, 0.5, 0.28)
FONT = 'DejaVu Sans'
surf = cairo.PDFSurface(OUT, W, H)
c = cairo.Context(surf)
PAGE = [0]

def col(rgb, a=1.0): c.set_source_rgba(rgb[0], rgb[1], rgb[2], a)
def font(size, bold=False, italic=False):
    c.select_font_face(FONT, cairo.FONT_SLANT_ITALIC if italic else cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size)
def tw(s, size, bold=False):
    font(size, bold); return c.text_extents(s)[4]
def text(x, y, s, size=9, bold=False, color=INK, align='l', italic=False):
    font(size, bold, italic); w = c.text_extents(s)[4]
    if align == 'c': x -= w / 2
    elif align == 'r': x -= w
    col(color); c.move_to(x, y); c.show_text(s); return w
def wrap(s, size, maxw, bold=False):
    words, lines, cur = s.split(), [], ''
    for w_ in words:
        t = (cur + ' ' + w_).strip()
        if tw(t, size, bold) <= maxw: cur = t
        else:
            if cur: lines.append(cur)
            cur = w_
    if cur: lines.append(cur)
    return lines
def para(x, y, s, size=9, maxw=300, lead=1.38, bold=False, color=INK):
    for ln in wrap(s, size, maxw, bold):
        text(x, y, ln, size, bold, color); y += size * lead
    return y
def line(x1, y1, x2, y2, color=INK, lw=0.7, dash=None):
    col(color); c.set_line_width(lw); c.set_dash(dash or []); c.move_to(x1, y1); c.line_to(x2, y2); c.stroke(); c.set_dash([])
def rect(x, y, w, h, fill=None, stroke=None, lw=0.7, r=0):
    c.new_path()
    if r:
        c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
        c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); c.close_path()
    else: c.rectangle(x, y, w, h)
    if fill: col(*fill) if isinstance(fill[0], tuple) else col(fill); c.fill_preserve() if stroke else c.fill()
    if stroke: col(stroke); c.set_line_width(lw); c.stroke()
    c.new_path()
def circle(x, y, r, fill=None, stroke=None, lw=0.7):
    c.new_path(); c.arc(x, y, r, 0, 2 * math.pi)
    if fill: col(fill); c.fill_preserve() if stroke else c.fill()
    if stroke: col(stroke); c.set_line_width(lw); c.stroke()
    c.new_path()
def poly(pts, fill=None, stroke=None, lw=0.7, close=True):
    c.new_path(); c.move_to(*pts[0])
    for p in pts[1:]: c.line_to(*p)
    if close: c.close_path()
    if fill: col(*fill) if isinstance(fill[0], tuple) else col(fill); c.fill_preserve() if stroke else c.fill()
    if stroke: col(stroke); c.set_line_width(lw); c.stroke()
    c.new_path()
def arrow(x1, y1, x2, y2, color=INK, lw=1.0, head=5):
    line(x1, y1, x2, y2, color, lw); a = math.atan2(y2 - y1, x2 - x1)
    poly([(x2, y2), (x2 - head * math.cos(a - 0.4), y2 - head * math.sin(a - 0.4)), (x2 - head * math.cos(a + 0.4), y2 - head * math.sin(a + 0.4))], fill=color)
def star(x, y, r, color=RED):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5; rr = r if i % 2 == 0 else r * 0.45
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
    poly(pts, fill=color)
def header(title, sub=None):
    PAGE[0] += 1
    text(36, 40, title, 17, True)
    yy_ = 56
    if sub:
        for ln in wrap(sub, 9.2, W - 72): text(36, yy_, ln, 9.2, color=GREY); yy_ += 12
    line(36, yy_ - 4, W - 36, yy_ - 4, LIGHT, 0.8)
    text(36, H - 22, 'VibeGolf · Shooting Gallery · Backwoods Camp · concept book 1 · 12 December 2026', 7, color=GREY)
    text(W - 36, H - 22, 'page %d' % PAGE[0], 7, color=GREY, align='r')
def newpage(): c.show_page()

# ------------------------------------------------------------------ the scene from the tee
def wob(u, k=1.0, ph=0.0): return 0.004 * k * math.sin(u * 23 + ph) + 0.0025 * k * math.sin(u * 61 + ph * 2)
def icon(kind, x, y, w, h, lw):
    """a simple line drawing inside the box centred (x, y), size w x h (points)"""
    col(INK); c.set_line_width(lw); c.new_path()
    def st(fill=(1, 1, 1)):
        col(fill); c.fill_preserve(); col(INK); c.set_line_width(lw); c.stroke()
    if kind == 'critter':
        c.new_path(); c.save(); c.translate(x, y + h * 0.12); c.scale(w * 0.46, h * 0.36); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); st()
        circle(x + w * 0.2, y - h * 0.24, min(w, h) * 0.2, fill=(1, 1, 1), stroke=INK, lw=lw)
        circle(x + w * 0.1, y - h * 0.42, min(w, h) * 0.07, fill=(1, 1, 1), stroke=INK, lw=lw); circle(x + w * 0.31, y - h * 0.42, min(w, h) * 0.07, fill=(1, 1, 1), stroke=INK, lw=lw)
    elif kind == 'round':
        circle(x, y + h * 0.04, min(w, h) * 0.44, fill=(1, 1, 1), stroke=INK, lw=lw); line(x + min(w, h) * 0.44, y, x + w * 0.5, y - h * 0.2, INK, lw * 1.6)
    elif kind == 'wide':
        c.new_path(); c.save(); c.translate(x, y); c.scale(w * 0.5, h * 0.36); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); st()
        line(x - w * 0.34, y - h * 0.02, x + w * 0.34, y - h * 0.02, INK, lw * 0.7)
    elif kind == 'box':
        rect(x - w * 0.46, y - h * 0.3, w * 0.92, h * 0.74, fill=(1, 1, 1), stroke=INK, lw=lw, r=1.5); line(x - w * 0.46, y - h * 0.08, x + w * 0.46, y - h * 0.08, INK, lw * 0.7)
        line(x - w * 0.12, y - h * 0.3, x - w * 0.12, y - h * 0.44, INK, lw); line(x + w * 0.12, y - h * 0.3, x + w * 0.12, y - h * 0.44, INK, lw); line(x - w * 0.12, y - h * 0.44, x + w * 0.12, y - h * 0.44, INK, lw)
    elif kind == 'tall':
        rect(x - w * 0.26, y - h * 0.3, w * 0.52, h * 0.78, fill=(1, 1, 1), stroke=INK, lw=lw, r=1.5); circle(x, y - h * 0.36, min(w, h) * 0.15, fill=(1, 1, 1), stroke=INK, lw=lw)
    elif kind == 'tent':
        poly([(x, y - h * 0.46), (x + w * 0.48, y + h * 0.46), (x - w * 0.48, y + h * 0.46)], fill=(1, 1, 1), stroke=INK, lw=lw); line(x, y - h * 0.46, x, y + h * 0.46, INK, lw * 0.7)
    elif kind == 'fire':
        c.move_to(x, y - h * 0.48); c.curve_to(x + w * 0.42, y - h * 0.05, x + w * 0.3, y + h * 0.36, x, y + h * 0.36); c.curve_to(x - w * 0.3, y + h * 0.36, x - w * 0.42, y - h * 0.05, x, y - h * 0.48); st((1.0, 0.95, 0.85))
        line(x - w * 0.44, y + h * 0.46, x + w * 0.44, y + h * 0.3, INK, lw * 1.5); line(x - w * 0.44, y + h * 0.3, x + w * 0.44, y + h * 0.46, INK, lw * 1.5)
    elif kind == 'barrel':
        rect(x - w * 0.36, y - h * 0.44, w * 0.72, h * 0.88, fill=(1, 1, 1), stroke=INK, lw=lw, r=min(w, h) * 0.16)
        line(x - w * 0.36, y - h * 0.2, x + w * 0.36, y - h * 0.2, INK, lw * 0.7); line(x - w * 0.36, y + h * 0.2, x + w * 0.36, y + h * 0.2, INK, lw * 0.7)
    elif kind == 'door':
        rect(x - w * 0.36, y - h * 0.47, w * 0.72, h * 0.94, fill=(1, 1, 1), stroke=INK, lw=lw); poly([(x - w * 0.46, y - h * 0.47), (x, y - h * 0.62), (x + w * 0.46, y - h * 0.47)], fill=(1, 1, 1), stroke=INK, lw=lw)
        circle(x + w * 0.22, y + h * 0.08, min(w, h) * 0.035, fill=INK)
    elif kind == 'window':
        rect(x - w * 0.3, y - h * 0.44, w * 0.6, h * 0.88, fill=(1, 1, 1), stroke=INK, lw=lw); line(x, y - h * 0.44, x, y + h * 0.44, INK, lw * 0.6); line(x - w * 0.3, y, x + w * 0.3, y, INK, lw * 0.6)
        rect(x - w * 0.48, y - h * 0.44, w * 0.16, h * 0.88, fill=(0.93, 0.93, 0.93), stroke=INK, lw=lw); rect(x + w * 0.32, y - h * 0.44, w * 0.16, h * 0.88, fill=(0.93, 0.93, 0.93), stroke=INK, lw=lw)
    elif kind == 'tri':
        poly([(x, y - h * 0.46), (x + w * 0.46, y + h * 0.42), (x - w * 0.46, y + h * 0.42)], fill=(1, 1, 1), stroke=INK, lw=lw * 1.8)
    elif kind == 'bird':
        c.new_path(); c.save(); c.translate(x - w * 0.04, y + h * 0.06); c.scale(w * 0.36, h * 0.4); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); st()
        poly([(x + w * 0.28, y - h * 0.08), (x + w * 0.5, y - h * 0.0), (x + w * 0.28, y + h * 0.1)], fill=(1, 1, 1), stroke=INK, lw=lw)
        line(x - w * 0.2, y + h * 0.0, x + w * 0.05, y + h * 0.22, INK, lw * 0.7)

def scene(ox, oy, S, numbers=True, grey=False, labels=True, hi=None):
    """ox, oy: where screen (u=0, v=0) sits on the page; S: points per unit of tan(angle)"""
    P = lambda u, v: (ox + S * u, oy - S * v)
    def band(vt, vb, fill, k=1.0, ph=0.0, u0=-0.56, u1=0.56, edge=None):
        pts = []
        n = 80
        for i in range(n + 1):
            u = u0 + (u1 - u0) * i / n; pts.append(P(u, vt + wob(u, k, ph)))
        top = list(pts)
        pts += [P(u1, vb), P(u0, vb)]
        poly(pts, fill=fill)
        if edge: poly(top, stroke=edge, lw=0.5, close=False)
    a = 0.55 if grey else 1.0
    lwS = max(0.35, S / 900.0)
    # ridge and far hills
    hill = [P(-0.56, 0.0)]
    for i in range(81):
        u = -0.56 + 1.12 * i / 80; hill.append(P(u, 0.066 + 0.012 * math.sin(u * 7 + 1) + 0.006 * math.sin(u * 19)))
    hill.append(P(0.56, 0.0)); poly(hill, fill=((0.9, 0.93, 0.88), a), stroke=(0.6, 0.66, 0.58), lw=0.5)
    far = []
    for i in range(81):
        u = -0.56 + 1.12 * i / 80; far.append(P(u, 0.118 + 0.03 * abs(math.sin(u * 5.2 + 0.4)) + 0.008 * math.sin(u * 31)))
    poly(far, stroke=(0.72, 0.74, 0.78), lw=0.5, close=False)
    # tree line slope
    band(0.006, -0.07, ((0.86, 0.92, 0.84), a), 1.0, 0.7, edge=(0.55, 0.66, 0.55))
    # pines along the tree line (behind the sheds and the cabin's sides)
    import random
    rnd = random.Random(5)
    for i in range(46):
        u = -0.55 + 1.1 * (i + rnd.random() * 0.6) / 46
        if abs(u) < 0.235: continue
        hgt = 0.075 + rnd.random() * 0.06; wdt = 0.016 + rnd.random() * 0.008; base = 0.004 + wob(u, 1, 0.7)
        for k in range(3):
            y0 = base + hgt * (0.12 + 0.26 * k); y1 = base + hgt * (0.5 + 0.25 * k); ww = wdt * (1 - 0.24 * k)
            poly([P(u - ww, y0), P(u + ww, y0), P(u, y1)], fill=((0.8, 0.89, 0.8), a), stroke=(0.5, 0.63, 0.52), lw=0.35)
        line(*P(u, base), *P(u, base + hgt * 0.14), (0.5, 0.45, 0.4), 0.6)
    # cabin: a long low log cabin, porch deck, shallow roof
    cw = 0.232
    poly([P(-cw, -0.066), P(cw, -0.066), P(cw, 0.093), P(-cw, 0.093)], fill=((0.97, 0.94, 0.89), a), stroke=(0.45, 0.36, 0.28), lw=0.8)
    for k in range(1, 12):
        v = -0.066 + 0.159 * k / 12; line(*P(-cw, v), *P(cw, v), (0.8, 0.72, 0.62), 0.35)
    poly([P(-cw - 0.018, 0.093), P(cw + 0.018, 0.093), P(cw - 0.012, 0.11), P(-cw + 0.012, 0.11)], fill=((0.88, 0.86, 0.84), a), stroke=(0.4, 0.38, 0.36), lw=0.8)
    # sheds terrace and cabin terrace
    band(-0.066, -0.16, ((0.88, 0.94, 0.85), a), 0.7, 2.1, edge=(0.55, 0.66, 0.55))
    poly([P(-cw - 0.012, -0.066), P(cw + 0.012, -0.066), P(cw + 0.012, -0.082), P(-cw - 0.012, -0.082)], fill=((0.93, 0.88, 0.8), a), stroke=(0.45, 0.36, 0.28), lw=0.6)
    for k in range(9):
        u = -cw + 2 * cw * k / 8; line(*P(u, -0.066), *P(u, -0.082), (0.45, 0.36, 0.28), 0.4)
    # yard, camp clearing, creek
    band(-0.158, -0.262, ((0.9, 0.95, 0.87), a), 0.8, 3.3, edge=(0.55, 0.66, 0.55))
    band(-0.262, -0.352, ((0.96, 0.93, 0.86), a), 0.8, 4.4, edge=(0.66, 0.6, 0.5))
    band(-0.352, -0.398, ((0.86, 0.93, 0.98), a), 1.2, 5.0, edge=(0.45, 0.62, 0.78))
    for k in range(14):
        u = -0.52 + 1.04 * k / 13; v = -0.372 + 0.006 * math.sin(k * 2.1)
        poly([P(u - 0.02, v), P(u - 0.007, v + 0.004), P(u + 0.007, v), P(u + 0.02, v + 0.004)], stroke=(0.45, 0.62, 0.78), lw=0.4, close=False)
    # clothesline poles and the fence line give the yard some structure
    line(*P(0.1, -0.15), *P(0.1, -0.075), (0.45, 0.36, 0.28), 0.6); line(*P(0.22, -0.15), *P(0.22, -0.075), (0.45, 0.36, 0.28), 0.6); line(*P(0.1, -0.08), *P(0.22, -0.08), (0.45, 0.36, 0.28), 0.4)
    # the deck you hit from
    poly([P(-0.56, -0.398), P(0.56, -0.398), P(0.56, -0.44), P(-0.56, -0.44)], fill=((0.93, 0.88, 0.8), a), stroke=(0.45, 0.36, 0.28), lw=0.8)
    for k in range(29):
        u = -0.56 + 1.12 * k / 28; line(*P(u, -0.398), *P(u, -0.44), (0.7, 0.6, 0.5), 0.35)
    circle(*P(0, -0.42), max(1.6, S * 0.006), fill=(1, 1, 1), stroke=INK, lw=0.7)
    # targets, far to near
    for t in sorted(TS, key=lambda q: -q['d']):
        u, v, w_, h_ = screen(t); x, y = P(u, v); w, h = S * w_, S * h_
        hidden = t['n'] == 48
        icon(t['icon'], x, y, w, h, lwS * (0.9 if not hidden else 0.6))
        r = max(1.2, min(w, h) * 0.09)
        if hi is not None and t['n'] in hi:
            circle(x, y, max(w, h) * 0.62, stroke=hi[t['n']], lw=1.4)
        if not hidden:
            circle(x, y, min(w, h) * 0.175, stroke=RED, lw=max(0.3, lwS * 0.6)); circle(x, y, r, fill=RED)
        else:
            circle(x - w * 0.08, y - h * 0.05, r * 0.6, fill=GOLD); circle(x + w * 0.08, y - h * 0.05, r * 0.6, fill=GOLD)
        if t['sur'] and t['n'] != 48 and not grey: star(x + w * 0.42, y - h * 0.42, max(2.6, S * 0.0075))
        if numbers:
            fs = max(4.6, S * 0.0098)
            lbl = str(t['n']); ww = tw(lbl, fs, True)
            rect(x - w * 0.5 - 1, y - h * 0.5 - fs * 0.35, ww + 3, fs + 1.4, fill=(1, 1, 1), stroke=INK, lw=0.35, r=1.2)
            text(x - w * 0.5 + 0.5, y - h * 0.5 + fs * 0.55, lbl, fs, True)
    if labels:
        for tier, (name, yd, pts, *_r) in TIERS.items():
            row = [t for t in TS if t['tier'] == tier]
            v = sum(screen(t)[1] for t in row if abs(t['u']) > 0.2 or tier < 4) / max(1, len([t for t in row if abs(t['u']) > 0.2 or tier < 4]))
            if tier == 4: v = -0.03
            if tier == 5: v = -0.03
            if tier == 6: v = 0.045
            if tier == 7: v = 0.092
            x, y = P(-0.565, v)
            if tier == 4: continue
            text(x - 4, y - 1, name if tier != 5 else 'Sheds', 7.2, True, align='r'); text(x - 4, y + 8, '%d yd' % yd, 6.6, color=GREY, align='r')
        x, y = P(0.57, -0.03); text(x + 2, y - 1, 'The porch', 7.2, True); text(x + 2, y + 8, '135 yd', 6.6, color=GREY)
        x, y = P(0.57, 0.118); text(x + 2, y - 1, 'The roof', 7.2, True); text(x + 2, y + 8, '155 yd', 6.6, color=GREY)
        x, y = P(0.57, 0.057); text(x + 2, y - 1, 'Windows', 7.2, True); text(x + 2, y + 8, '135 yd', 6.6, color=GREY)
        line(*P(0.24, -0.03), *P(0.565, -0.03), LIGHT, 0.4, [2, 2]); line(*P(0.14, 0.118), *P(0.565, 0.118), LIGHT, 0.4, [2, 2]); line(*P(0.19, 0.057), *P(0.565, 0.057), LIGHT, 0.4, [2, 2])

def bar(x, y, w, h, frac, color, label=None):
    rect(x, y, w, h, fill=(0.94, 0.94, 0.95)); rect(x, y, w * frac, h, fill=color)
    if label: text(x + w * frac + 4, y + h - 1.5, label, 7.5, True)

# ============================================================ page 1: cover
header('Shooting Gallery: the Backwoods Camp', 'Concept book 1. A plan to review before anything is built. Nothing in the game has changed.')
y = 92
text(36, y, 'The idea', 12, True); y += 16
y = para(36, y, 'One Shooting Gallery mini game with scenes you choose between. Each scene is a giant diorama downrange, packed with targets at every depth. '
         'Every target has a glowing dot and does its own thing when hit, and a few set off something bigger across the whole scene. '
         'It is built for a pace-based head-to-head: claim targets, steal them back, lock them with a bullseye.', 9.5, 330)
y += 8
text(36, y, 'Your picks so far (11 December)', 12, True); y += 8
rows = [('Game', 'One Shooting Gallery with selectable scenes'), ('Scenes', 'Backwoods camp, Old West town, Mechanical carnival'),
        ('First scene', 'Backwoods camp (this book)'), ('Tin Gallery', 'Reworked as the Mechanical carnival once this vision is in'),
        ('Race', 'Claim targets; a re-hit steals; a bullseye locks'), ('Must-haves', 'Lots of targets, a gag each, glowing dots, hidden surprises')]
for k, v in rows:
    y += 15; text(36, y, k, 8.5, True); text(116, y, v, 8.5); line(36, y + 5, 366, y + 5, LIGHT, 0.4)
y += 26
text(36, y, 'What the numbers say', 12, True); y += 16
y = para(36, y, 'I flew a decent amateur’s swings at both layouts with the game’s own physics (the same simulated miss the mini games use). '
         'Today’s Tin Gallery is thin in two ways: 12 targets, and most swings hit nothing. More targets alone would not fix a race; the hit rate has to come up too. '
         'So the camp’s targets are bigger as well as far more numerous, and they are packed so a miss often hits a neighbour.', 9.5, 330)
# right: thumbnail + numbers
x0 = 400
text(x0, 92, 'From the tee (full drawing on page 2)', 9, True)
rect(x0, 100, 356, 196, stroke=LIGHT, lw=0.6)
c.save(); c.rectangle(x0 + 1, 101, 354, 194); c.clip(); scene(x0 + 178, 160, 300, numbers=False, labels=False); c.restore()
yy = 322
text(x0, yy, 'Targets in the scene', 9, True); yy += 8
bar(x0, yy, 250, 11, 12 / 48.0, GREY, '12  Tin Gallery today'); yy += 15
bar(x0, yy, 250, 11, 1.0, RED, ''); text(x0 + 256, yy + 9.5, '48  Backwoods camp', 7.5, True); yy += 28
tin = ODDS['tin']; tin_any = sum(tin[k]['any'] * n for k, n in (('cans', 4), ('boards', 2), ('ducks', 5), ('bell', 1))) / 12.0
new1 = ODDS['new1']['per']; new13 = ODDS['new1.3']['per']
any1 = sum(v['any'] for v in new1.values()) / len(new1); any13 = sum(v['any'] for v in new13.values()) / len(new13)
own1 = sum(v['own'] for v in new1.values()) / len(new1); own13 = sum(v['own'] for v in new13.values()) / len(new13)
tin_own = sum(tin[k]['own'] * n for k, n in (('cans', 4), ('boards', 2), ('ducks', 5), ('bell', 1))) / 12.0
text(x0, yy, 'Swings that hit a target', 9, True); text(x0 + 130, yy, 'simulated decent amateur, aiming at each target in turn', 7.2, color=GREY); yy += 8
for lbl, f, colr in (('Tin Gallery today, Amateur', tin_any, GREY), ('Backwoods camp, Amateur', any1, RED), ('Backwoods camp, Beginner (targets 1.3×)', any13, RED)):
    bar(x0, yy, 250, 11, f, colr, '%d%%  %s' % (round(f * 100), lbl)); yy += 15
yy += 12
swings = 18
text(x0, yy, 'What that means for a 6-minute race (about %d swings each)' % swings, 9, True); yy += 14
for lbl, f in (('Tin Gallery today', tin_any), ('Camp, Amateur', any1), ('Camp, Beginner', any13)):
    text(x0, yy, lbl, 8.5); text(x0 + 150, yy, 'about %d hits each' % round(f * swings), 8.5, True); yy += 13
yy += 6
para(x0, yy, 'Estimates, not promises: they use tour-stock clubs and the game’s amateur miss, so the real numbers come from your R10 play data once there is a blockout. '
     'Page 6 has two more ways to lift the hit rate if this still feels slow.', 7.8, 356, color=GREY)
newpage()

# ============================================================ page 2: from the tee
header('From the tee', 'Every target at its true size and place as seen from the ball. Red dot = bullseye. Number = its row in the list on page 4. Star = sets off a surprise.')
scene(W / 2 + 4, 262, 585)
text(W / 2, 556, 'You hit from a lookout deck on a bluff, about 22 m above the creek, so the camp is laid out below you and every target is in clear view.', 8, color=GREY, align='c')
newpage()

# ============================================================ page 3: plan + profile + odds
header('From above and from the side', 'Seven tiers from 75 to 210 yd. The fan is 27° either side. Heights are measured from the deck you hit from.')
# plan
px, py, sc = 262, 548, 1.78   # tee position, points per metre
def PP(x, d): return (px + x * sc, py - d * sc)
poly([PP(0, 0), PP(-math.tan(math.radians(27.5)) * 212, 212), PP(math.tan(math.radians(27.5)) * 212, 212)], fill=(0.975, 0.98, 0.97), stroke=LIGHT, lw=0.5)
for yd in (50, 100, 150, 200):
    r = yd * YD * sc; c.new_path(); col(LIGHT); c.set_line_width(0.5); c.set_dash([3, 3]); c.arc(px, py, r, -math.pi / 2 - math.radians(29), -math.pi / 2 + math.radians(29)); c.stroke(); c.set_dash([])
    text(px + r * math.sin(math.radians(29.5)) + 3, py - r * math.cos(math.radians(29.5)) + 3, '%d yd' % yd, 6.5, color=GREY)
# creek, cabin
crk = [PP(-30 + 60 * i / 30, 61 + 2.2 * math.sin(i * 0.7)) for i in range(31)] + [PP(30 - 60 * i / 30, 74 + 2.2 * math.sin(i * 0.5 + 1)) for i in range(31)]
poly(crk, fill=(0.86, 0.93, 0.98), stroke=(0.45, 0.62, 0.78), lw=0.4)
rect(px - 29 * sc, py - 142 * sc, 58 * sc, 19 * sc, fill=(0.97, 0.94, 0.89), stroke=(0.45, 0.36, 0.28), lw=0.7)
text(px, py - 131 * sc, 'cabin', 6.5, color=(0.45, 0.36, 0.28), align='c')
for t in TS:
    x, y_ = PP(t['x'], t['d'] + (1.6 if t['tier'] == 5 and abs(t['u']) < 0.2 else 0))
    upper = (t['tier'] == 4 and t['n'] >= 28) or (t['tier'] == 6 and t['n'] >= 42)
    colr = RED if (t['sur'] and t['n'] != 48) else INK
    line(x - t['w'] * sc / 2, y_, x + t['w'] * sc / 2, y_, colr, 2.4 if not upper else 1.2)
    text(x, y_ - 3.2 if not upper else y_ + 8.5, str(t['n']), 5.8, True, color=colr, align='c')
for tier, (name, yd, pts, *_r) in TIERS.items():
    d = yd * YD; xx = max(abs(t['x']) + t['w'] / 2 for t in TS if t['tier'] == tier)
    x, y_ = PP(-xx, d); text(36, y_ - 1, name, 6.8, True); text(36, y_ + 7, '%d yd' % yd, 6.4, color=GREY); line(36 + max(tw(name, 6.8, True), 30) + 4, y_ - 3, x - 4, y_ - 3, LIGHT, 0.4, [2, 2])
rect(px - 16, py + 2, 32, 9, fill=(0.93, 0.88, 0.8), stroke=(0.45, 0.36, 0.28), lw=0.6); circle(px, py, 1.6, fill=(1, 1, 1), stroke=INK)
text(px, py + 22, 'lookout deck (tee)', 6.8, color=GREY, align='c')
text(36, 88, 'Plan', 11, True); text(36, 100, 'Bar = a target’s true width. Thin bar = an upper row. Red = surprise.', 7.2, color=GREY)
# profile
qx, qy, qs = 474, 186, 1.38
text(qx - 18, 88, 'Side view, true scale', 11, True); text(qx - 18, 100, 'Four sample shots flown with the game’s physics (tour-stock clubs).', 7.2, color=GREY)
def Q(d, y_): return (qx + d * qs, qy - y_ * qs)
line(*Q(0, 0), *Q(205, 0), LIGHT, 0.5, [3, 3])
gpts = [(0, 0), (6, 0), (10, -24), (58, -27), (76, -26), (80, -23), (96, -22.4), (100, -16.5), (116, -16), (120, -7), (146, -8), (156, 1.5), (172, 3), (184, 13), (200, 15), (205, 17)]
poly([Q(*p) for p in gpts] + [Q(205, -30), Q(0, -30)], fill=(0.93, 0.96, 0.91), stroke=(0.55, 0.66, 0.55), lw=0.6)
rect(*Q(60, -24.6), 14 * qs, 2.2 * qs, fill=(0.86, 0.93, 0.98))
poly([Q(123.4, -7), Q(141.7, -7), Q(141.7, 13.6), Q(123.4, 13.6)], fill=(0.97, 0.94, 0.89), stroke=(0.45, 0.36, 0.28), lw=0.6)
for tier, (name, yd, pts, *_r) in TIERS.items():
    row = [t for t in TS if t['tier'] == tier]; d = yd * YD
    groups = [row] if tier not in (4, 5, 6) else [[t for t in row if (t['n'] < 28 if tier == 4 else t['n'] > 33 if tier == 5 else t['n'] < 42)], [t for t in row if not (t['n'] < 28 if tier == 4 else t['n'] > 33 if tier == 5 else t['n'] < 42)]]
    for g in groups:
        lo = min(t['y'] - t['h'] / 2 for t in g); hi_ = max(t['y'] + t['h'] / 2 for t in g)
        line(*Q(d, lo), *Q(d, hi_), RED, 2.6)
    text(Q(d, 0)[0], qy + 32 * qs + 9, str(yd), 6.5, True, align='c')
text(qx - 8, qy + 32 * qs + 9, 'yd', 6.5, color=GREY, align='r')
for hh in (-20, 0, 20):
    text(qx - 4, Q(0, hh)[1] + 2.3, '%+d m' % hh if hh else '0', 6.2, color=GREY, align='r'); line(qx - 2, Q(0, hh)[1], qx, Q(0, hh)[1], GREY, 0.5)
for n, colr in (('4', BLUE), ('19', GREEN), ('32', GOLD), ('47', INK)):
    f = FL[n]; pts = [Q(p[0], p[1]) for p in f['pts'][::6]]
    poly(pts, stroke=colr, lw=0.9, close=False)
    i_ = ['4', '19', '32', '47'].index(n); lx = qx - 18 + 152 * (i_ % 2); ly = qy + 32 * qs + 24 + 11 * (i_ // 2)
    line(lx, ly - 2.4, lx + 14, ly - 2.4, colr, 1.4); text(lx + 18, ly, '%s %d%% → %s (%d)' % (f['club'], round(f['k'] * 100), f['name'].lower(), int(n)), 6.8)
circle(*Q(0, 0), 1.6, fill=(1, 1, 1), stroke=INK)
# odds by tier
ox_, oy_ = 456, 306
text(ox_, oy_, 'Chance a swing hits something, by tier aimed at', 11, True)
text(ox_, oy_ + 12, 'Simulated decent amateur. Dark = the target aimed at;', 7.2, color=GREY); text(ox_, oy_ + 21, 'light = any other target (a miss finds a neighbour).', 7.2, color=GREY)
yy = oy_ + 36
tiers13 = ODDS['new1.3']['tiers']; tiers1 = ODDS['new1']['tiers']
text(ox_ + 96, yy, 'Amateur', 7.2, True); text(ox_ + 216, yy, 'Beginner (1.3×)', 7.2, True); yy += 5
for tier, (name, yd, pts, *_r) in TIERS.items():
    text(ox_, yy + 8.5, '%s' % name, 7.2); text(ox_ + 90, yy + 8.5, '', 7)
    for k, src in enumerate((tiers1, tiers13)):
        bx = ox_ + 96 + 120 * k; v = src[str(tier)]
        rect(bx, yy, 84, 10, fill=(0.94, 0.94, 0.95)); rect(bx, yy, 84 * v['any'], 10, fill=(0.95, 0.68, 0.66)); rect(bx, yy, 84 * v['own'], 10, fill=RED)
        text(bx + 88, yy + 8.5, '%d%%' % round(v['any'] * 100), 7.2, True)
    yy += 14
yy += 4
text(ox_, yy + 8.5, 'Tin Gallery today', 7.2, color=GREY)
rect(ox_ + 96, yy, 84, 10, fill=(0.94, 0.94, 0.95)); rect(ox_ + 96, yy, 84 * tin_any, 10, fill=(0.75, 0.76, 0.78)); rect(ox_ + 96, yy, 84 * tin_own, 10, fill=GREY)
text(ox_ + 184, yy + 8.5, '%d%%' % round(tin_any * 100), 7.2, True, color=GREY)
yy += 26
yy = para(ox_, yy, 'The far tiers are the hard ones, as they should be: they are worth the most and a miss there finds less. '
          'The near tiers ask for part swings with a wedge (75 yd is about an 80% sand wedge). You found short pitches hard in Golf Zombies, so if these feel bad the whole camp can slide 15–20 yd further out.', 7.8, 300, color=INK)
newpage()

# ============================================================ page 4: the list
header('The 48 targets', 'Sizes are at Amateur, in metres (the scene is giant, like the Tin Gallery). S, M, L = small, standard, large within a tier; small is worth more. Club = tour-stock club and swing length that reaches it.')
cols = [36, 402]; y0 = 96; rh = 15.0
items = []
for tier, (name, yd, pts, *_r) in TIERS.items():
    items.append(('h', tier))
    for t in TS:
        if t['tier'] == tier: items.append(('t', t))
half = 29
for i, (k, v) in enumerate(items):
    cx = cols[0] if i < half else cols[1]; y = y0 + (i if i < half else i - half) * rh
    if i in (0, half):
        for lbl, dx, al in (('#', 6, 'c'), ('Target', 16, 'l'), ('Size', 118, 'l'), ('Pts', 176, 'r'), ('Club', 182, 'l'), ('When hit', 232, 'l')):
            text(cx + dx, y - 5, lbl, 6.2, True, color=GREY, align=al)
    if k == 'h':
        name, yd, pts, *_r = TIERS[v]
        rect(cx, y, 354, rh - 1.5, fill=(0.93, 0.94, 0.95)); text(cx + 5, y + 10, '%s · %d yd · %d points' % (name, yd, pts), 7.6, True)
    else:
        t = v; colr = INK
        text(cx + 6, y + 10, str(t['n']), 7, True, align='c')
        if t['sur'] and t['n'] != 48: star(cx + 15.5, y + 7.4, 2.6)
        text(cx + 21, y + 10, t['name'], 7)
        text(cx + 118, y + 10, '%s %.0f×%.0f' % (t['sz'], t['w'], t['h']), 6.6, color=GREY)
        text(cx + 176, y + 10, str(t['pts']), 7, True, align='r')
        cl = ODDS['clubs'][str(t['n'])].replace('Sand wedge', 'SW').replace('Pitching wedge', 'PW').replace(' iron', 'i').replace('Hybrid', 'Hy').replace('3 wood', '3W').replace('Driver', 'Dr')
        text(cx + 182, y + 10, cl, 6.4, color=GREY)
        g = t['gag'] if not t['sur'] or t['n'] == 48 else t['gag'] + '. ' + t['sur']
        ls = wrap(g, 6.3, 122)
        if len(ls) == 1: text(cx + 232, y + 10, ls[0], 6.3)
        else:
            text(cx + 232, y + 6.4, ls[0], 6.0); text(cx + 232, y + 13.2, ' '.join(ls[1:]) if tw(' '.join(ls[1:]), 6.0) <= 124 else ls[1] + '…', 6.0)
        line(cx, y + rh - 0.8, cx + 354, y + rh - 0.8, (0.9, 0.9, 0.91), 0.35)
newpage()

# ============================================================ page 5: surprises
header('Hidden surprises', 'Five targets set off something bigger, and one target has no dot at all. They pay their normal points; the show is the reward.')
SUR = [(30, GOLD, 'Dinner triangle (30)', 'Every critter in camp pops up at once.', [1, 5, 24, 38, 41, 46, 13]),
       (40, BLUE, 'Beaver dam (40)', 'Bursts. A wave runs down the creek and sets off every creek target.', [1, 2, 3, 4, 5, 6, 7]),
       (37, GREEN, 'Beehive (37)', 'A swarm pours out and chases the bear along the tree line.', [38]),
       (16, (0.5, 0.3, 0.6), 'Old pickup (16)', 'Backfires. Crows burst out of every tree in camp.', [42, 43, 44]),
       (47, RED, 'Lookout bell (47)', 'The jackpot. Every lamp, window and string light comes on and a fiddle tune plays.', [14, 11, 28, 29])]
sox, soy, sS = 300, 222, 470
scene(sox, soy, sS, numbers=False, grey=True, labels=False)
byn = {t['n']: t for t in TS}
def SP(n):
    u, v, w_, h_ = screen(byn[n]); return (sox + sS * u, soy - sS * v)
for n, colr, title, what, hits in SUR:
    x1, y1 = SP(n); circle(x1, y1, 10, stroke=colr, lw=2.2)
    for m in hits:
        x2, y2 = SP(m); circle(x2, y2, 6.5, stroke=colr, lw=1.1)
    if n in (40, 37, 16):
        gx = sum(SP(m)[0] for m in hits) / len(hits); gy = sum(SP(m)[1] for m in hits) / len(hits); dd = math.hypot(gx - x1, gy - y1)
        arrow(x1 + (gx - x1) * 11 / dd, y1 + (gy - y1) * 11 / dd, gx - (gx - x1) * 10 / dd, gy - (gy - y1) * 10 / dd, colr, 1.1, 5)
x1, y1 = SP(48); circle(x1, y1, 9, stroke=INK, lw=1.2, )
yy = 92; xx = 580
for n, colr, title, what, hits in SUR:
    circle(xx + 5, yy - 3, 5, stroke=colr, lw=1.8); text(xx + 16, yy, title, 9, True); yy = para(xx + 16, yy + 12, what, 8, 160) + 8
circle(xx + 5, yy - 3, 5, stroke=INK, lw=1.2); text(xx + 16, yy, 'The shy one (48)', 9, True)
yy = para(xx + 16, yy + 12, 'No dot, just two eyes in the trees on the ridge. Hit it and a big shaggy figure steps out, waves and walks off. It is never on the map.', 8, 160) + 10
text(xx, yy + 4, 'In a race', 9, True)
yy = para(xx, yy + 16, 'A surprise is still one target to claim, steal or lock. The targets it sets off put on their show but do not change hands. (You did not pick steal targets, so nothing flips a group.)', 8, 176)
text(36, 470, 'Thick ring = the target that sets it off. Thin rings = what it sets off.', 8, True)
text(36, 484, 'Open idea for later scenes: a set bonus, e.g. light all three lamps (lantern, campfire, porch windows) and fireflies fill the camp.', 8, color=GREY)
newpage()

# ============================================================ page 6: the race
header('The race: claim, steal, lock', 'Online head-to-head. Both players shoot the same camp at the same time, each on their own device. You see the other player’s tracer and gags as they happen.')
def plate(x, y, state):
    rect(x - 26, y - 20, 52, 40, fill=(1, 1, 1), stroke=INK, lw=0.9, r=5)
    if state == 'open': circle(x, y, 9, stroke=RED, lw=0.8); circle(x, y, 4, fill=RED)
    elif state == 'A': circle(x, y, 9, fill=GOLD); text(x, y + 3.2, 'A', 9, True, color=(1, 1, 1), align='c')
    elif state == 'B': circle(x, y, 9, fill=BLUE); text(x, y + 3.2, 'B', 9, True, color=(1, 1, 1), align='c')
    elif state in ('Alock', 'Block'):
        colr = GOLD if state == 'Alock' else BLUE
        rect(x - 9, y - 5, 18, 14, fill=colr, r=2); c.new_path(); col(colr); c.set_line_width(2.4); c.arc(x, y - 5, 5.2, math.pi, 2 * math.pi); c.stroke()
        text(x, y + 6, state[0], 8, True, color=(1, 1, 1), align='c')
steps = [('open', 'Unclaimed', 'Red dot, like every target at the start.'),
         ('A', 'A hits it anywhere', 'Claimed. The dot turns A’s colour and the gag plays.'),
         ('B', 'B hits it anywhere', 'Stolen. Now it is B’s. It can go back and forth.'),
         ('Alock', 'A hits the bullseye', 'Stolen back and locked for good. A padlock, so it reads without colour.')]
x = 86; y = 122
for i, (st_, ttl, what) in enumerate(steps):
    plate(x, y, st_); text(x, y + 36, ttl, 8.5, True, align='c')
    for j, ln in enumerate(wrap(what, 7.4, 150)): text(x, y + 48 + j * 10, ln, 7.4, color=GREY, align='c')
    if i < 3: arrow(x + 40, y, x + 136, y, GREY, 1.0, 5)
    x += 176
yy = 218
text(36, yy, 'The rules', 11, True); yy += 6
rules = [('Bullseye', 'The middle 35% of a target (the ring round the dot). A bullseye on any target that is not locked takes it and locks it, whoever held it.'),
         ('Lock your own', 'A bullseye on a target you already hold locks it too.'),
         ('Clock', '6 minutes. The race also ends early if every target is locked.'),
         ('Score', 'The points of every target you hold when the clock stops. Far and small targets are worth more (75 to 750).'),
         ('Hitting first', 'If both balls reach a target in the same moment, the earlier strike gets it.'),
         ('Difficulty', 'Each player keeps their own target size, as in every mini game, so a beginner can race a better player.')]
for k, v in rules:
    yy += 14; text(36, yy, k, 8.3, True)
    for j, ln in enumerate(wrap(v, 8.3, 300)):
        text(112, yy + j * 11, ln, 8.3)
    yy += 11 * (len(wrap(v, 8.3, 300)) - 1); line(36, yy + 5, 412, yy + 5, LIGHT, 0.4)
yy += 26
text(36, yy, 'Why it should feel like a race', 11, True); yy += 15
yy = para(36, yy, 'Speed and accuracy pull against each other. Quick swings at the big near targets pile up claims, but anything claimed loosely can be taken. '
          'A careful swing at a far target is slower and misses more, but a bullseye there is 325 to 750 points nobody can touch. Long, accurate golf wins; fast golf keeps you in it.', 8.5, 376)
# right column
rx = 440; ry = 218
text(rx, ry, 'One race, as an example', 11, True); ry += 10
ex = [('0:20', 'A', 'hits the campfire (11)', 'A', '+125'), ('0:35', 'B', 'hits the canoe (3)', 'B', '+75'), ('1:10', 'B', 'hits the campfire', 'B', 'steals 125'),
      ('1:30', 'A', 'bullseyes the screen door (25)', 'Alock', '+200, locked'), ('2:05', 'A', 'bullseyes the campfire', 'Alock', 'steals 125, locked'), ('2:40', 'B', 'rings the lookout bell (47)', 'B', '+750')]
for tm, who, what, st_, res in ex:
    ry += 17; text(rx, ry, tm, 7.6, color=GREY); circle(rx + 30, ry - 2.6, 5, fill=GOLD if who == 'A' else BLUE); text(rx + 30, ry, who, 6.6, True, color=(1, 1, 1), align='c')
    text(rx + 42, ry, what, 8); text(rx + 316, ry, res, 8, True, color=GOLD if who == 'A' else BLUE, align='r'); line(rx, ry + 5, rx + 316, ry + 5, LIGHT, 0.4)
ry += 22
text(rx, ry, 'After 2:40:  A holds 325, both locked.  B holds 825, none locked,', 7.6, True); ry += 10
text(rx, ry, 'so A can still take the bell.', 7.6, True); ry += 24
text(rx, ry, 'Alone, or in the same room', 11, True); ry += 6
modes = [('Solo', 'Clear the camp: 20 swings, every target scores once, a bullseye doubles it. Three star challenges (find 3 surprises, hit one in every tier, 12 targets).'),
         ('Same room', '2–4 players take turns, 8 swings each, with the same claim, steal and lock rules.'),
         ('Alone, racing', 'A computer player races you in real time and swings like a decent amateur.')]
for k, v in modes:
    ry += 14; text(rx, ry, k, 8.3, True)
    for j, ln in enumerate(wrap(v, 8.3, 236)): text(rx + 80, ry + j * 11, ln, 8.3)
    ry += 11 * (len(wrap(v, 8.3, 236)) - 1); line(rx, ry + 5, rx + 316, ry + 5, LIGHT, 0.4)
ry += 26
text(rx, ry, 'If the hit rate still feels slow', 11, True); ry += 15
ry = para(rx, ry, '1. Nothing is wasted: the cabin wall, the creek and the trees react to any ball (a knock and a startled bird, a splash, falling cones) for a few points that cannot be claimed.', 8.3, 316) + 3
ry = para(rx, ry, '2. Let the targets overlap a little, as they do in a real gallery, and grow them another 15–20%. Every dot stays in view.', 8.3, 316)
newpage()

# ============================================================ page 7: scenes + questions
header('The three scenes, and what I need from you', 'Same rules and target count in every scene; each gets its own gags, light and one twist that fits it.')
sc_rows = [('Backwoods camp', 'This book. Last light of evening, lanterns and windows glowing.', 'Critters and camp gear; the dam, the dinner triangle, the lookout bell.', 'The creek: the dam’s wave.'),
           ('Old West town', 'High noon on a dusty main street: saloon, jail, bank, water tower, a stagecoach.', 'Swinging saloon doors, a piano that plays itself, bottles on a fence, a wanted poster that rolls up.', 'The water tower bursts and floods the street.'),
           ('Mechanical carnival', 'Replaces today’s Tin Gallery. The fairground at dusk as one deep clockwork diorama, bulbs everywhere.', 'Ducks, cans and the bell stay, joined by a strongman, clowns, a carousel horse, a fortune teller.', 'The whole set runs on gears: hit the crank and every row speeds up for a while.')]
xs = [36, 150, 350, 560]
for lbl, x in zip(('Scene', 'Setting and light', 'Targets', 'Its twist'), xs): text(x, 86, lbl, 7.2, True, color=GREY)
y = 92
for row in sc_rows:
    hmax = 0
    for i, (cell, x) in enumerate(zip(row, xs)):
        ls = wrap(cell, 8.3, (xs[i + 1] - x - 12) if i < 3 else 190, i == 0)
        for j, ln in enumerate(ls): text(x, y + 13 + j * 11, ln, 8.3, i == 0)
        hmax = max(hmax, len(ls))
    y += 13 + hmax * 11; line(36, y, W - 36, y, LIGHT, 0.4)
y += 26
text(36, y, 'Questions for this round', 11, True); y += 6
qs = ['Does the drawing on page 2 match what you pictured? What is missing from the Bass Pro feel?',
      'The raised deck: are you happy hitting from 22 m up so the camp is laid out below you?',
      'Near tiers start at 75 yd (an 80% sand wedge). Keep, or slide everything further out?',
      'Light: last light of evening so the dots and lanterns glow, or a bright day?',
      'Which targets or gags would you cut, swap or add? (Mark the list on page 4.)',
      'Is 6 minutes the right race length? Should a locked bullseye be worth extra?']
for q in qs:
    y += 15; text(36, y, '□', 9); text(50, y, q, 8.8)
y += 22
text(36, y, 'Notes', 11, True); y += 8
while y < H - 48:
    y += 21; line(36, y, W - 36, y, LIGHT, 0.5)
newpage()
surf.finish()
print('wrote', OUT, PAGE[0], 'pages')
