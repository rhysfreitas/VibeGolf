"""The drills green's plan for Rhys to mark up: white pages, letter landscape.
   node tools/putting/plan-data.mjs > /tmp/drills.json && python3 tools/putting/plan.py /tmp/drills.json plan.pdf
Page 1 the plan (Tour) with heights, the drills and the cups; page 2 two sections and where it sits on the campus;
page 3 the five shapes it can take. Colours by height follow the putting grid's (blue low, pale, coral high)."""
import json, sys, math
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.patches import Polygon, Rectangle, Circle, FancyArrowPatch

d = json.load(open(sys.argv[1]))
OUT = sys.argv[2] if len(sys.argv) > 2 else 'drills-green-plan.pdf'
FT = 0.3048
xs, zs = np.array(d['xs']), np.array(d['zs'])
X, Z = np.meshgrid(xs, zs)
Y = -Z                                     # north up on the page
CM = LinearSegmentedColormap.from_list('grid', ['#9fc6ea', '#d6e8f2', '#eef4e2', '#f6dccb', '#eea98d'])
INK, SOFT, FAINT = '#1f1e1c', '#5f5e5a', '#a9a79f'
plt.rcParams.update({'font.size': 8, 'font.family': 'DejaVu Sans', 'axes.edgecolor': FAINT, 'text.color': INK})

def arr(name, shape):
    a = np.array([[np.nan if v is None else v for v in row] for row in d['shapes'][shape][name]], dtype=float)
    return a

def green_mask():
    S = arr('S', 'tour'); return ~np.isnan(S)

def base(ax, shape, levels=None, labels=True, lw=0.35):
    H = arr('H', shape); Hg = np.where(green_mask(), H, np.nan)
    lv = levels if levels is not None else np.arange(-0.45, 0.85, 0.05)
    ax.contourf(X, Y, H, levels=np.linspace(-0.4, 0.7, 23), cmap=CM, extend='both')
    if np.nanmax(Hg) - np.nanmin(Hg) > 0.01:
        cs = ax.contour(X, Y, Hg, levels=lv, colors=SOFT, linewidths=lw)
        bold = [l for l in lv if abs(round(l / 0.2) * 0.2 - l) < 1e-6]
        cb = ax.contour(X, Y, Hg, levels=bold, colors=INK, linewidths=lw * 2.2)
        if labels: ax.clabel(cb, fmt=lambda v: f'{v:+.1f}', fontsize=6, inline_spacing=2)
    o = np.array(d['outline']); c = np.array(d['collar'])
    ax.add_patch(Polygon(np.c_[c[:, 0], -c[:, 1]], closed=True, fill=False, ec='#3d3d3a', lw=2.2))   # the steel edge
    ax.add_patch(Polygon(np.c_[o[:, 0], -o[:, 1]], closed=True, fill=False, ec=INK, lw=1.0))
    # white out beyond the deck
    ax.set_xlim(-27, 27); ax.set_ylim(-20.5, 20.5); ax.set_aspect('equal'); ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values(): s.set_visible(False)

def drills(ax, full=True):
    L = d['lane']; x, z0, w = L['x'], L['z0'], L['w']
    z1 = z0 + L['len'] + L['start']
    ax.add_patch(Rectangle((x - w / 2, -z1), w, z1 - (z0 - L['past'] - 0.6), fill=False, ec=INK, lw=0.9))
    ax.add_patch(Rectangle((x - w / 2, -z0), w, L['past'], fc='none', ec=SOFT, hatch='////', lw=0))
    if full:
        for k in range(1, 7):
            zz = z0 + k * 10 * FT
            ax.plot([x - w / 2, x + w / 2], [-zz, -zz], color=INK, lw=0.8)
            ax.text(x - w / 2 - 0.4, -zz, f'{k * 10} ft', ha='right', va='center', fontsize=6.5, color=INK)
        ax.text(x + w / 2 + 0.4, -(z0 - L['past'] / 2), '3 ft zone', ha='left', va='center', fontsize=6, color=SOFT)
        ax.text(x, -(z0 + L['len'] + 1.9), 'PACE LANE\nlevel, 60 ft', ha='center', va='top', fontsize=7, weight='bold')
    for c in d['circles']:
        for r in d['rings']:
            ax.add_patch(Circle((c['x'], -c['z']), r, fill=False, ec=INK, lw=0.7, ls=(0, (3, 2))))
        if full:
            f = math.radians(c['fall']); dx, dy = math.sin(f), math.cos(f)
            ax.add_patch(FancyArrowPatch((c['x'] - dx * 1.2, -c['z'] - dy * 1.2), (c['x'] + dx * 2.3, -c['z'] + dy * 2.3), arrowstyle='-|>', mutation_scale=9, color=INK, lw=1.0))
            ax.text(c['x'] - dx * 3.6, -c['z'] - dy * 3.6, f"{round(c['slope'] * 100)}%\nCIRCLE", ha='center', va='center', fontsize=7, weight='bold')

def cups(ax, shape=None, size=1.0):
    for i, c in enumerate(d['cups']):
        ax.add_patch(Circle((c['x'], -c['z']), 0.62 * size, fc='white', ec=INK, lw=0.9, zorder=5))
        ax.text(c['x'], -c['z'], str(c['n']), ha='center', va='center', fontsize=6.5 * size, weight='bold', zorder=6)

def tier(ax, label=True):
    T = d['features']['tier']; zz = np.linspace(-19, 19, 50)
    msk = green_mask()
    for off, ls in [(-T['w'] / 2, '-'), (T['w'] / 2, '-')]:
        pts = [(T['x'] + T['lean'] * z + off, -z) for z in zz]
        pts = [p for p in pts if inside(p[0], -p[1])]
        if pts: ax.plot(*zip(*pts), color=INK, lw=0.6, ls=(0, (1, 1.5)))
    if label: ax.text(T['x'] + T['lean'] * 13 + 3.2, -13.2, 'TIER STEP\n0.4 m', ha='left', va='center', fontsize=7, weight='bold')

def inside(x, z):
    j = int(round((x - xs[0]) / 0.25)); i = int(round((z - zs[0]) / 0.25))
    return 0 <= i < len(zs) and 0 <= j < len(xs) and green_mask()[i, j]

def north(ax, x, y):
    ax.add_patch(FancyArrowPatch((x, y - 1.5), (x, y + 1.5), arrowstyle='-|>', mutation_scale=10, color=INK, lw=1))
    ax.text(x, y + 1.9, 'N\n(downrange)', ha='center', va='bottom', fontsize=6.5)

def scalebar(ax, x, y):
    for k in range(2):
        ax.add_patch(Rectangle((x + k * 5, y), 5, 0.45, fc=INK if k == 0 else 'white', ec=INK, lw=0.6))
    for k, t in enumerate(['0', '5', '10 m']): ax.text(x + k * 5, y - 0.6, t, ha='center', va='top', fontsize=6.5)
    ax.plot([x, x + 30 * FT], [y + 1.0, y + 1.0], color=SOFT, lw=1.2)
    ax.text(x + 30 * FT + 0.3, y + 1.0, '30 ft', va='center', fontsize=6.5, color=SOFT)

def trench(ax):
    # the service trench along the south side: the actuator heads on show
    c = np.array(d['collar'])
    pts = [(x, z) for x, z in c if z > 9 and -16 < x < 18]
    for x, z in pts[::7]:
        ax.add_patch(Rectangle((x - 0.35, -(z + 1.6) - 0.35), 0.7, 0.7, fc='#6b6a66', ec=INK, lw=0.3))
    xm = np.mean([p[0] for p in pts]); zm = max(p[1] for p in pts)
    ax.text(xm, -(zm + 3.0), 'service trench: the actuator heads on show', ha='center', va='center', fontsize=6.5, color=SOFT)

def header(fig, title, sub):
    fig.text(0.045, 0.95, title, fontsize=15, weight='bold', va='top')
    fig.text(0.045, 0.905, sub, fontsize=8.5, color=SOFT, va='top')
    fig.text(0.955, 0.95, 'VibeGolf · Practice Ground · drills green\nplan draft, 1 December 2026', fontsize=7, color=SOFT, ha='right', va='top')

def notes_lines(fig, x0, y0, x1, n, gap=0.032):
    for k in range(n): fig.add_artist(plt.Line2D([x0, x1], [y0 - k * gap, y0 - k * gap], color='#d3d1c7', lw=0.6))

pdf = PdfPages(OUT)
T = d['shapes']['tour']

# ---------- page 1: the plan ----------
fig = plt.figure(figsize=(11, 8.5)); fig.patch.set_facecolor('white')
header(fig, 'The drills green: plan (Tour shape)', 'About 46 × 33 m, %d m², beside the Swing Lab. Heights in metres against the middle of the green; contours every 5 cm, bold every 20 cm.' % round(d['area']))
ax = fig.add_axes([0.03, 0.06, 0.66, 0.8])
base(ax, 'tour'); drills(ax); tier(ax); trench(ax)
F = d['features']
ax.text(F['hump']['x'] + 2.6, -F['hump']['z'] + 2.4, 'HUMP\n+0.24 m', ha='left', va='bottom', fontsize=7, weight='bold')
ax.text(F['valley']['x'] - 0.5, -F['valley']['z'] + 2.3, 'VALLEY  −0.18 m', ha='center', va='bottom', fontsize=7, weight='bold')
cups(ax)
for name, (a, b) in {'A': ((-25, 3), (25, 3)), 'B': ((7, -18.5), (7, 18.5))}.items():
    ax.plot([a[0], b[0]], [-a[1], -b[1]], color='#c0392b', lw=0.8, ls=(0, (6, 3)), zorder=4)
    for p in (a, b): ax.text(p[0], -p[1], name, color='#c0392b', fontsize=8, weight='bold', ha='center', va='center', bbox=dict(fc='white', ec='#c0392b', boxstyle='circle,pad=0.15', lw=0.7), zorder=7)
north(ax, 24.5, 15.5); scalebar(ax, -25.5, -19.6)
ax.text(-26.6, 17.3, 'steel deck edge', fontsize=6.5, color=SOFT)
# right column: the cups and the key numbers
fx = 0.715
fig.text(fx, 0.85, 'Cups', fontsize=10, weight='bold', va='top')
rows = [(c['n'], c['name'], T['cups'][i]) for i, c in enumerate(d['cups'])]
for k, (n, name, s) in enumerate(rows):
    y = 0.815 - k * 0.026
    fig.text(fx, y, f'{n}', fontsize=8, weight='bold', va='top'); fig.text(fx + 0.02, y, name, fontsize=8, va='top')
    fig.text(0.955, y, f'{s:.1f}%', fontsize=8, va='top', ha='right', color=INK if n in (2, 3) or s <= 3 else '#c0392b')
fig.text(fx, 0.575, 'Colours as the putting grid: blue lower, coral higher.', fontsize=7, color=SOFT, va='top')
fig.text(fx, 0.55, 'Every cup on 3% or less, but the two circle\ncups, which sit on their 2% and 4% slopes.', fontsize=7, color=SOFT, va='top')
fig.text(fx, 0.5, 'Key numbers', fontsize=10, weight='bold', va='top')
key = [('Pace lane', 'level, 3 m wide, marks every 10 ft'), ('Circles', 'steady 2% and 4%, rings at 3, 6, 9 ft'),
       ('Tier', '0.4 m step up to the east'), ('Hump / valley', '+0.24 m crown, −0.18 m swale'),
       ('Steepest off the step', f"{T['maxOff']:.1f}% (a ball rests to {T['rest']}% at stimp 13)"),
       ('Deck', '0.6 m steel edge, 1.4 m fringe collar')]
for k, (a, b) in enumerate(key):
    y = 0.47 - k * 0.034
    fig.text(fx, y, a, fontsize=7.5, weight='bold', va='top'); fig.text(fx, y - 0.015, b, fontsize=7.2, color=SOFT, va='top')
fig.text(fx, 0.255, 'Notes', fontsize=10, weight='bold', va='top'); notes_lines(fig, fx, 0.215, 0.955, 6)
pdf.savefig(fig); plt.close(fig)

# ---------- page 2: sections and the campus ----------
fig = plt.figure(figsize=(11, 8.5)); fig.patch.set_facecolor('white')
header(fig, 'Sections and where it sits', 'Heights drawn 5× the lengths so the shape reads. The deck stands on actuators; the steel edge shows them along the south side.')
lowest = min(v for s in ('A', 'B') for v in d['sections'][s]['h'] if v is not None)
pad = lowest - 0.6
def section(axs, key, title, xlab):
    S = d['sections'][key]; P = np.array(S['pts']); h = np.array([np.nan if v is None else v for v in S['h']])
    t = P[:, 0] if key == 'A' else P[:, 1]
    ok = ~np.isnan(h); g = np.array([v == 'green' for v in S['g']])
    axs.fill_between(t, pad, np.where(ok, h, np.nan), color='#eeece6', lw=0)
    axs.plot(t, np.where(g, h, np.nan), color='#3b6d11', lw=2.0)
    axs.plot(t, np.where(ok & ~g, h, np.nan), color='#7a9a52', lw=1.6)
    ti = t[ok]; hi = h[ok]
    for e, he in ((ti[0], hi[0]), (ti[-1], hi[-1])):
        axs.plot([e, e], [pad, he], color='#3d3d3a', lw=2.4)
    for a in np.arange(math.ceil(ti[0] + 1.2), ti[-1] - 1.0, 2.0):
        k = np.argmin(abs(t - a)); axs.plot([a, a], [pad + 0.05, h[k] - 0.05], color='#b4b2a9', lw=1.0)
        axs.add_patch(Rectangle((a - 0.25, pad + 0.02), 0.5, 0.07, fc='#b4b2a9', ec='none'))
    axs.axhline(pad, color=SOFT, lw=0.8); axs.text(ti[0] - 0.3, pad, 'pad', ha='right', va='center', fontsize=6.5, color=SOFT)
    axs.set_aspect(5); axs.set_ylim(pad - 0.1, max(hi) + 0.35); axs.set_xlim(-26.5, 26.5 if key == 'A' else 20)
    axs.set_yticks([round(v, 1) for v in np.arange(math.ceil(pad * 5) / 5, max(hi) + 0.3, 0.2)]); axs.tick_params(labelsize=6.5)
    axs.set_title(title, loc='left', fontsize=9.5, weight='bold'); axs.set_xlabel(xlab, fontsize=7, color=SOFT)
    for s in ('top', 'right'): axs.spines[s].set_visible(False)
    return t, h
ta, ha = section(fig.add_axes([0.06, 0.6, 0.88, 0.25]), 'A', 'A–A  west to east, through the hump and up the tier', 'metres east of the middle')
for lab, x in [('lane', -16), ('hump · cup 4', 5), ('tier step', 12.5), ('tier', 19)]:
    k = np.argmin(abs(ta - x)); fig.axes[-1].annotate(lab, (x, ha[k]), (x, ha[k] + 0.22), ha='center', fontsize=6.8, arrowprops=dict(arrowstyle='-', color=SOFT, lw=0.6))
tb, hb = section(fig.add_axes([0.06, 0.31, 0.6, 0.25]), 'B', 'B–B  north to south, through the valley, past the hump', 'metres south of the middle (north is left)')
for lab, z in [('valley · cup 5', -11), ('hump flank', 3), ('cup 6', 10.5)]:
    k = np.argmin(abs(tb - z)); fig.axes[-1].annotate(lab, (z, hb[k]), (z, hb[k] + 0.22), ha='center', fontsize=6.8, arrowprops=dict(arrowstyle='-', color=SOFT, lw=0.6))
fig.text(0.06, 0.255, 'Grey posts: actuators under the deck, about every 2 m (drawn, not to scale). The steel edge stands about 0.6 m over the pad.', fontsize=7, color=SOFT)
# the campus inset
ci = fig.add_axes([0.7, 0.05, 0.27, 0.27])
S = d['site']
R = lambda x0, x1, z0, z1, **k: ci.add_patch(Rectangle((x0, -z0), x1 - x0, z0 - z1, **k))
R(-62, 82, -1, -330, fc='#f1efe8', ec=FAINT, lw=0.6); ci.text(62, 45, 'RANGE', ha='center', fontsize=6.5, color=SOFT)
R(-50, 46, 10, -1, fc='#e4e2da', ec=FAINT, lw=0.6); ci.text(44, -15, 'tee line', ha='right', fontsize=6, color=SOFT)
R(60, 68, 6, -5, fc='#c9c6bc', ec=SOFT, lw=0.6); ci.text(64, -13, 'Swing Lab', ha='center', fontsize=6, color=INK)
o = np.array(d['collar']); ci.add_patch(Polygon(np.c_[o[:, 0] + S['x'], -(o[:, 1] + S['z'])], closed=True, fc='#cfe3bb', ec=INK, lw=0.8))
ci.text(S['x'], -S['z'] + 21, 'drills green', ha='center', fontsize=6.5, weight='bold')
ci.plot([94], [20], 'o', color='#c0392b', ms=3.5); ci.plot([89], [20], 'o', mfc='white', mec='#c0392b', ms=3.5)
ci.annotate('', (89.6, 20), (93.4, 20), arrowprops=dict(arrowstyle='-|>', color='#c0392b', lw=0.6))
ci.text(88, 28, 'light mast\nmoves 5 m west', ha='center', va='bottom', fontsize=5.8, color='#c0392b')
ci.set_xlim(40, 150); ci.set_ylim(-22, 52); ci.set_aspect('equal'); ci.set_xticks([]); ci.set_yticks([])
ci.set_title('Where it sits (campus, north up)', fontsize=8, loc='left', weight='bold')
fig.text(0.06, 0.215, 'Notes', fontsize=10, weight='bold', va='top'); notes_lines(fig, 0.06, 0.175, 0.66, 5)
pdf.savefig(fig); plt.close(fig)

# ---------- page 3: the shapes ----------
fig = plt.figure(figsize=(11, 8.5)); fig.patch.set_facecolor('white')
header(fig, 'The shapes it can take', 'Picked between putts in the fly-out; the move is a two-second blend and never happens with a ball rolling or a putt set up. Same colours and contours as page 1.')
order = [('flat', 'Flat', 'the whole surface level: calibration and pure pace'), ('gentle', 'Gentle', '1 to 2% between the cups; the drills as on Tour'),
         ('tour', 'Tour', 'the plan on page 1'), ('wild', 'Wild', 'bigger rolls between the cups; green speed 8 to 10')]
for k, (sid, name, line) in enumerate(order):
    x0 = 0.04 + (k % 2) * 0.47; y0 = 0.47 - (k // 2) * 0.42
    a = fig.add_axes([x0, y0, 0.44, 0.36]); base(a, sid, labels=False, lw=0.3)
    if sid != 'flat': drills(a, full=False); tier(a, label=False)
    cups(a, size=0.8)
    sh = d['shapes'][sid]
    fig.text(x0, y0 + 0.385, name, fontsize=11, weight='bold', va='bottom')
    fig.text(x0, y0 + 0.365, line, fontsize=7.5, color=SOFT, va='bottom')
    fig.text(x0 + 0.44, y0 + 0.387, f"steepest off the step {sh['maxOff']:.1f}%  ·  stimp up to {sh['maxStimp']}  ·  cups {max(c for i, c in enumerate(sh['cups']) if i > 2):.1f}% at most", fontsize=6.5, color=SOFT, ha='right', va='bottom')
fig.text(0.04, 0.035, 'Shuffle (not drawn): a new seeded shape within Tour\'s limits: the hump, valley and tilt move and change size; the pace lane and both circles stay; every cup stays on 3% or less.', fontsize=7.2, color=SOFT)
pdf.savefig(fig); plt.close(fig)
pdf.close()
print('wrote', OUT)
