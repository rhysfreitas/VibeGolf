# python3 tools/smallhaven/plans.py (after sample.mjs): out/plan<n>.png (the hole from above), out/prof<n>.png (the
# ground along the line with the drives, and the bold line), out/green<n>.png (the green close up with its pins) and
# out/map.png (the house and grounds with the nine holes). White pages, light colours, so they print.
# Indoors the plan is coloured by what the floor is (boards, stone, rugs); what plays as penalty ground (the floor
# below a counter, a table or a rail: a fall) is pale red and hatched; walls and anything that rises through the
# room's ceiling are dark.
import json, os, numpy as np, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.colors import LightSource
from matplotlib.patches import Polygon, Circle
from math import hypot
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); G = os.path.join(OUT, 'grid')
D = json.load(open(f'{G}/holes.json')); SURF = D['SURFS']; KIND = D['KIND']; TEES = D['teeSets']
YD = 0.9144
INK = '#2b2b2b'
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 7})
SC = {'tee': (0.62, 0.82, 0.50), 'green': (0.50, 0.85, 0.40), 'fringe': (0.62, 0.86, 0.52), 'fairway': (0.62, 0.82, 0.50), 'firstcut': (0.70, 0.82, 0.56),
      'rough': (0.80, 0.78, 0.84), 'uncut': (0.55, 0.66, 0.40), 'sand': (0.97, 0.93, 0.78), 'water': (0.58, 0.76, 0.88), 'fall': (0.98, 0.86, 0.84), 'wall': (0.38, 0.36, 0.35), 'roof': (0.78, 0.56, 0.48)}
# indoor floors and furniture tops by what they are (fairway, firstcut, rough)
KC = {'boards': (0.88, 0.76, 0.58), 'herringbone': (0.84, 0.70, 0.52), 'stone': (0.86, 0.85, 0.82), 'tile': (0.86, 0.86, 0.84), 'paving': (0.88, 0.85, 0.79), 'decking': (0.80, 0.68, 0.52),
      'treads': (0.80, 0.66, 0.48), 'counter': (0.70, 0.70, 0.72), 'rug': (0.86, 0.74, 0.78), 'soft': (0.86, 0.84, 0.92), 'wood': (0.74, 0.62, 0.48), 'other': (0.80, 0.80, 0.78)}

def shaded(n, hgt, srf, knd):
    rgb = np.zeros(hgt.shape + (3,))
    for i, s in enumerate(SURF):
        m = srf == i
        if not m.any(): continue
        rgb[m] = SC[s]
        if s in ('fairway', 'firstcut', 'rough', 'tee'):
            for j, k in enumerate(KIND):
                if k in KC: mm = m & (knd == j); rgb[mm] = KC[k] if s != 'tee' else np.array(KC[k]) * 0.85 + np.array(SC['tee']) * 0.15
    # mown stripes on the lawn's fairway
    lawn = knd == KIND.index('lawn')
    yy, xx = np.mgrid[0:hgt.shape[0], 0:hgt.shape[1]]
    stripe = ((xx - yy) // 16) % 2 == 0
    fw = lawn & (srf == SURF.index('fairway')) & stripe
    rgb[fw] = rgb[fw] * 0.93
    shade = LightSource(azdeg=232, altdeg=36).hillshade(hgt, vert_exag=0.5, dx=1, dy=1)
    k = np.clip(0.82 + 0.22 * shade, 0, 1.1)[..., None]
    return np.clip(rgb * k, 0, 1)

def flag(ax, p, col='#c0392b', s=1.0):
    ax.plot(*p, marker='o', ms=2, color=INK, zorder=17); ax.plot([p[0], p[0]], [p[1], p[1] - 9 * s], color=INK, lw=0.7, zorder=17)
    ax.add_patch(Polygon([[p[0], p[1] - 9 * s], [p[0] + 6 * s, p[1] - 7.5 * s], [p[0], p[1] - 6 * s]], fc=col, ec='none', zorder=17))

for h in D['holes']:
    n, W, H = h['n'], h['W'], h['H']
    raw = open(f'{G}/h{n}.bin', 'rb').read()
    hgt = np.frombuffer(raw[:W * H * 4], dtype=np.float32).reshape(H, W).copy()
    srf = np.frombuffer(raw[W * H * 4:W * H * 5], dtype=np.uint8).reshape(H, W)
    knd = np.frombuffer(raw[W * H * 5:], dtype=np.uint8).reshape(H, W)
    rgb = shaded(n, hgt, srf, knd)
    x0, z0 = h['x0'], h['z0']; ext = [x0, x0 + W, z0 + H, z0]
    L = np.array(h['line'])
    P = np.array([*h['line'], *h['tees'].values(), h['tips']])
    cx0, cx1 = P[:, 0].min() - 70, P[:, 0].max() + 70; cz0, cz1 = P[:, 1].min() - 55, P[:, 1].max() + 45
    w, hh = cx1 - cx0, cz1 - cz0; asp = 7.3 / 5.2
    if hh / w < asp: d = (w * asp - hh) / 2; cz0 -= d; cz1 += d
    else: d = (hh / asp - w) / 2; cx0 -= d; cx1 += d
    fig = plt.figure(figsize=(5.2, 7.3), dpi=220); fig.patch.set_facecolor('white')
    ax = fig.add_axes([0.005, 0.005, 0.99, 0.99]); ax.imshow(rgb, extent=ext, interpolation='nearest', zorder=1)
    xs = x0 + np.arange(W) + 0.5; zs = z0 + np.arange(H) + 0.5
    fm = (srf == SURF.index('fall')).astype(float)
    if fm.any(): ax.contourf(xs, zs, fm, levels=[0.5, 1.5], colors='none', hatches=['////'], zorder=2); ax.contour(xs, zs, fm, levels=[0.5], colors='#b5341f', linewidths=0.6, zorder=3)
    um = (srf == SURF.index('uncut')).astype(float)
    if um.any():
        rr, cc = np.nonzero(srf == SURF.index('uncut')); rng = np.random.default_rng(n); k = rng.random(len(rr)) < 0.03
        ax.plot(x0 + cc[k] + 0.5, z0 + rr[k] + 0.5, '^', ms=0.9, mew=0, color='#3f5a2a', zorder=3)
    # contours on the lawn (1 m, labelled every 5)
    lawn = knd == KIND.index('lawn')
    if lawn.any() and lawn.mean() > 0.2:
        hm = np.where(lawn, hgt, np.nan)
        lo, hi = np.floor(np.nanmin(hm)), np.ceil(np.nanmax(hm))
        ax.contour(xs, zs, hm, levels=np.arange(lo, hi + 1, 1), colors='#506070', linewidths=0.15, alpha=0.4, zorder=2)
        cs = ax.contour(xs, zs, hm, levels=np.arange(lo - lo % 5, hi + 1, 5), colors='#405060', linewidths=0.45, alpha=0.6, zorder=2)
        ax.clabel(cs, fontsize=4.5, fmt='%d', inline=True)
    for nm, col, lw in (('water', '#3b6e96', 0.6), ('sand', '#8a6a2a', 0.6), ('green', '#2f6a2a', 0.6), ('fairway', '#4f7a3a', 0.25)):
        ax.contour(xs, zs, (srf == SURF.index(nm)).astype(float), levels=[0.5], colors=col, linewidths=lw, zorder=3)
    for o in h['outlines']:
        ax.add_patch(Polygon(o['poly'], fc='none', ec='#1e1e1e' if o['wall'] else '#5a4a3a', lw=0.5 if o['wall'] else 0.35, zorder=9))
    ax.plot(L[:, 0], L[:, 1], ls=(0, (5, 3)), color='#c99a00', lw=1.1, zorder=14)
    if h.get('bold'): B = np.array(h['bold']['line']); ax.plot(B[:, 0], B[:, 1], ls=(0, (1.5, 2)), color='#b5341f', lw=1.2, zorder=14)
    segs = [(L[i], L[i + 1]) for i in range(len(L) - 1)]; tot = sum(hypot(*(b - a)) for a, b in segs)
    for yd in range(50, int(tot / YD), 50):
        s = tot - yd * YD
        for a, b in segs:
            l = hypot(*(b - a))
            if s <= l:
                p = a + (b - a) * s / l; u = (b - a) / l; nrm = np.array([-u[1], u[0]]) * 6
                ax.plot([p[0] - nrm[0], p[0] + nrm[0]], [p[1] - nrm[1], p[1] + nrm[1]], color=INK, lw=0.8, zorder=15)
                ax.text(p[0] + nrm[0] * 1.7, p[1] + nrm[1] * 1.7, str(yd), fontsize=5.2, ha='center', va='center', zorder=15, color=INK)
                break
            s -= l
    for t in TEES:
        p = h['tees'].get(t['id'])
        if p: ax.plot(p[0], p[1], 'o', ms=4.2, mfc=t['color'], mec=INK, mew=0.6, zorder=16)
    tp = h['tips']; ax.plot(tp[0], tp[1], 'o', ms=6.5, mfc='none', mec=INK, mew=0.8, ls='none', zorder=16)
    ax.annotate(f"tips {h['tipsYards']}", tp, xytext=(6, -2), textcoords='offset points', fontsize=5.2, color='#555', zorder=18)
    flag(ax, h['pin'])
    for i, p in enumerate(h['pins'][1:]): ax.plot(*p, marker='x', ms=3, color=INK, mew=0.6, zorder=17)
    if h['drop']: ax.plot(*h['drop']['p'], marker='D', ms=3.5, mfc='white', mec='#b5341f', mew=0.7, zorder=16); ax.annotate('drop zone', h['drop']['p'], xytext=(5, -6), textcoords='offset points', fontsize=5, color='#b5341f', zorder=18)
    for t in h['targets']:
        ax.plot(*t['p'], marker='o', ms=4, mfc='#e85d3f' if t['bold'] else '#26a6b8', mec=INK, mew=0.5, zorder=16)
        ax.annotate(f"{t['name']} · {t['d']}", t['p'], xytext=(6, 3), textcoords='offset points', fontsize=5.6, zorder=18, bbox=dict(boxstyle='round,pad=0.15', fc='white', ec='none', alpha=0.85))
    for p, t in h['labels']:
        if cx0 < p[0] < cx1 and cz0 < p[1] < cz1:
            ax.annotate(t, p, fontsize=5.4, ha='center', va='center', color='#334', zorder=19, bbox=dict(boxstyle='round,pad=0.15', fc='white', ec='none', alpha=0.8))
    sx, sz = cx0 + 10, cz1 - 10
    ax.plot([sx, sx + 60], [sz, sz], color=INK, lw=1.5, zorder=20); ax.text(sx + 30, sz - 6, '60 m (1 m real)', fontsize=5.3, ha='center', zorder=20, bbox=dict(boxstyle='round,pad=0.1', fc='white', ec='none', alpha=0.8))
    ax.annotate('N', xy=(cx1 - 14, cz0 + 12), xytext=(cx1 - 14, cz0 + 30), fontsize=6.5, ha='center', va='center', zorder=20,
                arrowprops=dict(arrowstyle='-|>', color=INK, lw=0.8), bbox=dict(boxstyle='circle,pad=0.2', fc='white', ec=INK, lw=0.5))
    ax.set_xlim(cx0, cx1); ax.set_ylim(cz1, cz0); ax.set_aspect('equal'); ax.axis('off')
    fig.savefig(f'{OUT}/plan{n}.png', facecolor='white'); plt.close(fig)

    # the profile along the line (and the bold line) with the shots; a roof or ceiling over the line as a bar
    profs = [('along the line', h['prof'], h['drives'])] + ([('the bold line', h['bold']['prof'], h['bold']['drives'])] if h.get('bold') else [])
    fig = plt.figure(figsize=(6.4, 1.75 if len(profs) == 1 else 2.45), dpi=220); fig.patch.set_facecolor('white')
    for i, (title, Pp, dr) in enumerate(profs):
        top = 0.95 - i * (0.88 / len(profs)); hgt_ = 0.88 / len(profs) - (0.22 if len(profs) == 1 else 0.17)
        ax = fig.add_axes([0.075, top - hgt_ - 0.05, 0.915, hgt_])
        s = np.array([p[0] for p in Pp]); y = np.array([p[1] for p in Pp], float)
        floor = np.nanmin(y) - 8
        ax.fill_between(s, floor, y, color='#ece8e0', lw=0, zorder=1, step='mid')
        for k in range(len(Pp) - 1):
            c = SC.get(Pp[k][2], (0.5, 0.5, 0.5)); ax.plot(s[k:k + 2], y[k:k + 2], color=[v * 0.8 for v in c], lw=2.4, solid_capstyle='butt', zorder=3)
        ymax = max(np.nanmax(y) + 8, max([d['apex'] + y[0] + 4 for d in dr.values()] or [0]))
        ceil = [(p[0], p[3]) for p in Pp if p[3] is not None]
        for a, c in ceil:
            if c < ymax + 40: ax.add_patch(plt.Rectangle((a - 1, c), 2, 4, fc=(0.48, 0.40, 0.34), ec='none', zorder=6))
        ymax = max([ymax] + [c + 6 for a, c in ceil if c < ymax + 40])
        sty = {'tour': ('#b5341f', '-', 'tour'), 'mid': ('#4b6fa8', '-', '150 mph')}
        for kk, d in dr.items():
            c, ls, lab = sty[kk]; A = np.array(d['pts']); fl = A[A[:, 2] == 0]
            ax.plot(fl[:, 0], fl[:, 1], color=c, ls=ls, lw=0.9, label=f"{lab} {d.get('club', 'DR')}: {d['carry'] / YD:.0f} carry, {d['total'] / YD:.0f} total, on {d['rest']}" + (', off a wall' if d['rocks'] else ''), zorder=5)
            ax.plot([A[-1, 0]], [A[-1, 1]], marker='v', ms=3, color=c, zorder=7)
        ax.set_xlim(0, s[-1]); ax.set_ylim(floor, ymax); ax.tick_params(labelsize=5.5)
        ax.set_ylabel('m', fontsize=6); ax.grid(alpha=0.2, lw=0.4)
        ttl = f"{title}: tee {h['teeY']:.0f} m, green {h['pinY']:.0f} m ({h['pinY'] - h['teeY']:+.0f} m; climbs {h['rise']}, drops {h['fall']})" if i == 0 else title
        ax.set_title(ttl, fontsize=6.5, loc='left')
        if dr: ax.legend(fontsize=4.8, loc='upper right', frameon=False)
    fig.axes[-1].set_xlabel('metres of course along the line (▼ where it stops; a ceiling or a roof as a brown bar)', fontsize=6)
    fig.savefig(f'{OUT}/prof{n}.png', facecolor='white'); plt.close(fig)

    # the green close up: 0.1 m contours, pins
    pin = np.array(h['pin']); r = 32
    i0, i1 = int(pin[0] - r - x0), int(pin[0] + r - x0); j0, j1 = int(pin[1] - r - z0), int(pin[1] + r - z0)
    i0, j0 = max(0, i0), max(0, j0); i1, j1 = min(W, i1), min(H, j1)
    fig = plt.figure(figsize=(1.6, 1.6), dpi=260); ax = fig.add_axes([0, 0, 1, 1])
    sub = srf[j0:j1, i0:i1]; hh2 = hgt[j0:j1, i0:i1]
    ax.imshow(rgb[j0:j1, i0:i1], extent=[x0 + i0, x0 + i1, z0 + j1, z0 + j0], interpolation='nearest')
    gm = sub == SURF.index('green')
    if gm.any():
        hz = np.where(gm, hh2, np.nan)
        if np.nanmax(hz) - np.nanmin(hz) > 0.05:
            lv = np.arange(np.floor(np.nanmin(hz) * 10) / 10, np.nanmax(hz) + 0.1, 0.1)
            ax.contour(x0 + i0 + np.arange(i1 - i0) + 0.5, z0 + j0 + np.arange(j1 - j0) + 0.5, hz, levels=lv, colors='#2a4a2a', linewidths=0.3)
        ax.contour(x0 + i0 + np.arange(i1 - i0) + 0.5, z0 + j0 + np.arange(j1 - j0) + 0.5, gm.astype(float), levels=[0.5], colors='#1e4a1e', linewidths=0.7)
    for k, p in enumerate(h['pins']): ax.plot(*p, marker='o', ms=3, mfc='#c0392b' if k == 0 else 'white', mec=INK, mew=0.5); ax.annotate(str(k + 1), p, xytext=(3, 3), textcoords='offset points', fontsize=4.5)
    ax.set_xlim(pin[0] - r, pin[0] + r); ax.set_ylim(pin[1] + r, pin[1] - r); ax.set_aspect('equal'); ax.axis('off')
    fig.savefig(f'{OUT}/green{n}.png', facecolor='white'); plt.close(fig)
    print('hole', n)

# the course map: the house and grounds, the nine lines
M = json.load(open(f'{G}/map.json')); nx, ny, c = M['nx'], M['ny'], M['c']
raw = open(f'{G}/map.bin', 'rb').read()
Hm = np.frombuffer(raw[:nx * ny * 4], dtype=np.float32).reshape(ny, nx); Km = np.frombuffer(raw[nx * ny * 4:], dtype=np.uint8).reshape(ny, nx)
MC = {'uncut': (0.62, 0.72, 0.48), 'mown': (0.62, 0.84, 0.50), 'firstcut': (0.70, 0.82, 0.56), 'green': (0.48, 0.84, 0.38), 'sand': (0.96, 0.92, 0.76), 'water': (0.58, 0.76, 0.88),
      'floor': (0.9, 0.8, 0.64), 'stone': (0.88, 0.86, 0.82), 'wood': (0.86, 0.80, 0.70), 'soft': (0.86, 0.84, 0.92), 'wall': (0.4, 0.38, 0.36), 'roof': (0.80, 0.60, 0.52), 'rug': (0.86, 0.74, 0.78), 'felt': (0.4, 0.7, 0.5)}
rgb = np.zeros((ny, nx, 3))
for i, k in enumerate(M['MK']): rgb[Km == i] = MC[k]
shade = LightSource(azdeg=232, altdeg=40).hillshade(Hm, vert_exag=6, dx=c, dy=c)
rgb = np.clip(rgb * np.clip(0.8 + 0.25 * shade, 0, 1.1)[..., None], 0, 1)
fig = plt.figure(figsize=(4.7, 7.75), dpi=220); fig.patch.set_facecolor('white')
ax = fig.add_axes([0.01, 0.01, 0.98, 0.98]); ax.imshow(rgb, extent=[0, 56, 0, 70], interpolation='bilinear')
for h in D['holes']:
    L = np.array(h['line']) / 60 * np.array([1, -1])
    ax.plot(L[:, 0], L[:, 1], ls=(0, (4, 2)), color='#c99a00' if h['n'] >= 6 else '#a0522d', lw=1.2)
    t = np.array(h['tees']['marble']) / 60 * np.array([1, -1]); p = np.array(h['pin']) / 60 * np.array([1, -1])
    ax.plot(*t, 'o', ms=3.5, mfc=TEES[0]['color'], mec=INK, mew=0.5); ax.plot(*p, marker='o', ms=2.5, color='#c0392b')
    ax.annotate(f"{h['n']}", t, xytext=(-7, 4), textcoords='offset points', fontsize=7, weight='bold', color='white' if h['n'] < 6 else INK,
                bbox=dict(boxstyle='circle,pad=0.2', fc='#a0522d' if h['n'] < 6 else 'white', ec=INK, lw=0.5))
for (x, y, t) in ((14, 24.5, 'Study'), (14, 35, 'Games room'), (25, 23.5, 'Hall · stairs'), (32.5, 24, "Kid's room (upstairs)"), (37, 36, 'Kitchen'), (25, 37, 'Pool'), (44.5, 60.6, 'Sandbox'), (36, 48, 'Pergola'), (50, 66, 'Big tree'), (5, 30, 'Side yard'), (25, 9.5, 'Fountain'), (25, 4, 'Front lawn'), (25, -0.5, 'Street')):
    ax.annotate(t, (x, y), fontsize=5.5, ha='center', color='#333', bbox=dict(boxstyle='round,pad=0.15', fc='white', ec='none', alpha=0.75))
ax.plot([2, 12], [-1.6, -1.6], color=INK, lw=1.5); ax.text(7, -2.6, '10 m real = 600 m of course', fontsize=5.5, ha='center')
ax.set_xlim(-0.5, 56.5); ax.set_ylim(-3.5, 70.5); ax.set_aspect('equal'); ax.axis('off')
fig.savefig(f'{OUT}/map.png', facecolor='white'); plt.close(fig)
print('map')
