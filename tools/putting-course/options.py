"""The putting course's landform options for Rhys to choose from: white pages, letter landscape.
   node tools/putting-course/options-data.mjs > /tmp/pc.json && python3 tools/putting-course/options.py /tmp/pc.json options.pdf
Page 1 the three side by side (a view from the terrace and a plan each); then a page per layout (the plan with
heights, the view from the terrace, where a ball stops, a section); last, where it sits on the campus and the limits.
Heights are coloured as the putting grid colours them (blue low, pale, coral high)."""
import json, sys, math, os, textwrap
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.colors import LinearSegmentedColormap, LightSource, to_rgb
from matplotlib.patches import Polygon, Rectangle, FancyArrowPatch, Circle, Ellipse
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

d = json.load(open(sys.argv[1]))
IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
img = lambda name: plt.imread(os.path.join(IMG, name + '.png'))
OUT = sys.argv[2] if len(sys.argv) > 2 else 'putting-course-options.pdf'
xs, zs, step = np.array(d['xs']), np.array(d['zs']), d['step']
X, Z = np.meshgrid(xs, zs)
Y = -Z                                      # downrange (north) up on the page
CM = LinearSegmentedColormap.from_list('grid', ['#9fc6ea', '#d6e8f2', '#eef4e2', '#f6dccb', '#eea98d'])
INK, SOFT, FAINT, NEW, WATER = '#1f1e1c', '#5f5e5a', '#a9a79f', '#b4411a', '#4f86b8'
TURF, BANK = np.array(to_rgb('#7fb26a')), np.array(to_rgb('#b9c4a6'))
plt.rcParams.update({'font.size': 8, 'font.family': 'DejaVu Sans', 'axes.edgecolor': FAINT, 'text.color': INK})
IDS = list(d['layouts'].keys())
LS = LightSource(azdeg=300, altdeg=35)
REST10 = d['rest']['10'] * 100
CLASSES = [(0, 3, '#dcebd3', 'cup ground, 3% or less'), (3, 5, '#a9d39b', '3 to 5%: a ball finishes here'),
           (5, REST10, '#f1c983', f'5 to {REST10:.1f}%: it can stop, steep'), (REST10, 100, '#e0876a', f'over {REST10:.1f}%: a bank, it runs off')]


def arrays(L):
    H = np.array(L['H'], dtype=float); I = np.array(L['In'], dtype=bool)
    gz, gx = np.gradient(H, step); S = np.hypot(gx, gz) * 100
    return H, I, S


def stats(L):
    H, I, S = arrays(L); a = I.sum() * step * step
    share = [float(np.mean((S[I] > lo) & (S[I] <= hi))) for lo, hi, *_ in CLASSES]
    return dict(area=a, lo=float(H[I].min()), hi=float(H[I].max()), share=share, steep=float(np.percentile(S[I], 99)))


def clean(ax):
    ax.set_aspect('equal'); ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values(): s.set_visible(False)


def plan(ax, L, labels=True, lw=0.3, extent=None, contours=True, small=False, terrace=True):
    H, I, S = arrays(L)
    lo, hi = -4.6, -0.8
    rgb = CM(np.clip((H - lo) / (hi - lo), 0, 1))[:, :, :3]
    shade = LS.hillshade(H, vert_exag=3, dx=step, dy=step)
    shade = np.flipud(shade) if False else shade
    out = ~I
    rgb = rgb * (0.62 + 0.38 * shade[..., None])
    rgb[out] = (0.80 + 0.2 * shade[out][:, None]) * np.array([0.93, 0.93, 0.90])   # surrounds and banks in grey
    ax.imshow(rgb, extent=[xs[0] - step / 2, xs[-1] + step / 2, -zs[-1] - step / 2, -zs[0] + step / 2], origin='upper', interpolation='bilinear')
    if contours:
        Hm = np.where(I, H, np.nan)
        ax.contour(X, Y, Hm, levels=np.arange(-6, 1, 0.25), colors=SOFT, linewidths=lw * 0.8, alpha=0.7)
        cb = ax.contour(X, Y, Hm, levels=np.arange(-6, 1, 1.0), colors=INK, linewidths=lw * 2.2)
        if not small: ax.clabel(cb, fmt=lambda v: f'{v:+.0f} m', fontsize=6, inline_spacing=2)
        ax.contour(X, Y, np.where(~I, H, np.nan), levels=np.arange(-6, 1, 1.0), colors=FAINT, linewidths=lw * 0.8, linestyles=':')
    o = np.array(L['outline']); ax.add_patch(Polygon(np.c_[o[:, 0], -o[:, 1]], closed=True, fill=False, ec=INK, lw=1.1 if not small else 0.8))
    b = np.array(L['burn']); ax.plot(b[:, 0], -b[:, 1], color=WATER, lw=4 if not small else 2.4, solid_capstyle='round', alpha=0.85)
    for bx, bz in L['bridges']:
        ax.add_patch(Rectangle((bx - 3, -bz - 1.4), 6, 2.8, angle=0, fc='#c9b9a0', ec=SOFT, lw=0.5, zorder=5))
    t = d['terrace']
    if terrace:
        ax.add_patch(Rectangle((t['x0'], -t['z1']), t['x1'] - t['x0'], t['z1'] - t['z0'], fc='#c9b79c', ec=INK, lw=0.6))
        ax.text((t['x0'] + t['x1']) / 2, -(t['z0'] + t['z1']) / 2, 'terrace\n+0.6 m', ha='center', va='center', fontsize=6 if small else 7)
    hp = np.array(d['hedge']); ax.plot(hp[:, 0], -hp[:, 1], color='#8d8a80', lw=1.6, alpha=0.8)
    if labels:
        for lb in L['labels']:
            x, z = lb['at']
            ax.text(x, -z, lb['text'], ha='center', va='center', fontsize=5 if small else 7, fontweight='bold', color=INK,
                    bbox=dict(boxstyle='round,pad=0.2', fc='white', ec='none', alpha=0.75))
    ax.set_xlim(extent[0], extent[1]) if extent else ax.set_xlim(-216, -26)
    ax.set_ylim(extent[2], extent[3]) if extent else ax.set_ylim(-52, 76)
    clean(ax)


def section_line(ax, L):
    (ax_, az), (bx, bz) = L['section']
    ax.annotate('', xy=(bx, -bz), xytext=(ax_, -az), arrowprops=dict(arrowstyle='-', color=NEW, lw=1, ls='--'))
    ax.text(ax_, -az + 2.5, 'A', color=NEW, fontweight='bold', ha='center'); ax.text(bx, -bz - 4, 'A′', color=NEW, fontweight='bold', ha='center')


def scalebar(ax, x, y, n=30):
    ax.plot([x, x + n], [y, y], color=INK, lw=1.2); ax.plot([x, x], [y - 1, y + 1], color=INK, lw=1); ax.plot([x + n, x + n], [y - 1, y + 1], color=INK, lw=1)
    ax.text(x + n / 2, y + 2, f'{n} m', ha='center', fontsize=7)
    ax.annotate('', xy=(x + n + 14, y + 10), xytext=(x + n + 14, y - 1), arrowprops=dict(arrowstyle='-|>', color=INK, lw=1))
    ax.text(x + n + 14, y + 12, 'downrange', ha='center', fontsize=6)


def view(ax, L, exag=3.0, sub=2):
    """The course from the terrace: looking west-north-west, heights exaggerated."""
    H, I, S = arrays(L)
    H, I = H[::sub, ::sub], I[::sub, ::sub]; Xs, Ys = X[::sub, ::sub], Y[::sub, ::sub]
    sh = LS.hillshade(H, vert_exag=2, dx=step * sub, dy=step * sub)
    col = np.where(I[..., None], TURF * (0.55 + 0.6 * sh[..., None]), BANK * (0.6 + 0.45 * sh[..., None]))
    # height tint on the putting surface, so the high ground reads warmer
    t = np.clip((H + 4.4) / 3.4, 0, 1)[..., None]
    col = np.where(I[..., None], col * (0.9 + 0.2 * t) + np.array([0.06, 0.03, -0.02]) * t, col)
    col = np.clip(col, 0, 1)
    ax.plot_surface(Xs, Ys, H * exag, facecolors=col, rstride=1, cstride=1, linewidth=0, antialiased=False, shade=False)
    o = np.array(L['outline'])
    b = np.array(L['burn'])
    def hgt(x, z):
        j = int(round((x - xs[0]) / step)); i = int(round((z - zs[0]) / step))
        j = min(max(j, 0), len(xs) - 1); i = min(max(i, 0), len(zs) - 1)
        return np.array(L['H'][i][j])
    ax.plot(b[:, 0], -b[:, 1], [hgt(x, z) * exag + 0.3 for x, z in b], color=WATER, lw=2.2)
    tr = d['terrace']; ty = tr['y'] * exag
    xx = [tr['x0'], tr['x1'], tr['x1'], tr['x0']]; yy = [-tr['z0'], -tr['z0'], -tr['z1'], -tr['z1']]
    ax.add_collection3d(Poly3DCollection([list(zip(xx, yy, [ty] * 4))], fc='#c9b79c', ec=SOFT, lw=0.4))
    ax.view_init(elev=24, azim=-24)
    ax.set_xlim(-212, -80); ax.set_ylim(-50, 68); ax.set_zlim(-30, 10)
    ax.set_box_aspect((132, 118, 34))
    ax.set_axis_off()
    ax.dist = 6.2


def section(ax, L, exag=5):
    sec = np.array(L['sec']); s, h, inn = sec[:, 0], sec[:, 1], sec[:, 2] > 0
    ax.fill_between(s, -6, h, color='#eeeeea', lw=0)
    ax.plot(s, np.where(inn, h, np.nan), color=TURF * 0.7, lw=2)
    ax.plot(s, np.where(~inn, h, np.nan), color=FAINT, lw=1.2)
    ax.axhline(0.6, color='#c9b79c', lw=0.8, ls='--'); ax.text(s[0] + 1, 0.75, 'terrace +0.6 m', fontsize=6, color=SOFT)
    ax.set_xlim(s[0], s[-1]); ax.set_ylim(min(h.min() - 0.6, -5.2), 1.4)
    ax.set_aspect(exag)
    ax.set_xlabel(f'metres from A (heights ×{exag})', fontsize=7); ax.set_ylabel('m', fontsize=7)
    ax.tick_params(labelsize=6); ax.grid(color='#e5e5df', lw=0.5)
    for sp in ('top', 'right'): ax.spines[sp].set_visible(False)
    ax.text(s[0], h[0] + 0.4, 'A', color=NEW, fontweight='bold'); ax.text(s[-1], h[-1] + 0.4, 'A′', color=NEW, fontweight='bold', ha='right')


def classes(ax, L, small=True):
    H, I, S = arrays(L)
    Sm = np.where(I, S, np.nan)
    ax.contourf(X, Y, Sm, levels=[c[0] for c in CLASSES] + [100], colors=[c[2] for c in CLASSES])
    o = np.array(L['outline']); ax.add_patch(Polygon(np.c_[o[:, 0], -o[:, 1]], closed=True, fill=False, ec=INK, lw=0.7))
    ax.set_xlim(-212, -80); ax.set_ylim(-50, 68); clean(ax)


def render(fig, rect, name, caption=None):
    ax = fig.add_axes(rect); ax.imshow(img(name)); ax.set_xticks([]); ax.set_yticks([])
    for sp in ax.spines.values(): sp.set_edgecolor(FAINT); sp.set_linewidth(0.5)
    if caption: ax.set_title(caption, fontsize=7, color=SOFT, loc='left', pad=3)
    return ax


def page_title(fig, title, sub):
    fig.text(0.04, 0.955, title, fontsize=17, fontweight='bold', va='top')
    fig.text(0.04, 0.905, '\n'.join(textwrap.wrap(sub, 150)), fontsize=8.5, color=SOFT, va='top')
    fig.text(0.96, 0.955, 'VibeGolf · Practice Ground · the putting course · landforms, round 0', fontsize=7, color=SOFT, ha='right', va='top')


with PdfPages(OUT) as pdf:
    ST = {i: stats(d['layouts'][i]) for i in IDS}
    # ---- page 1: the three side by side ----
    fig = plt.figure(figsize=(11, 8.5))
    page_title(fig, 'Three ways to lay out the ground', 'Same outline, terrace, burn and size (about 11,000 m², 18 cups); what changes is where the ridge, the bowl and the tiers sit. Left: from the air over the terrace, looking west (true heights; contour lines every 0.25 m drawn on the turf to read the ground, not in the game). Right: the plan, downrange up, coloured by height like the putting grid.')
    for k, i in enumerate(IDS):
        L = d['layouts'][i]; y0 = 0.6 - k * 0.285
        render(fig, [0.035, y0, 0.5, 0.25], f'{i}-air')
        ax = fig.add_axes([0.545, y0 - 0.005, 0.23, 0.26]); plan(ax, L, labels=True, small=True, terrace=False, extent=(-216, -80, -52, 72))
        ax.annotate('terrace →', xy=(-80, -33), fontsize=5.5, ha='right', color=SOFT)
        fig.text(0.79, y0 + 0.235, L['name'], fontsize=12, fontweight='bold', va='top')
        fig.text(0.79, y0 + 0.205, '\n'.join(textwrap.wrap(L['short'], 40)), fontsize=8, color=SOFT, va='top')
        fig.text(0.79, y0 + 0.17, '\n\n'.join(textwrap.fill(t, 40) for t in L['blurb']), fontsize=6.8, va='top')
    pdf.savefig(fig); plt.close(fig)

    # ---- a page per layout ----
    for i in IDS:
        L = d['layouts'][i]; st = ST[i]
        fig = plt.figure(figsize=(11, 8.5))
        page_title(fig, L['name'], L['short'] + '. ' + ' '.join(L['blurb']))
        ax = fig.add_axes([0.02, 0.04, 0.55, 0.80]); plan(ax, L, extent=(-216, -26, -52, 76)); section_line(ax, L); scalebar(ax, -205, -48)
        ax.text(-214, 74, 'Plan: contours every 0.25 m, bold every metre (heights against the campus ground)', fontsize=7, color=SOFT, va='top')
        render(fig, [0.575, 0.655, 0.40, 0.185], f'{i}-air', 'From the air over the terrace (true heights, contours every 0.25 m)')
        render(fig, [0.575, 0.445, 0.40, 0.185], f'{i}-terrace', 'Standing on the terrace\'s west edge, eye height')
        ax = fig.add_axes([0.575, 0.235, 0.17, 0.17]); classes(ax, L)
        fig.text(0.575, 0.405, f'Where a ball stops at stimp 10', fontsize=8, color=SOFT)
        for n, (lo, hi, c, lab) in enumerate(CLASSES):
            y = 0.375 - n * 0.03
            fig.patches.append(Rectangle((0.775, y), 0.014, 0.022, fc=c, ec='none', transform=fig.transFigure, figure=fig))
            fig.text(0.795, y + 0.004, f'{lab}  ({st["share"][n] * 100:.0f}%)', fontsize=7)
        fig.text(0.775, 0.245, f'Putting surface {st["area"]:,.0f} m²\nLowest {st["lo"]:+.1f} m, highest {st["hi"]:+.1f} m\nSteepest faces about {st["steep"]:.0f}%', fontsize=7, color=INK, va='top')
        ax = fig.add_axes([0.60, 0.035, 0.38, 0.15]); section(ax, L)
        fig.text(0.60, 0.195, 'Section A–A′', fontsize=8, color=SOFT)
        pdf.savefig(fig); plt.close(fig)

    # ---- last page: where it sits and the limits ----
    fig = plt.figure(figsize=(11, 8.5))
    page_title(fig, 'Where it sits, and the limits it is designed to', 'West of the tee line, in a hollow below the Academy\'s terrace. Nothing on the range moves; the short game north of it stays.')
    ax = fig.add_axes([0.03, 0.06, 0.45, 0.80])
    ax.add_patch(Rectangle((-62, 1), 144, 329, fc='#e6efdd', ec='#8aa58a', lw=0.6)); ax.text(10, 200, 'Range', ha='center', fontsize=9)
    ax.add_patch(Rectangle((-50, -10), 96, 11, fc='#b9c2bd', ec='#6d7a73', lw=0.5)); ax.text(0, -6, 'tee line', ha='center', fontsize=6)
    ax.add_patch(Rectangle((-30, -46), 60, 22, fc='#5a4a3c')); ax.text(0, -54, 'Academy', ha='center', fontsize=7)
    ax.add_patch(Rectangle((-146, 76), 78, 138, fc='#eef3e7', ec='#8aa58a', lw=0.6, ls='--')); ax.text(-107, 150, 'Short game\n(unchanged)', ha='center', fontsize=7)
    ax.plot([-66, -66], [60, 232], color='#2f5a32', lw=1.4)
    ax.add_patch(Rectangle((98 - 1, -26 + 14), 46, 33, fc='#cfe6c3', ec='#2f6b3f', lw=0.6)); ax.text(120, 30, 'drills green', ha='center', fontsize=6)
    o = np.array(d['layouts'][IDS[0]]['outline']); ax.add_patch(Polygon(np.c_[o[:, 0], -o[:, 1]], closed=True, fc='#9fd08a', ec=NEW, lw=1.2))
    ax.text(-147, 8, 'putting\ncourse', ha='center', fontsize=8, fontweight='bold')
    t = d['terrace']; ax.add_patch(Rectangle((t['x0'], -t['z1']), t['x1'] - t['x0'], t['z1'] - t['z0'], fc='#c9b79c', ec=NEW, lw=0.8)); ax.text(-50, -33, 'terrace', ha='center', fontsize=6)
    hp = np.array(d['hedge']); ax.plot(hp[:, 0], -hp[:, 1], color='#8d8a80', lw=1.4)
    ax.set_xlim(-225, 150); ax.set_ylim(-70, 345); clean(ax); scalebar(ax, -215, -64, 50)
    notes = [
        ('Size', f'{ST[IDS[0]]["area"]:,.0f} m² of putting surface inside an irregular edge, about {np.ptp(o[:, 0]):.0f} × {np.ptp(o[:, 1]):.0f} m: a fifth larger than the Punchbowl at Bandon (9,300 m²). Fringe and short-grass run-offs round it, then grass banks up to the campus.'),
        ('The hollow', f'The putting surface sits {-max(ST[i]["hi"] for i in IDS):.1f} to {-min(ST[i]["lo"] for i in IDS):.1f} m below the campus (the bottoms of the punchbowls the deepest); next to the terrace it lies about 3.3 m below the deck. The terrace (+0.6 m) looks down over it from the east; the burn runs along the low side with stone footbridges (scenery, no putting over them).'),
        ('Where a ball stops', f'At stimp 8 a ball rests on up to {d["rest"]["8"] * 100:.1f}%, at stimp 10 up to {d["rest"]["10"] * 100:.1f}%. The course runs at 8 to 10. Cups go on 3% or less; the ground a ball should finish on stays under about 5%; steeper faces are banks it plays off.'),
        ('The ridge and the pace bar', f'Rolling up 2.5 m takes about 5.9 m/s before any friction, and today the bar tops out at 6 m/s (about {d["roll6"]["10"] / 0.3048:.0f} ft on a flat green at stimp 10). So each ridge has a saddle or an open end to putt over or round, and the putting course will need the bar to reach about 8 m/s for its 100 ft holes. That is a setting for this page, not a change to the drills green.'),
        ('Same in all three', 'The outline, the terrace, the burn, the size, a true punchbowl sunk into level ground (no lip), a Biarritz swale, a double plateau, a tier somewhere, and one ridge about 2.5 m high. The routings and the 18 cups come next, in the plan book.'),
    ]
    y = 0.84
    for h, tx in notes:
        fig.text(0.52, y, h, fontsize=9, fontweight='bold', va='top')
        fig.text(0.52, y - 0.025, textwrap.fill(tx, 78), fontsize=8, va='top', color=INK)
        y -= 0.025 + 0.022 * (len(textwrap.wrap(tx, 78))) + 0.03
    pdf.savefig(fig); plt.close(fig)
print('wrote', OUT)
