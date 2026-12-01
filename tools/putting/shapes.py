"""The drills green's shapes sheet: white pages, letter landscape.
   node tools/putting/shapes-data.mjs > /tmp/shapes.json && python3 tools/putting/shapes.py /tmp/shapes.json out.pdf
Colours by height follow the putting grid's (blue low, pale, coral high), on one scale across every panel."""
import json, sys
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.patches import Polygon, Rectangle, Circle

d = json.load(open(sys.argv[1]))
OUT = sys.argv[2] if len(sys.argv) > 2 else 'drills-green-shapes.pdf'
xs, zs = np.array(d['xs']), np.array(d['zs'])
X, Z = np.meshgrid(xs, zs); Y = -Z
CM = LinearSegmentedColormap.from_list('grid', ['#9fc6ea', '#d6e8f2', '#eef4e2', '#f6dccb', '#eea98d'])
INK, SOFT = '#1f1e1c', '#5f5e5a'
plt.rcParams.update({'font.size': 7, 'font.family': 'DejaVu Sans'})
FT = 0.3048

def draw(ax, p, big=False):
    H = np.array([[np.nan if v is None else v for v in r] for r in p['H']], dtype=float)
    Fm = np.array(p['F'], dtype=float)
    Hc = H - np.nanmean(H)                                 # heights about the green's own mean, one colour scale
    ax.contourf(X, Y, Hc, levels=np.linspace(-0.45, 0.45, 19), cmap=CM, extend='both')
    o = np.array(d['outline'])
    from matplotlib.path import Path
    inside = Path(np.c_[o[:, 0], o[:, 1]]).contains_points(np.c_[X.ravel(), Z.ravel()]).reshape(X.shape)
    Hg = np.where(inside, Hc, np.nan)
    ax.contour(X, Y, Hg, levels=np.arange(-0.6, 0.61, 0.05), colors=SOFT, linewidths=0.25 if not big else 0.35)
    ax.contour(X, Y, Hg, levels=np.arange(-0.6, 0.61, 0.2), colors=INK, linewidths=0.55 if not big else 0.75)
    ax.contourf(X, Y, np.where(inside, Fm, np.nan), levels=[0.5, 1.5], colors='none', hatches=['/////'])
    c = np.array(d['collar'])
    ax.add_patch(Polygon(np.c_[c[:, 0], -c[:, 1]], closed=True, fill=False, ec='#3d3d3a', lw=1.4 if big else 1.1))
    ax.add_patch(Polygon(np.c_[o[:, 0], -o[:, 1]], closed=True, fill=False, ec=INK, lw=0.6))
    if 'lane' in p['drills']:
        L = d['lane']; z1 = L['z0'] + L['len'] + L['start']
        ax.add_patch(Rectangle((L['x'] - L['w'] / 2, -z1), L['w'], z1 - (L['z0'] - L['past'] - 0.6), fill=False, ec=INK, lw=0.8))
        for k in range(1, 7): zz = L['z0'] + k * 10 * FT; ax.plot([L['x'] - L['w'] / 2, L['x'] + L['w'] / 2], [-zz, -zz], color=INK, lw=0.5)
    if 'circles' in p['drills']:
        for cc in d['circles']:
            for r in d['rings']: ax.add_patch(Circle((cc['x'], -cc['z']), r, fill=False, ec=INK, lw=0.5, ls=(0, (2, 1.5))))
    for i, (x, z) in enumerate(p['cups']):
        ax.add_patch(Circle((x, -z), 0.75 if big else 0.95, fc='white', ec=INK, lw=0.6, zorder=5))
        ax.text(x, -z, str(i + 1), ha='center', va='center', fontsize=5 if not big else 6, weight='bold', zorder=6)
    ax.set_xlim(-26, 26); ax.set_ylim(-19.5, 19.5); ax.set_aspect('equal'); ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values(): s.set_visible(False)

def header(fig, title, sub):
    fig.text(0.04, 0.955, title, fontsize=15, weight='bold', va='top')
    fig.text(0.04, 0.912, sub, fontsize=8.2, color=SOFT, va='top', wrap=True)
    fig.text(0.96, 0.955, 'VibeGolf · drills green · shapes\nsample sheet, 1 December 2026', fontsize=7, color=SOFT, ha='right', va='top')

def legend(fig, y=0.03):
    fig.text(0.04, y, 'Colour: blue lower, coral higher (as the putting grid), ±0.45 m about each green\'s mean. Contours every 5 cm, bold every 20 cm.\n'
             'Hatched: faces (tier faces, shelf banks, where a drill meets the green), where a ball rolls on rather than stops. Numbered: the nine holes, which never move; only the ground round them does.', fontsize=6.8, color=SOFT)

def grid(fig, panels, cols, rows, top=0.86, bottom=0.07, sub=lambda p: ''):
    W = 0.92 / cols; Hh = (top - bottom) / rows
    for k, p in enumerate(panels):
        c, r = k % cols, k // cols
        x0 = 0.04 + c * W; y0 = top - (r + 1) * Hh
        ax = fig.add_axes([x0, y0 + 0.012, W - 0.012, Hh - 0.04]); draw(ax, p, big=cols <= 3)
        fig.text(x0, y0 + Hh - 0.026, p['title'], fontsize=8.5 if cols <= 3 else 7.8, weight='bold', va='bottom')
        fig.text(x0 + W - 0.014, y0 + Hh - 0.026, sub(p), fontsize=6.4, color=SOFT, va='bottom', ha='right')

pdf = PdfPages(OUT)
fig = plt.figure(figsize=(11, 8.5))
header(fig, 'Shuffle: twelve random shapes at Tour strength', 'Each is built from a lean of the whole green plus three to five pieces (crowns, bowls, spines, swales, one tier or shelf at most), none narrower than about 4 m, the actuators\' reach. '
       'Off the faces nothing is steeper than 5.5%. The nine holes stay put: round each the ground leans 2.5% at most.')
grid(fig, d['random'], 4, 3, sub=lambda p: ', '.join(p['pieces']) + f" · {p['maxSlope']}%")
legend(fig); pdf.savefig(fig); plt.close(fig)

fig = plt.figure(figsize=(11, 8.5))
header(fig, 'One shape, three strengths', 'You pick the strength, the game picks the shape. Gentle keeps everything off the faces under 3%; Tour 5.5%; Wild 7.5%, with the green speed capped at 10 so a ball still stops.')
grid(fig, d['strengths'], 3, 3, sub=lambda p: f"steepest {p['maxSlope']}% · cups to {p['cupMax']}%")
legend(fig); pdf.savefig(fig); plt.close(fig)

fig = plt.figure(figsize=(11, 8.5))
header(fig, 'Named shapes, and the drills calling the shape', 'Top: shapes to come back to, at Tour strength. Bottom: pick the pace ladder or make circle and the green calms round the lane or the circles and brings them up; '
       'the rest of the shape stays.')
grid(fig, d['named'], 3, 2, sub=lambda p: f"steepest {p['maxSlope']}%")
legend(fig); pdf.savefig(fig); plt.close(fig)
pdf.close(); print('wrote', OUT)
