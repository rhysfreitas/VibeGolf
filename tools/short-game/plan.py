"""The short-game plan book, round 1 (white pages, letter landscape).
   node tools/short-game/plan-data.mjs > tools/short-game/out/plan-data.json
   python3 tools/short-game/plan.py   ->  tools/short-game/out/vibegolf-short-game-plan-1.pdf"""
import json, math, os
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.patches import Polygon, Circle, Rectangle, Ellipse
from matplotlib.collections import PolyCollection
from matplotlib.colors import ListedColormap, TwoSlopeNorm

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'out', 'plan-data.json')))
C, R, YD = D['C'], D['R'], D['YD']
INK, MUTE, ACC, RED = '#1d2430', '#6b7480', '#c46a12', '#c0392b'
COL = {0: '#ffffff', 1: '#6fbf5e', 2: '#9fd48c', 3: '#ecd59a', 4: '#bfe3a6', 5: '#93ad6e', 6: '#cde6b8'}
FAIR, ROUGH = '#d4ebc2', '#b4c88c'
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 8.5, 'text.color': INK, 'axes.edgecolor': MUTE})
PAGE = (11, 8.5)

def W(u, w, ang):  # table frame -> campus
    a = math.radians(ang); c, s = math.cos(a), math.sin(a)
    return C['x'] + u * c - w * s, C['z'] + u * s + w * c
def P(x, z): return (x, -z)          # campus -> plan (north up)

def page(title, sub=None):
    fig = plt.figure(figsize=PAGE, facecolor='white')
    fig.text(0.04, 0.955, title, fontsize=16, weight='bold')
    if sub: fig.text(0.04, 0.932, sub, fontsize=9.5, color=MUTE, va='top')
    fig.text(0.96, 0.025, 'VibeGolf · Short game, plan round 1 · 2 December 2026', fontsize=7, color=MUTE, ha='right')
    return fig

def plan_ax(fig, rect, x0, x1, z_top, z_bot, scale_m=None):
    ax = fig.add_axes(rect); ax.set_xlim(x0, x1); ax.set_ylim(-z_bot, -z_top); ax.set_aspect('equal'); ax.axis('off')
    return ax

def scalebar(ax, x, y, m, label=None):
    ax.plot([x, x + m], [y, y], color=INK, lw=1.5);
    for t in (0, m / 2, m): ax.plot([x + t, x + t], [y - 0.6, y + 0.6], color=INK, lw=1)
    ax.text(x + m / 2, y + 1.2, label or f'{m:g} m', ha='center', fontsize=7)

def north(ax, x, y, s=4):
    ax.annotate('', xy=(x, y + s), xytext=(x, y), arrowprops=dict(arrowstyle='-|>', color=INK, lw=1))
    ax.text(x, y + s + 1, 'N', ha='center', fontsize=8, weight='bold')

def draw_table(ax, ang, lw=0.6, holes=True, labels=False, pins=None):
    st, g = D['gridStep'], np.array(D['grid'])
    n = g.shape[0]; polys, cols = [], []
    for j in range(n):
        for i in range(n):
            c = g[j][i]
            if not c: continue
            u0, w0 = -R + i * st, -R + j * st
            polys.append([P(*W(u, w, ang)) for u, w in ((u0, w0), (u0 + st, w0), (u0 + st, w0 + st), (u0, w0 + st))]); cols.append(COL[c])
    ax.add_collection(PolyCollection(polys, facecolors=cols, edgecolors=cols, linewidths=0.15))
    ax.add_patch(Polygon([P(*W(u, w, ang)) for u, w in D['green']], closed=True, fill=False, ec='#2f7a2a', lw=lw))
    for b in D['bunkers']: ax.add_patch(Polygon([P(*W(u, w, ang)) for u, w in b['pts']], closed=True, fill=False, ec='#a8873a', lw=lw * 0.8))
    ax.add_patch(Circle(P(C['x'], C['z']), R, fill=False, ec='#7b8794', lw=2.2))       # the brushed frame
    ax.add_patch(Circle(P(C['x'], C['z']), R - 0.25, fill=False, ec='#2a2f36', lw=0.5))  # the seam
    if holes:
        for h in D['holes']:
            x, y = P(*W(h['u'], h['w'], ang))
            ax.add_patch(Circle((x, y), 0.45, fc='white', ec=INK, lw=0.8))
            ax.text(x + 0.8, y + 0.6, str(h['n']), fontsize=7, weight='bold')
    if labels:
        for b in D['bunkers']:
            x, y = P(*W(b['u'], b['w'], ang)); ax.text(x, y, {'pot': 'pot', 'flash': 'flashed', 'flat': 'flat\nfloor'}[b['id']], ha='center', va='center', fontsize=6.5, color='#6d5418')

out = os.path.join(HERE, 'out', 'vibegolf-short-game-plan-1.pdf')
pdf = PdfPages(out)
S = D['site']

# ---------- 1. cover and site plan ----------
fig = page('Short game: the turntable green', 'Plan round 1, to scale. The table in the north-west of today\'s short-game area, the line of spots running south, the pods and the old tee kept as scenery.')
ax = plan_ax(fig, [0.02, 0.06, 0.5, 0.84], -162, -56, -228, -52)
# campus ground in the area
ax.add_patch(Rectangle((S['SG']['x0'], -S['SG']['z0']), S['SG']['x1'] - S['SG']['x0'], -(S['SG']['z1'] - S['SG']['z0']), fc='#eef5e6', ec='#c9d6bb', lw=0.6, ls='--'))
ax.text(S['SG']['x1'] - 1, -S['SG']['z1'] - 3, 'today\'s short-game area', ha='right', fontsize=6.5, color=MUTE)
pts = np.array(S['putting']); ax.fill(pts[:, 0], -pts[:, 1], fc='#f3f0e4', ec='#bfae7a', lw=0.6)
ax.text(-128, 60 - 2, 'putting course (its own chat)', fontsize=6.5, color='#8b7a44', ha='center')
ax.plot([S['HEDGE_X']] * 2, [60, 232], color='#2c5a2e', lw=3.2, solid_capstyle='butt'); ax.text(S['HEDGE_X'] + 1.2, 225, 'lit hedge', fontsize=6.5, color='#2c5a2e', rotation=90, va='top')
# removed: chipping green and its bunkers
ch = S['CHIP']; ax.add_patch(Ellipse(P(ch['x'], ch['z']), 2 * ch['rx'], 2 * ch['rz'], fill=False, ec=RED, lw=0.9, ls='--'))
for bx, bz, rx, rz in S['OLD_BUNKERS']: ax.add_patch(Ellipse(P(bx, bz), 2 * rx, 2 * rz, fill=False, ec=RED, lw=0.8, ls='--'))
ax.text(ch['x'] + 2, -ch['z'] + 1, 'chipping green\nand 3 bunkers: out', color=RED, fontsize=6.5, ha='left', va='center')
# the strip and its rough
st = D['strip']; ax.add_patch(Rectangle((st['x'] - st['half'], -st['z1']), 2 * st['half'], st['z1'] - st['z0'], fc=FAIR, ec='none'))
ax.add_patch(Rectangle((st['x'] - st['half'] - st['rough'], -st['z1']), st['rough'], st['z1'] - st['z0'], fc=ROUGH, ec='none'))
# pods and the old tee (scenery)
for p, lt in zip(S['PODS'], S['podLights']):
    ax.add_patch(Circle(P(p['x'], p['z']), p['r'], fc='#a7d38f', ec='#5f9a4d', lw=0.6)); ax.plot(*P(p['x'], p['z']), marker='|', color='#e8483b', ms=5)
    ax.plot(lt[0], -lt[1], marker='o', ms=2.5, color='#7b8794'); ax.text(p['x'] + p['r'] + 1, -p['z'] - 1.5, f"{p['yd']} pod", fontsize=6, color=MUTE)
t = S['SG_TEE']; ax.add_patch(Rectangle((t['x0'], -t['z0']), t['x1'] - t['x0'], -(t['z1'] - t['z0']), fc='#cfe6bd', ec='#7aa262', lw=0.7))
ax.text((t['x0'] + t['x1']) / 2, -(t['z0'] + t['z1']) / 2, 'old tee\n(scenery)', ha='center', va='center', fontsize=6.5, color='#4e7a3a')
for lab, a in ((f'pods: scenery', None),): pass
# paths, lamps, masts
for seg, col in ((S['pathNow'], '#b8b2a6'), (S['pathNew'], '#d08b3b')):
    for ax_, az, bx, bz, hw in seg: ax.plot([ax_, bx], [-az, -bz], color=col, lw=2.4, solid_capstyle='round')
for lx, lz in S['lampsNow'] + S['lampsNew']: ax.plot(lx, -lz, marker='o', ms=3, mfc='#f6c25b', mec='#8a6a1e', mew=0.5)
for mx, mz in S['masts']: ax.plot(mx, -mz, marker='s', ms=4, color='#5b6470')
ax.text(-104, 79, 'path on past the old tee', fontsize=6.5, color='#b06d22', ha='center')
draw_table(ax, 0, lw=0.5)
for s in D['spots']:
    ax.plot(s['x'], -s['z'], marker='o', ms=5 if s['fixed'] else 4, mfc='white' if s['fixed'] else ACC, mec=INK, mew=0.9)
    ax.text(s['x'] + 5.5, -s['z'], f"{s['yd']} yd" + ('' if s['fixed'] else ' *'), va='center', fontsize=7, weight='bold')
ax.annotate('', xy=(-136, 175), xytext=(-136, 140), arrowprops=dict(arrowstyle='-|>', color=MUTE, lw=0.8)); ax.text(-137.5, 158, 'hit north', rotation=90, fontsize=6.5, color=MUTE, va='center')
scalebar(ax, -160, 223, 20); north(ax, -60, 214, 6)
ax.text(-160, 54, '1 : 1,000 at this size', fontsize=6.5, color=MUTE)
# right column: summary
x0 = 0.55; y = 0.86
def line(txt, dy=0.028, **k):
    global y; fig.text(x0, y, txt, **k); y -= dy
line('Decided (Rhys, 2 December)', weight='bold', fontsize=10)
for s in ['One green complex with its bunkers on a 40 m turntable; no separate chipping green.',
          'A few spots in one line, close and far; the other angles come from turning the table.',
          'Modes: Landing spot and Free practice (the green changes angle and shape).',
          'The five pods and the old tee stay as scenery; the chipping green and its bunkers go.',
          'The R10 chip test first; the shortest real-swing spot set from it.']:
    line('•  ' + s, 0.026, fontsize=8)
y -= 0.012
line('In this plan', weight='bold', fontsize=10)
rows = [('Table', '40 m across, flush with the ground; slim brushed frame and a seam'),
        ('Green', f"{D['checks']['greenM2']} m², 27 × 24 m, five holes with pins"),
        ('Bunkers', 'pot with a sod face, flashed face, flat floor'),
        ('Surrounds', 'short-grass run-off back right, rough on the left, apron'),
        ('Spots', '17* · 25 · 35 · 50 · 75 · 100 yd from the middle of the green'),
        ('Nearest *', f"on the table's apron, 5 yd short of the green; {D['nearYd'][0]:.0f}–{D['nearYd'][1]:.0f} yd by the turn"),
        ('Strip', '8 m mown, 5 m of rough on its west side, all level'),
        ('Clearances', f"110 yd pod {D['checks']['podGap'][4]['gap']:.1f} m off the table; strip {D['checks']['stripPodGap']:.0f} m+ from any pod;"),
        ('', f"new path {D['checks']['putGap']:.0f} m north of the putting course")]
for a, b in rows:
    fig.text(x0, y, a, fontsize=8, weight='bold'); fig.text(x0 + 0.085, y, b, fontsize=8); y -= 0.026
y -= 0.012
line('For you to pick (in the picker with this book)', weight='bold', fontsize=10)
for s in ['Spots: six with the nearest on the apron, or five starting at 25 yd (page 6).',
          'The lie: how fairway, rough and sand show at a spot (page 6).',
          'New look: a button, and whether to also turn after every shot.',
          'Pins: a full flagstick in the hole in play, knee-high pins in the rest (page 6).']:
    line('•  ' + s, 0.026, fontsize=8)
y -= 0.012
line('Pages', weight='bold', fontsize=10)
for s in ['2  The table, to scale', '3  Turning: three positions from one spot', '4  Reshaping: one shape at each strength',
          '5  Sections: through the table and down the line', '6  The spots: what you see, distances, the lie', '7  Checks and what comes next']:
    line(s, 0.024, fontsize=8)
pdf.savefig(fig); plt.close(fig)

# ---------- 2. the table ----------
fig = page('2  The table, to scale', 'At its home angle (0°): the front of the green faces the spots. Everything inside the frame turns together; the holes never move on the green.')
ax = plan_ax(fig, [0.02, 0.05, 0.56, 0.84], C['x'] - 23, C['x'] + 23, C['z'] - 23, C['z'] + 25)
draw_table(ax, 0, lw=0.9, labels=True)
# grid lines every 5 m, dimensions
for k in range(-20, 21, 5):
    ax.plot([C['x'] + k] * 2, [-(C['z'] - 21), -(C['z'] + 21)], color='#000', lw=0.15, alpha=0.25)
    ax.plot([C['x'] - 21, C['x'] + 21], [-(C['z'] + k)] * 2, color='#000', lw=0.15, alpha=0.25)
gx = np.array(D['green']); ux, wx = gx[:, 0].min(), gx[:, 0].max(); wn, wm = gx[:, 1].min(), gx[:, 1].max()
yb = -(C['z'] + 22.5)
ax.annotate('', xy=(C['x'] - R, yb), xytext=(C['x'] + R, yb), arrowprops=dict(arrowstyle='<->', lw=0.7)); ax.text(C['x'], yb - 1.6, '40 m (43.7 yd)', ha='center', fontsize=7)
ax.annotate('', xy=(C['x'] + ux, -(C['z'] - 21.5)), xytext=(C['x'] + wx, -(C['z'] - 21.5)), arrowprops=dict(arrowstyle='<->', lw=0.6, color='#2f7a2a'))
ax.text(C['x'], -(C['z'] - 22.2), f'green {wx - ux:.1f} m', ha='center', fontsize=7, color='#2f7a2a')
for xg in (ux, wx): ax.plot([C['x'] + xg] * 2, [-(C['z'] - 21.8), -(C['z'] + 0.5)], color='#2f7a2a', lw=0.3, ls=':')
ax.text(C['x'] + 12.5, -(C['z'] - 11.5), 'run-off\n(short grass\nfalling away)', fontsize=6.5, color='#3f7a2f', ha='center')
ax.text(C['x'] - 17, -(C['z'] - 1), 'rough', fontsize=7, color='#4f6a2e', ha='center')
ax.text(C['x'] + 6, -(C['z'] + 16.5), 'apron', fontsize=7, color='#4f6a2e', ha='center')
ax.annotate('frame and seam', xy=(C['x'] + R * 0.707, -(C['z'] + R * 0.707)), xytext=(C['x'] + 20, -(C['z'] + 23)), fontsize=7, arrowprops=dict(arrowstyle='-', lw=0.5))
ax.annotate('', xy=(C['x'], -(C['z'] + 24.5)), xytext=(C['x'], -(C['z'] + 21)), arrowprops=dict(arrowstyle='<|-', lw=0.8, color=MUTE)); ax.text(C['x'] + 0.6, -(C['z'] + 24.3), 'to the spots', fontsize=6.5, color=MUTE)
scalebar(ax, C['x'] - 22, -(C['z'] - 20), 10); north(ax, C['x'] + 20, -(C['z'] - 18), 3)
x0 = 0.6; y = 0.86
fig.text(x0, y, 'Numbers', weight='bold', fontsize=10); y -= 0.032
rows = [('Table', '40 m across (TGL: 41 yd, about 37.5 m)'), ('Green', f"{D['checks']['greenM2']} m² (TGL about 490), {wx - ux:.1f} × {wm - wn:.1f} m"),
        ('Collar', '1 m of fringe round the green'), ('Green to frame', '5–8 m of surrounds all round')]
for a, b in rows: fig.text(x0, y, a, weight='bold'); fig.text(x0 + 0.1, y, b); y -= 0.027
y -= 0.01; fig.text(x0, y, 'Bunkers', weight='bold', fontsize=10); y -= 0.03
for b in D['bunkers']:
    fig.text(x0, y, b['name'], weight='bold'); y -= 0.024
    desc = {'pot': f"front left, {2 * b['rx']:.1f} m round, floor {b['depth']} m down, a sod wall",
            'flash': f"right, {2 * b['rw']:.1f} × {2 * b['rx']:.1f} m, sand flashed up to a 0.4 m lip",
            'flat': f"back left, {2 * b['rx']:.1f} × {2 * b['rw']:.1f} m, flat floor {b['depth']} m down"}[b['id']]
    fig.text(x0 + 0.012, y, desc, fontsize=7.8); y -= 0.028
y -= 0.008; fig.text(x0, y, 'Holes (practice pins, as on the drills green)', weight='bold', fontsize=10); y -= 0.03
for h in D['holes']:
    fig.text(x0, y, f"{h['n']}  {h['name']}", weight='bold'); fig.text(x0 + 0.17, y, f"{math.hypot(h['u'], h['w'] + 0.5):.1f} m from the middle", fontsize=7.8); y -= 0.024
y -= 0.01; fig.text(x0, y, 'How it behaves', weight='bold', fontsize=10); y -= 0.03
for s in ['Turns and reshapes between shots only; nothing',
          '   moves once the ball is down.',
          'A live swing during a move waits, then plays',
          '   when the ball is ready (as the range\'s bay).',
          'Heard (the hum), not seen: no trench, no lit slots.',
          'Every hole on 2.5% or less in every shape.',
          'Green speed in the fly-out, stimp 8–13.']:
    fig.text(x0, y, '•  ' + s, fontsize=7.8); y -= 0.024
pdf.savefig(fig); plt.close(fig)

# ---------- 3. turning ----------
fig = page('3  Turning: three positions from one spot', 'From the 35 yd spot (white dot); the nearest spot (orange) moves with the turn, to 5 yd short of the green.\nLines run to each hole; below, what each shot asks.')
names = {'pot': 'over the pot', 'flat': 'over the flat bunker', 'flash': 'over the flashed bunker', 'runoff': 'up the run-off', 'rough': 'across the rough'}
for k, t in enumerate(D['turns']):
    ax = plan_ax(fig, [0.03 + k * 0.32, 0.34, 0.3, 0.5], C['x'] - 21, C['x'] + 21, C['z'] - 21, C['z'] + 36)
    draw_table(ax, t['ang'], lw=0.6, labels=True)
    sh = t['shots'][0]; sx, sz = sh['spot']
    ax.add_patch(Rectangle((C['x'] - 4, -(C['z'] + 37)), 8, 16, fc=FAIR, ec='none', zorder=0))
    for h in sh['holes']: ax.plot([sx, h['at'][0]], [-sz, -h['at'][1]], color=INK, lw=0.45, alpha=0.7)
    ax.plot(sx, -sz, 'o', ms=6, mfc='white', mec=INK); nx, nz = t['shots'][1]['spot']; ax.plot(nx, -nz, 'o', ms=5, mfc=ACC, mec=INK)
    ax.text(C['x'], -(C['z'] - 23.5), f"turned {t['ang']}°", ha='center', fontsize=10, weight='bold')
    # the table's home arrow
    hx, hz = W(0, 19, t['ang']); ax.annotate('', xy=P(hx, hz), xytext=P(*W(0, 15.5, t['ang'])), arrowprops=dict(arrowstyle='-|>', color=ACC, lw=1.2))
    if k == 0: scalebar(ax, C['x'] - 20, -(C['z'] + 34), 10)
    # table of shots
    ty = 0.31
    fig.text(0.04 + k * 0.32, ty, 'from 35 yd', weight='bold', fontsize=8); fig.text(0.04 + k * 0.32 + 0.12, ty, f"from the nearest, {t['shots'][1]['spotYd'] / 1:.0f} yd", weight='bold', fontsize=8, color=ACC)
    for i, (a, b) in enumerate(zip(t['shots'][0]['holes'], t['shots'][1]['holes'])):
        yy = ty - 0.028 * (i + 1)
        ov = ', '.join(names[o] for o in a['over']) or 'straight on'
        fig.text(0.04 + k * 0.32, yy, f"{a['n']}  {a['yd']:.0f} yd, carry {a['carryYd']:.0f} + {a['rollYd']:.0f}", fontsize=7.5)
        fig.text(0.04 + k * 0.32, yy - 0.012, ov, fontsize=6.5, color=MUTE)
        fig.text(0.04 + k * 0.32 + 0.155, yy, f"{b['yd']:.0f} yd", fontsize=7.5, color=ACC)
fig.text(0.04, 0.12, 'The orange arrow marks the table\'s home front. "Carry 23 + 5": yards to the green\'s edge, then yards on the green to the hole.', fontsize=7.5, color=MUTE)
fig.text(0.04, 0.095, 'Between them the three positions give a straight chip over the front, a run-up through the short grass, a carry over sand and across rough; from the nearest spot the chips run 9–30 yd.', fontsize=7.5, color=MUTE)
pdf.savefig(fig); plt.close(fig)

# ---------- 4. reshaping ----------
fig = page('4  Reshaping: one shape at each strength', 'The drills green\'s generator on this outline: a lean plus three to five smooth pieces (crowns, bowls, spines, swales,\none tier at most), seeded. The holes never move; the ground round each is eased to 2.5% or less.')
cmap = plt.get_cmap('RdYlGn_r')
for k, s in enumerate(D['shapes']):
    ax = fig.add_axes([0.03 + k * 0.32, 0.25, 0.3, 0.6]); ax.set_aspect('equal'); ax.axis('off')
    g = np.array([[np.nan if v is None else v for v in row] for row in s['grid']])
    us = s['u0'] + np.arange(g.shape[1]) * s['st']; ws = s['w0'] + np.arange(g.shape[0]) * s['st']
    U, Wg = np.meshgrid(us, ws); gm = g - np.nanmean(g)
    lim = max(0.05, np.nanmax(np.abs(gm)))
    ax.contourf(U, -Wg, gm, levels=np.linspace(-lim, lim, 21), cmap=cmap)
    ax.contour(U, -Wg, gm, levels=np.arange(-0.5, 0.5, 0.02), colors='k', linewidths=0.25, alpha=0.5)
    gp = np.array(D['green']); ax.plot(gp[:, 0], -gp[:, 1], color='#2f7a2a', lw=0.8); ax.plot([gp[-1, 0], gp[0, 0]], [-gp[-1, 1], -gp[0, 1]], color='#2f7a2a', lw=0.8)
    for h, cs in zip(D['holes'], s['cups']):
        ax.add_patch(Circle((h['u'], -h['w']), 0.4, fc='white', ec=INK, lw=0.8)); ax.text(h['u'] + 0.7, -h['w'] + 0.5, f"{h['n']}  {cs:.1f}%", fontsize=6.5, weight='bold')
    ax.set_xlim(-15, 15); ax.set_ylim(-14, 14)
    ax.text(0, 14.6, f"{s['name']}", ha='center', fontsize=11, weight='bold')
    ax.text(0, -15.5, f"seed {s['seed']} · steepest off a face {s['max']:.1f}% · relief {(np.nanmax(gm) - np.nanmin(gm)) * 100:.0f} cm", ha='center', fontsize=7.5, color=MUTE)
fig.text(0.04, 0.18, 'Colour: height, red high and green low; contours every 2 cm. Shown at the home angle; the shape turns with the table, so the same shape gives a new read from every turn.', fontsize=7.8, color=MUTE)
y = 0.14
for st in D['stats']:
    nm = {'gentle': 'Gentle', 'tour': 'Tour', 'wild': 'Wild'}[st['sev']]
    fig.text(0.04, y, f"{nm}: over 200 random shapes, the steepest ground off a face {st['max']:.1f}%, the steepest hole {st['cup']:.1f}%.", fontsize=7.8); y -= 0.022
fig.text(0.04, y - 0.005, 'Named shapes to come back to (Flat, Tour, Biarritz, Double plateau) carry over from the drills green; Wild caps the green speed at stimp 10, as there.', fontsize=7.8)
pdf.savefig(fig); plt.close(fig)

# ---------- 5. sections ----------
fig = page('5  Sections', 'A–A through the table from the pot (front left) to the run-off (back right), at the home angle. Below: down the line of spots. All level with the campus.')
ax = fig.add_axes([0.05, 0.47, 0.9, 0.4]); ax.set_aspect('equal'); ax.axis('off')
L = 22.5
ax.fill_between([-L, -R - 0.15], -0.05, 0, color='#cfe6bd'); ax.fill_between([R + 0.15, L], -0.05, 0, color='#cfe6bd')
ax.fill_between([-L, -R - 0.4], -3.2, -0.05, color='#e9e4d8'); ax.fill_between([R + 0.4, L], -3.2, -0.05, color='#e9e4d8')
# pit walls and floor
ax.plot([-R - 0.4, -R - 0.4, R + 0.4, R + 0.4], [0, -2.6, -2.6, 0], color='#8a8070', lw=1.2)
ax.fill_between([-R - 0.4, R + 0.4], -3.2, -2.6, color='#d8d1c2')
# the disc: 0.9 m deep steel deck under the surrounds
ax.add_patch(Rectangle((-R, -0.9), 2 * R, 0.6, fc='#c9ced5', ec='#7b8794', lw=0.6))
ax.plot([-R, R], [-0.3, -0.3], color='#7b8794', lw=0.6)
# rail, bogies, pivot
for xb in (-17.5, 17.5):
    ax.add_patch(Rectangle((xb - 0.6, -2.6), 1.2, 1.1, fc='#bfb7a6', ec='#8a8070', lw=0.6)); ax.add_patch(Circle((xb, -1.2), 0.3, fc='#5b6470'))
ax.add_patch(Rectangle((-0.8, -2.6), 1.6, 1.7, fc='#bfb7a6', ec='#8a8070', lw=0.6)); ax.text(0, -2.3, 'pivot', ha='center', fontsize=6.5)
ax.text(17.5, -2.3, 'rail + bogies', ha='center', fontsize=6.5); ax.text(-17.5, -2.3, 'ring rail', ha='center', fontsize=6.5)
# the green's actuator bed (dashed: under the green, 2 m pitch)
pot = [b for b in D['bunkers'] if b['id'] == 'pot'][0]
dirv = np.array([pot['u'], pot['w'] + 0.5]); dirv = dirv / np.linalg.norm(dirv)
th_front = math.atan2(dirv[1], dirv[0]); rf = None
gp = np.array(D['green']); ang_g = np.arctan2(gp[:, 1] + 0.5, gp[:, 0]); rad_g = np.hypot(gp[:, 0], gp[:, 1] + 0.5)
def edge_at(th): i = np.argmin(np.abs(((ang_g - th + np.pi) % (2 * np.pi)) - np.pi)); return rad_g[i]
ef, eb = edge_at(th_front), edge_at(th_front + np.pi)
# section x: + toward the pot (front left) on the left of the drawing: use s = -distance toward the pot
gL, gR = -ef, eb
for xa in np.arange(gL + 1, gR - 0.5, 2.0):
    ax.plot([xa, xa], [-0.3, 0.0], color='#5b6470', lw=0.7)
ax.add_patch(Rectangle((gL, -0.3), gR - gL, 0.3, fc='none', ec='#5b6470', lw=0.5, ls='--'))
ax.text((gL + gR) / 2, -0.62, 'actuator bed under the green (2 m pitch, as the drills green)', ha='center', fontsize=6.5, color='#3b434d')
# the surface, true scale (the shapes move it by up to ±0.25 m)
xs = np.linspace(-R, R, 400); ys = []
pd = math.hypot(pot['u'], pot['w'] + 0.5)
for x in xs:
    if gL <= x <= gR: y = 0.25
    elif x < gL: y = 0.25 * max(0, 1 - (gL - x) / 4)
    else: y = 0.25 - 0.55 * min(1, (x - gR) / (R - gR))   # the run-off falls away to the frame
    if abs(-x - pd) < pot['rx']: y = -1.1 + 0.05
    ys.append(y)
ys = np.array(ys); ys[-1] = 0; ys[0] = 0
inpot = np.abs(-xs - pd) < pot['rx']
ax.fill_between(xs, -0.3, ys, where=~inpot, color='#cde6b8'); ax.plot(np.where(inpot, np.nan, xs), ys, color='#2f6a2a', lw=0.8)
gm = (xs >= gL) & (xs <= gR); ax.plot(xs[gm], ys[gm], color='#2f9a2a', lw=2.4)
# pot: the sod wall on the green side
px0 = -pd - pot['rx']; px1 = -pd + pot['rx']
ax.add_patch(Rectangle((px0, -1.1), px1 - px0, 0.22, fc='#ecd59a', ec='#a8873a', lw=0.5)); ax.plot([px0, px0], [-1.1, 0.03], color='#6b8f4e', lw=1.2); ax.add_patch(Rectangle((px1 - 0.45, -1.1), 0.45, 1.3, fc='#8c7a52', ec='none'))
ax.add_patch(Rectangle((px0, -1.6), px1 - px0, 0.5, fc='#c9ced5', ec='#7b8794', lw=0.6))
ax.annotate('pot: floor 1.1 m down, stacked-sod wall', xy=(px1 - 0.2, -0.5), xytext=(-19, 1.6), fontsize=7, arrowprops=dict(arrowstyle='-', lw=0.5))
ax.annotate('green, +0.25 m; its shape ±0.25', xy=(0, 0.25), xytext=(-4, 2.2), fontsize=7, arrowprops=dict(arrowstyle='-', lw=0.5))
ax.annotate('run-off falls 0.55 m to the frame', xy=(R - 3, ys[-20]), xytext=(9, 1.6), fontsize=7, arrowprops=dict(arrowstyle='-', lw=0.5))
ax.annotate('brushed frame, flush; the seam', xy=(R, 0), xytext=(15.5, -3.9), fontsize=7, arrowprops=dict(arrowstyle='-', lw=0.5))
ax.text(-L, 0.25, 'A', fontsize=12, weight='bold'); ax.text(L - 0.8, 0.25, 'A', fontsize=12, weight='bold')
ax.text(-21.8, -2.95, 'pit 2.6 m', fontsize=6.5, color='#6b6152')
ax.set_xlim(-L - 0.5, L + 0.5); ax.set_ylim(-4.4, 2.8)
ax.plot([-20, -10], [-4.2, -4.2], color=INK, lw=1.4); ax.text(-15, -4.05, '10 m (true scale, no exaggeration)', ha='center', fontsize=6.5)
# down the line
ax2 = fig.add_axes([0.05, 0.1, 0.9, 0.3]); ax2.axis('off')
zs = [-(100 * YD) - 6, R + 2]
ax2.plot([-100 * YD - 8, 22], [0, 0], color='#2f6a2a', lw=1); ax2.fill_between([-100 * YD - 8, -R - 1], -1.0, 0, color='#d4ebc2'); ax2.fill_between([-R, R], -1.0, 0, color='#cde6b8')
ax2.plot([-R, -R], [-1, 0.2], color='#7b8794', lw=2); ax2.plot([R, R], [-1, 0.2], color='#7b8794', lw=2)
for s in D['spots']:
    xs_ = -(s['z'] - C['z'])
    ax2.plot(xs_, 0, 'o', ms=5, mfc='white' if s['fixed'] else ACC, mec=INK); ax2.text(xs_, -2.4, f"{s['yd']}", ha='center', fontsize=7, weight='bold')
    ax2.plot([xs_ - 3.2, xs_ - 3.2], [0, 1.55], color=MUTE, lw=0.6); ax2.plot(xs_ - 3.2, 1.55, marker='o', ms=2.5, color=MUTE)
ax2.text(-100 * YD - 8, -2.4, 'yd', fontsize=7, color=MUTE)
ax2.plot([-100 * YD - 3.2, 0], [1.55, 0.25], color=ACC, lw=0.6, ls=':')
ax2.text(-60, 2.4, 'the camera, 3.2 m behind and 1.55 m over each ball; from 100 yd it sees the green 1° below level, from 35 yd 4°', fontsize=7, color=MUTE, ha='center')
ax2.text(-60, -3.6, 'Along the line (north to the right), vertical ×4: level from the farthest spot to the table. The spots and the strip sit at the campus\'s own grade.', fontsize=7, color=MUTE, ha='center')
ax2.text(0, 0.6, 'table', ha='center', fontsize=7)
ax2.set_xlim(-100 * YD - 10, 24); ax2.set_ylim(-4.2, 3.2)
pdf.savefig(fig); plt.close(fig)

# ---------- 6. the spots: what you see ----------
def view(ax, spot, ang, inplay=1, title=''):
    W_, H_ = 844, 390; vf = math.radians(50); asp = W_ / H_
    bx, bz = spot; cx, cy, cz = bx, 1.55, bz + 3.2
    alpha = math.atan2(1.55, 3.2); beta = math.atan((2 * 0.88 - 1) * math.tan(vf / 2)); pitch = alpha - beta
    f = np.array([0, -math.sin(pitch), -math.cos(pitch)]); r = np.array([1, 0, 0]); u = np.cross(r, f)
    th = math.tan(vf / 2)
    def pr(x, y, z):
        d = np.array([x - cx, y - cy, z - cz]); zc = d @ f
        if zc < 0.3: return None
        return (W_ / 2 + (d @ r) / zc / (th * asp) * W_ / 2, H_ / 2 - (d @ u) / zc / th * H_ / 2)
    ax.set_xlim(0, W_); ax.set_ylim(H_, 0); ax.set_aspect('equal'); ax.set_xticks([]); ax.set_yticks([])
    hy = pr(cx, cy, cz - 1e5)[1]
    ax.add_patch(Rectangle((0, 0), W_, hy, fc='#eef2f7')); ax.add_patch(Rectangle((0, hy), W_, H_ - hy, fc='#e4eedb'))
    def poly(pts, **k):
        q = [pr(*p) for p in pts]
        if any(v is None for v in q): return
        ax.add_patch(Polygon(q, closed=True, **k))
    st = D['strip']
    poly([(st['x'] - st['half'] - st['rough'], 0, st['z0']), (st['x'] - st['half'], 0, st['z0']), (st['x'] - st['half'], 0, min(st['z1'], cz - 1)), (st['x'] - st['half'] - st['rough'], 0, min(st['z1'], cz - 1))], fc=ROUGH, ec='none')
    poly([(st['x'] - st['half'], 0, st['z0']), (st['x'] + st['half'], 0, st['z0']), (st['x'] + st['half'], 0, min(st['z1'], cz - 1)), (st['x'] - st['half'], 0, min(st['z1'], cz - 1))], fc=FAIR, ec='none')
    for p in S['PODS']: poly([(p['x'] + p['r'] * math.cos(a), 0, p['z'] + p['r'] * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 40)], fc='#a7d38f', ec='#5f9a4d', lw=0.4)
    poly([(C['x'] + (R + 0.3) * math.cos(a), 0, C['z'] + (R + 0.3) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 120)], fc='#7b8794', ec='none')
    g = np.array(D['grid']); stp = D['gridStep']; n = g.shape[0]; polys, cols = [], []
    for j in range(0, n, 1):
        for i in range(0, n, 1):
            c = g[j][i]
            if not c: continue
            u0, w0 = -R + i * stp, -R + j * stp; s2 = stp
            q = [pr(*(lambda xz: (xz[0], 0, xz[1]))(W(uu, ww, ang))) for uu, ww in ((u0, w0), (u0 + s2, w0), (u0 + s2, w0 + s2), (u0, w0 + s2))]
            if any(v is None for v in q): continue
            polys.append(q); cols.append(COL[c])
    ax.add_collection(PolyCollection(polys, facecolors=cols, edgecolors=cols, linewidths=0.3))
    for h in D['holes']:
        hx, hz = W(h['u'], h['w'], ang); top = 2.13 if h['n'] == inplay else 0.55
        a, b = pr(hx, 0.25, hz), pr(hx, 0.25 + top, hz)
        ax.plot([a[0], b[0]], [a[1], b[1]], color='#333', lw=0.9 if h['n'] == inplay else 0.6)
        ax.plot([b[0], b[0] + (6 if h['n'] == inplay else 3)], [b[1], b[1] + 1.5], color='#f5c542' if h['n'] == inplay else '#ffffff', lw=3 if h['n'] == inplay else 1.6, solid_capstyle='butt')
    bp = pr(bx, 0.02, bz); ax.plot(*bp, 'o', ms=4, mfc='white', mec='#555')
    ax.set_title(title, fontsize=8.5, loc='left')

fig = page('6  The spots: what you see, and the lie', 'Sketches through the game\'s own camera at 844 × 390 (phone landscape), the table at its home angle unless marked.\nThe hole in play has a full flagstick (yellow flag); the others knee-high pins (the pins question).')
VW = [(D['turns'][0]['near'], 0, 1, f"nearest spot ({D['turns'][0]['near']['yd']:.0f} yd), home angle"), (None, 0, 1, '35 yd, home angle'), (None, 120, 3, '35 yd, turned 120° (hole 3 in play)'), (None, 0, 1, '75 yd, home angle')]
spots35 = [s for s in D['spots'] if s['yd'] == 35][0]; spots75 = [s for s in D['spots'] if s['yd'] == 75][0]
for k, (sp, ang, ip, tt) in enumerate(VW):
    ax = fig.add_axes([0.04 + (k % 2) * 0.47, 0.52 - (k // 2) * 0.24, 0.44, 0.22])
    s = (sp['x'], sp['z']) if sp else ((spots35['x'], spots35['z']) if '35' in tt else (spots75['x'], spots75['z']))
    view(ax, s, ang, ip, tt)
ys = 0.235
fig.text(0.04, ys, 'Spots (Proposed)', weight='bold', fontsize=10)
what = {17: 'on the apron, 5 yd short of the green', 25: 'just off the frame', 35: 'on the strip', 50: 'on the strip', 75: 'on the strip', 100: 'at the end of the new path'}
rows = [(('*' if not s['fixed'] else '') + str(s['yd']), what[s['yd']], f"to the holes {s['lo']:.0f}–{s['hi']:.0f} yd") for s in D['spots']]
for i, (a, b, c) in enumerate(rows):
    yy = ys - 0.026 * (i + 1); fig.text(0.04, yy, a + ' yd', weight='bold', fontsize=7.8); fig.text(0.085, yy, b, fontsize=7.6); fig.text(0.33, yy, c, fontsize=7.6, color=MUTE)
fig.text(0.5, ys, 'The lie (Proposed)', weight='bold', fontsize=10)
for i, s in enumerate(['Picked in the fly-out: Fairway, Rough or Sand, using the shared lie rules (src/lie.js).',
                       'Recommended: the ball moves to show it, onto the mown strip, the rough strip beside it',
                       '   or a small sand tray at the spot. Sand is a lie only: speed and spin come off, as on the',
                       '   courses; no explosion shots (a splash can\'t be played off a mat).',
                       'Shots under the R10\'s reliable length get a few plain words: "Tool only: your R10 may',
                       '   not read chips this short", set from your chip test.']):
    fig.text(0.5, ys - 0.026 * (i + 1), s, fontsize=7.6)
pdf.savefig(fig); plt.close(fig)

# ---------- 7. checks and next ----------
fig = page('7  Checks, and what comes next')
y = 0.88
def item(t, b=False, dy=0.027, size=8.3, color=INK):
    global y; fig.text(0.05, y, t, weight='bold' if b else 'normal', fontsize=size, color=color); y -= dy
item('Measured on this plan (tools/short-game/table.mjs, plan-data.mjs)', True, 0.034, 10)
for s in [f"Green {D['checks']['greenM2']} m²; every hole 3.9 m or more inside its edge; bunkers 0.5 m or more off the green and 1 m or more inside the frame.",
          f"Holes over 200 random shapes at each strength: the steepest {max(st['cup'] for st in D['stats']):.1f}% (the limit is 3%).",
          f"The steepest ground off a face: Gentle {D['stats'][0]['max']:.1f}%, Tour {D['stats'][1]['max']:.1f}%, Wild {D['stats'][2]['max']:.1f}% (the drills green's limits: 3, 5.5, 7.5).",
          f"The nearest spot over every turn (5° steps): {D['nearYd'][0]:.1f}–{D['nearYd'][1]:.1f} yd from the middle; never on sand.",
          f"The 110 yd pod {D['checks']['podGap'][4]['gap']:.1f} m from the table's edge; the 70 yd pod {D['checks']['podGap'][2]['gap']:.0f} m; the strip {D['checks']['stripPodGap']:.0f} m or more from any pod.",
          f"The path extension {D['checks']['putGap']:.0f} m north of the putting course's outline; the hedge and the two masts west of the table untouched.",
          'The table inside today\'s short-game box (x −146 to −68, z −76 to −214).']:
    item('•  ' + s)
y -= 0.015
item('Kept as scenery', True, 0.034, 10)
for s in ['The five pods with their greens, flags, glow rings and pole lights. They have no lit yardage plaques (only the range\'s targets do), so nothing to drop.',
          'The old tee. Its four lie plaques (FW, RGH, SAND, UP) were for the old station; I\'d take them off so the tee doesn\'t read as a place to hit from.',
          'A ball that happens to land on a pod behaves as on any green.']:
    item('•  ' + s)
y -= 0.015
item('The R10 chip test (with you, early)', True, 0.034, 10)
for s in ['Open the camera check page (Practice Ground, bottom link), connect the R10, open R10 shots.',
          'Hit five chips each at about 5, 10, 15 and 20 yd with your normal chipping swing.',
          'Send how many of each registered, and the Copy report text. The shortest real-swing spot is set from that.']:
    item('•  ' + s)
y -= 0.015
item('After your yes', True, 0.034, 10)
for s in ['Blockout: the table, the strip and the spots on the campus; its own page, short-game.html, with the card going live.',
          'Free practice and Landing spot; the shot tool with the wedges and short irons, the bar reaching down for short chips; live swings.',
          'Renders from every spot at phone size before any art, with the pods and tee behind and beside it.',
          'Then the art pass (matching the drills green: bentgrass, the brushed frame, its own floodlight masts, the paths and lamps).']:
    item('•  ' + s)
pdf.savefig(fig); plt.close(fig)
pdf.close()
print(out)
