"""The putting course's plan book for Rhys to mark up: white pages, letter landscape.
   node tools/putting-course/check.mjs && node tools/putting-course/book-data.mjs > /tmp/book.json && python3 tools/putting-course/book.py /tmp/book.json book.pdf
Cover (the 18 cups on the ground), the three routings, the contour plan, then every hole of every routing six to a
page (its ground, the straight line and the line that holes it, the numbers, one line on how it plays, lines for
notes), and the checks. Heights coloured as the putting grid colours them (blue low, pale, coral high)."""
import json, sys, math, textwrap
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.colors import LinearSegmentedColormap, LightSource
from matplotlib.patches import Polygon, Rectangle, Circle

d = json.load(open(sys.argv[1]))
OUT = sys.argv[2] if len(sys.argv) > 2 else 'putting-course-plan-book.pdf'
xs, zs, step = np.array(d['xs']), np.array(d['zs']), d['step']
X, Z = np.meshgrid(xs, zs); Y = -Z
H = np.array(d['H'], dtype=float); I = np.array(d['In'], dtype=bool)
gz, gx = np.gradient(H, step); S = np.hypot(gx, gz) * 100
CM = LinearSegmentedColormap.from_list('grid', ['#9fc6ea', '#d6e8f2', '#eef4e2', '#f6dccb', '#eea98d'])
INK, SOFT, FAINT, NEW, WATER, PATH = '#1f1e1c', '#5f5e5a', '#a9a79f', '#b4411a', '#4f86b8', '#c2410c'
RC = {'full': '#1f1e1c', 'quick': '#2563a8', 'long': '#b4411a'}
RN = {'full': 'The full 18', 'quick': 'The quick nine', 'long': 'The long-putt 18'}
plt.rcParams.update({'font.size': 8, 'font.family': 'DejaVu Sans', 'axes.edgecolor': FAINT, 'text.color': INK})
LS = LightSource(azdeg=300, altdeg=35)
LO, HI = -5.0, -1.0
FT = 0.3048
CUPS = {int(k): v for k, v in d['cups'].items()}
R = d['routings']; C = d['check']
REST9 = d['rest']['9'] * 100; REST10 = d['rest']['10'] * 100
EXT = [xs[0] - step / 2, xs[-1] + step / 2, -zs[-1] - step / 2, -zs[0] + step / 2]


def base_rgb():
    rgb = CM(np.clip((H - LO) / (HI - LO), 0, 1))[:, :, :3]
    sh = LS.hillshade(H, vert_exag=3, dx=step, dy=step)
    rgb = rgb * (0.62 + 0.38 * sh[..., None])
    rgb[~I] = (0.80 + 0.2 * sh[~I][:, None]) * np.array([0.93, 0.93, 0.90])
    return rgb
RGB = base_rgb()


def clean(ax):
    ax.set_aspect('equal'); ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values(): s.set_visible(False)


def ground(ax, extent=(-212, -82, -52, 72), fine=False, labels=False, lw=0.3, terrace=True):
    ax.imshow(RGB, extent=EXT, origin='upper', interpolation='bilinear')
    Hm = np.where(I, H, np.nan)
    if fine:
        ax.contour(X, Y, Hm, levels=np.arange(-6, 1, 0.1), colors=SOFT, linewidths=lw * 0.6, alpha=0.55)
        cb = ax.contour(X, Y, Hm, levels=np.arange(-6, 1, 0.5), colors=INK, linewidths=lw * 1.8)
        ax.clabel(cb, fmt=lambda v: f'{v:+.1f}', fontsize=5.5, inline_spacing=1)
    else:
        ax.contour(X, Y, Hm, levels=np.arange(-6, 1, 0.25), colors=SOFT, linewidths=lw * 0.8, alpha=0.6)
        cb = ax.contour(X, Y, Hm, levels=np.arange(-6, 1, 1.0), colors=INK, linewidths=lw * 2.2)
        if labels: ax.clabel(cb, fmt=lambda v: f'{v:+.0f} m', fontsize=6, inline_spacing=2)
    o = np.array(d['outline']); ax.add_patch(Polygon(np.c_[o[:, 0], -o[:, 1]], closed=True, fill=False, ec=INK, lw=1.0))
    b = np.array(d['burn']); ax.plot(b[:, 0], -b[:, 1], color=WATER, lw=3, solid_capstyle='round', alpha=0.85)
    for bx, bz in d['bridges']: ax.add_patch(Rectangle((bx - 3, -bz - 1.4), 6, 2.8, fc='#c9b9a0', ec=SOFT, lw=0.5, zorder=5))
    if terrace:
        t = d['terrace']; ax.add_patch(Rectangle((t['x0'], -t['z1']), t['x1'] - t['x0'], t['z1'] - t['z0'], fc='#c9b79c', ec=INK, lw=0.6))
        ax.text((t['x0'] + t['x1']) / 2, -(t['z0'] + t['z1']) / 2, 'terrace\n+0.6 m', ha='center', va='center', fontsize=6.5)
    ax.set_xlim(extent[0], extent[1]); ax.set_ylim(extent[2], extent[3]); clean(ax)


def flag(ax, x, z, n=None, size=1.0, col=INK, label=True):
    ax.add_patch(Circle((x, -z), 0.55 * size, fc=col, ec='white', lw=0.6, zorder=8))
    ax.plot([x, x], [-z, -z + 4.2 * size], color=col, lw=0.8 * size, zorder=8)
    ax.add_patch(Polygon([[x, -z + 4.2 * size], [x + 2.6 * size, -z + 3.5 * size], [x, -z + 2.8 * size]], closed=True, fc='#f2c230', ec=col, lw=0.4, zorder=8))
    if n is not None and label:
        ax.text(x - 1.0 * size, -z + 2.0 * size, str(n), ha='right', va='center', fontsize=7.5 * size, fontweight='bold', color=col, zorder=9,
                bbox=dict(boxstyle='round,pad=0.12', fc='white', ec='none', alpha=0.85))


def start(ax, x, z, size=1.0, col=INK):
    ax.add_patch(Circle((x, -z), 0.75 * size, fc='white', ec=col, lw=1.1, zorder=8))


def routing_lines(ax, rid, numbers=True, size=0.9):
    col = RC[rid]
    for k, h in enumerate(R[rid]):
        c = CUPS[h['cup']]['at']; s = h['start']
        ax.annotate('', xy=(c[0], -c[1]), xytext=(s[0], -s[1]), arrowprops=dict(arrowstyle='-|>', color=col, lw=1.0, shrinkA=2, shrinkB=3, mutation_scale=7), zorder=7)
        start(ax, *s, size=0.8, col=col)
        if numbers:
            mx, mz = (s[0] + c[0]) / 2, (s[1] + c[1]) / 2
            ax.text(mx, -mz, str(k + 1), fontsize=6.5, fontweight='bold', color='white', ha='center', va='center', zorder=9,
                    bbox=dict(boxstyle='circle,pad=0.18', fc=col, ec='none'))


def page_title(fig, title, sub):
    fig.text(0.04, 0.955, title, fontsize=17, fontweight='bold', va='top')
    fig.text(0.04, 0.905, '\n'.join(textwrap.wrap(sub, 155)), fontsize=8.5, color=SOFT, va='top')
    fig.text(0.96, 0.955, 'VibeGolf · Practice Ground · the putting course · plan book, round 1', fontsize=7, color=SOFT, ha='right', va='top')


def scalebar(ax, x, y, n=20, unit='m'):
    ax.plot([x, x + n], [y, y], color=INK, lw=1.2); ax.plot([x, x], [y - 0.8, y + 0.8], color=INK, lw=1); ax.plot([x + n, x + n], [y - 0.8, y + 0.8], color=INK, lw=1)
    ax.text(x + n / 2, y + 1.4, f'{n} {unit}', ha='center', fontsize=6.5)


def describe(o):
    br = o['breakFt']
    if abs(br) < 1: b = 'nearly straight'
    else: b = f"breaks about {abs(br):.0f} ft {'right to left' if br > 0 else 'left to right'}"
    f = o['fall']
    fall = 'level' if abs(f) < 0.15 else f"{'up' if f > 0 else 'down'} {abs(f):.1f} m"
    return f"{o['lengthFt']:.0f} ft · {fall} · {b}"


def totals(rid):
    L = [o['lengthFt'] for o in C[rid]]
    return len(L), 2 * len(L), sum(L), min(L), max(L)


with PdfPages(OUT) as pdf:
    # ---- 1. cover: the 18 cups and the full 18 ----
    fig = plt.figure(figsize=(11, 8.5))
    page_title(fig, 'The Putting Course', f"Plan book, round 1. Peaks and Troughs (your pick), 18 cups in a hollow below the Academy's terrace, {d['area']:,.0f} m² of putting surface. Par 2 a hole. Three routings over the same cups. Cups are numbered as the full 18 plays them; the lines are the full 18, start (white circle) to cup.")
    ax = fig.add_axes([0.02, 0.04, 0.62, 0.84]); ground(ax, extent=(-212, -66, -52, 72), labels=True, terrace=False)
    ax.text(-67, -33, 'terrace →', ha='right', va='center', fontsize=7, color=SOFT)
    routing_lines(ax, 'full', numbers=False)
    for n, c in CUPS.items(): flag(ax, *c['at'], n=n)
    scalebar(ax, -208, -48, 30); ax.annotate('', xy=(-170, -38), xytext=(-170, -48), arrowprops=dict(arrowstyle='-|>', color=INK, lw=1)); ax.text(-170, -36, 'downrange', ha='center', fontsize=6)
    y = 0.86
    fig.text(0.66, y, 'The routings', fontsize=11, fontweight='bold', va='top'); y -= 0.04
    for rid in ('full', 'quick', 'long'):
        n, par, tot, lo, hi = totals(rid)
        fig.text(0.66, y, RN[rid], fontsize=9, fontweight='bold', color=RC[rid], va='top')
        fig.text(0.66, y - 0.025, f'{n} holes, par {par}, {tot:,.0f} ft in all, putts of {lo:.0f} to {hi:.0f} ft', fontsize=8, va='top')
        y -= 0.065
    y -= 0.01
    fig.text(0.66, y, 'The cups', fontsize=11, fontweight='bold', va='top'); y -= 0.035
    for n, c in CUPS.items():
        col, row = (n - 1) // 9, (n - 1) % 9
        fig.text(0.66 + col * 0.16, y - row * 0.022, f"{n:>2}  {c['name']}", fontsize=7.5, va='top')
    y -= 9 * 0.022 + 0.02
    notes = [f"Every cup on 3% or less; the ground a ball should finish on mostly under 5%; banks steeper than {REST9:.1f}% (stimp 9) are for playing off.",
             f"Every hole of every routing holes out through the game's physics at stimp 8, 9 and 10, all at {d['vmax']} m/s or less on the bar (the putting course's top speed, your pick).",
             'A decent amateur (the shot tool\'s Hit: 1° on the line, 6% on the pace) leaves a fair second putt on every hole: 3 ft plus 12% of the putt or less, half the time.']
    for t in notes:
        fig.text(0.66, y, textwrap.fill(t, 58), fontsize=7.2, va='top', color=SOFT); y -= 0.012 * len(textwrap.wrap(t, 58)) + 0.018
    pdf.savefig(fig); plt.close(fig)

    # ---- 2. the three routings ----
    fig = plt.figure(figsize=(11, 8.5))
    page_title(fig, 'Three routings over the same cups', 'As the Punchbowl changes its holes from day to day, ours change by routing: the same 18 cups played from different starts. Numbers in the circles are the order of play.')
    for k, rid in enumerate(('full', 'quick', 'long')):
        ax = fig.add_axes([0.01 + k * 0.33, 0.2, 0.32, 0.62]); ground(ax, extent=(-210, -84, -48, 64), terrace=False)
        routing_lines(ax, rid)
        for h in R[rid]: flag(ax, *CUPS[h['cup']]['at'], size=0.7, label=False)
        n, par, tot, lo, hi = totals(rid)
        fig.text(0.03 + k * 0.33, 0.83, RN[rid], fontsize=12, fontweight='bold', color=RC[rid])
        fig.text(0.03 + k * 0.33, 0.2, textwrap.fill(f'{n} holes, par {par}, {tot:,.0f} ft. ' + {
            'full': 'Every cup once, round the course clockwise from the terrace: the features one after another.',
            'quick': 'Nine shorter putts on the east side by the terrace: the plateaus, the bowl, the hollow.',
            'long': 'Every cup again from 68 to 95 ft, mostly from the other side: lag putting over the big ground.'}[rid], 62), fontsize=7.5, va='top')
    pdf.savefig(fig); plt.close(fig)

    # ---- 3. the contour plan ----
    fig = plt.figure(figsize=(11, 8.5))
    page_title(fig, 'The ground', f"Contours every 0.1 m, labelled every 0.5 m (heights against the campus ground; the terrace's deck is +0.6 m). The putting surface runs from {H[I].min():+.1f} to {H[I].max():+.1f} m.")
    ax = fig.add_axes([0.02, 0.03, 0.66, 0.86]); ground(ax, extent=(-210, -84, -48, 64), fine=True, terrace=False)
    for lb in d['labels']:
        x, z = lb['at']; ax.text(x, -z, lb['text'], ha='center', va='center', fontsize=7, fontweight='bold', bbox=dict(boxstyle='round,pad=0.2', fc='white', ec='none', alpha=0.8))
    for n, c in CUPS.items(): flag(ax, *c['at'], n=n, size=0.75)
    scalebar(ax, -207, -46, 20)
    ax2 = fig.add_axes([0.70, 0.5, 0.27, 0.32])
    CL = [(0, 3, '#dcebd3', 'cup ground, 3% or less'), (3, 5, '#a9d39b', '3 to 5%: a ball finishes here'),
          (5, REST9, '#f1c983', f'5 to {REST9:.1f}%: it can stop, steep'), (REST9, 100, '#e0876a', f'over {REST9:.1f}%: a bank, it runs on')]
    ax2.contourf(X, Y, np.where(I, S, np.nan), levels=[c[0] for c in CL] + [100], colors=[c[2] for c in CL])
    o = np.array(d['outline']); ax2.add_patch(Polygon(np.c_[o[:, 0], -o[:, 1]], closed=True, fill=False, ec=INK, lw=0.7))
    ax2.set_xlim(-210, -84); ax2.set_ylim(-48, 64); clean(ax2)
    fig.text(0.70, 0.835, 'Where a ball stops at stimp 9', fontsize=8.5, fontweight='bold')
    for n, (lo, hi, c, lab) in enumerate(CL):
        yy = 0.46 - n * 0.03; share = np.mean((S[I] > lo) & (S[I] <= hi)) * 100
        fig.patches.append(Rectangle((0.70, yy), 0.014, 0.02, fc=c, ec='none', transform=fig.transFigure, figure=fig))
        fig.text(0.72, yy + 0.004, f'{lab} ({share:.0f}%)', fontsize=7)
    t = ('Changed from the landforms sheet, to give the putts more to read: the floor tilts about 1.7% toward the burn (it was 1%), '
         'the rolls between the features are stronger, and the mounds are about half as wide again and a third lower, so their faces '
         'are slopes to putt across rather than banks. The crescent, the punchbowl, the plateaus and the swale are as you saw them.')
    fig.text(0.70, 0.31, textwrap.fill(t, 50), fontsize=7.2, va='top', color=SOFT)
    pdf.savefig(fig); plt.close(fig)

    # ---- the holes, six to a page ----
    def hole_panel(fig, rect, rid, k, h, o):
        x0, y0, w, hh = rect
        cup, s = CUPS[h['cup']]['at'], h['start']
        mx, mz = (cup[0] + s[0]) / 2, (cup[1] + s[1]) / 2; B = 22
        mx = min(max(mx, xs[0] + B), xs[-1] - B); mz = min(max(mz, zs[0] + B * 0.72), zs[-1] - B * 0.72)
        ax = fig.add_axes([x0, y0 + 0.11, w, hh - 0.15])
        ground(ax, extent=(mx - B, mx + B, -mz - B * 0.72, -mz + B * 0.72), fine=True, lw=0.35, terrace=False)
        ax.plot([s[0], cup[0]], [-s[1], -cup[1]], color=FAINT, lw=0.9, ls='--', zorder=6)
        p = np.array(o['path']); ax.plot(p[:, 0], -p[:, 1], color=PATH, lw=1.6, zorder=7)
        for m, c in CUPS.items():
            if m != h['cup'] and mx - B < c['at'][0] < mx + B and abs(-c['at'][1] + mz) < B * 0.72: flag(ax, *c['at'], size=0.55, col=FAINT, label=False)
        start(ax, *s); flag(ax, *cup, size=0.8, label=False)
        for sp in ax.spines.values(): sp.set_visible(True); sp.set_edgecolor(FAINT); sp.set_linewidth(0.5)
        scalebar(ax, mx - B + 1.5, -mz - B * 0.72 + 1.5, 6.096 * 1, unit='m')
        ax.texts[-1].set_text('20 ft')
        fig.text(x0, y0 + hh - 0.012, f"{k + 1}  {CUPS[h['cup']]['name']}", fontsize=10, fontweight='bold', va='top', color=RC[rid])
        fig.text(x0 + w, y0 + hh - 0.012, f"cup {h['cup']}  ·  par 2", fontsize=7, va='top', ha='right', color=SOFT)
        fig.text(x0, y0 + 0.1, describe(o), fontsize=7.5, fontweight='bold', va='top')
        am = o['amateur']
        fig.text(x0, y0 + 0.08, textwrap.fill(h['story'] + f" A decent amateur leaves about {am['medianLeaveFt']:.0f} ft.", 66), fontsize=7, va='top')
        for i in range(3): fig.add_artist(plt.Line2D([x0, x0 + w], [y0 + 0.012 + i * 0.016] * 2, color='#cfcfc9', lw=0.6, transform=fig.transFigure))

    for rid in ('full', 'quick', 'long'):
        holes = R[rid]
        for p0 in range(0, len(holes), 6):
            fig = plt.figure(figsize=(11, 8.5))
            page_title(fig, f"{RN[rid]}: holes {p0 + 1}–{min(p0 + 6, len(holes))}",
                       'Contours every 0.1 m. The start is the white circle; dashed, the straight line; orange, the line that holes it at stimp 9. Nearby cups in grey.')
            for j, h in enumerate(holes[p0:p0 + 6]):
                col, row = j % 3, j // 3
                hole_panel(fig, (0.04 + col * 0.32, 0.455 - row * 0.44, 0.29, 0.42), rid, p0 + j, h, C[rid][p0 + j])
            pdf.savefig(fig); plt.close(fig)

    # ---- the checks ----
    fig = plt.figure(figsize=(11, 8.5))
    page_title(fig, 'The checks', 'Every hole of every routing through the game\'s own putting physics (tools/putting-course/check.mjs); 8 m/s is the top of the bar.')
    cols = ['', 'cup', 'ft', 'fall m', 'cup %', 'start %', 'm/s at 8 · 9 · 10', 'break ft', 'amateur leave ft']
    y = 0.86
    for rid in ('full', 'quick', 'long'):
        fig.text(0.04, y, RN[rid], fontsize=9, fontweight='bold', color=RC[rid]); y -= 0.02
        rows = []
        for k, o in enumerate(C[rid]):
            rows.append([str(k + 1), f"{o['cup']} {CUPS[o['cup']]['name']}", f"{o['lengthFt']:.0f}", f"{o['fall']:+.2f}", f"{o['cupSlope']:.1f}", f"{o['startSlope']:.1f}",
                         f"{o['s8']['speed']:.1f} · {o['s9']['speed']:.1f} · {o['s10']['speed']:.1f}", f"{o['breakFt']:+.1f}", f"{o['amateur']['medianLeaveFt']:.0f}"])
        xs_ = [0.04, 0.065, 0.24, 0.28, 0.33, 0.38, 0.44, 0.56, 0.62]
        for c, x in zip(cols, xs_): fig.text(x, y, c, fontsize=6, color=SOFT)
        y -= 0.014
        half = (len(rows) + 1) // 2
        for i, r in enumerate(rows):
            dx = 0 if i < half else 0.0
            for c, x in zip(r, xs_): fig.text(x, y, c, fontsize=6)
            y -= 0.0125
        y -= 0.012
    fig.text(0.72, 0.86, 'Reading it', fontsize=9, fontweight='bold')
    t = ['fall: the cup\'s height less the start\'s (+ uphill).', 'cup %: the steepest ground within 1 m of the cup (3% or less).',
         'start %: the steepest within 0.5 m of the start (a ball must rest there; under 5% wanted).',
         'break: how far the holing line strays from the straight line (+ right of it, so it breaks right to left).',
         'amateur leave: the middle of forty putts struck like the shot tool\'s Hit (1° on the line, 6% on the pace).',
         'Flags none. No two holes in a routing are near-copies (length within 15%, fall within 0.3 m, break within 2 ft, the same climb and dip).']
    yy = 0.83
    for s_ in t:
        fig.text(0.72, yy, textwrap.fill(s_, 44), fontsize=7, va='top', color=SOFT); yy -= 0.012 * len(textwrap.wrap(s_, 44)) + 0.012
    pdf.savefig(fig); plt.close(fig)
print('wrote', OUT)
