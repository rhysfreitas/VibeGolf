"""The putting course's blockout review book: white pages, letter landscape, renders from the game.
   node tools/putting-course/check.mjs                       (out/check.json: the numbers, on the game's ground)
   ROUTE=full|quick|long ONLY=starts,overview,views,round node tools/putting-course/course-check.mjs   (the renders)
   python3 tools/putting-course/review.py [out.pdf]
Cover (what is built, two views of the course), every hole of every routing from its start (six to a page, its numbers
and story, lines for notes), then the screens (menu, card, fly-out, tool, a finished round)."""
import json, os, sys, textwrap, re
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, 'out', 'blockout')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'putting-course-blockout-review-1.pdf')
C = json.load(open(os.path.join(HERE, 'out', 'check.json')))
SRC = open(os.path.join(HERE, '..', '..', 'src', 'putting', 'course-holes.js')).read()
INK, SOFT, FAINT = '#1f1e1c', '#5f5e5a', '#b9b7af'
plt.rcParams.update({'font.size': 8, 'font.family': 'DejaVu Sans', 'text.color': INK})
RN = {'full': 'The full 18', 'quick': 'The quick nine', 'long': 'Long putts'}

# the stories, in routing order, from the game's own data
def stories(route):
    block = SRC[SRC.index(f'  {route}: ['):]
    block = block[:block.index('\n  ],')]
    return re.findall(r"story: '((?:[^'\\]|\\.)*)'", block)


def page(fig, title, sub=None):
    fig.text(0.04, 0.955, title, fontsize=15, fontweight='bold', color=INK)
    if sub: fig.text(0.04, 0.925, sub, fontsize=8.5, color=SOFT)


def img(fig, path, box):
    ax = fig.add_axes(box); ax.axis('off')
    if os.path.exists(path): ax.imshow(Image.open(path).convert('RGB'))
    else: ax.text(0.5, 0.5, 'missing: ' + os.path.basename(path), ha='center', color=SOFT)
    return ax


with PdfPages(OUT) as pdf:
    # cover
    fig = plt.figure(figsize=(11, 8.5), facecolor='white')
    page(fig, 'Putting course · blockout review 1', 'Peaks and Troughs, built on the Practice Ground campus as a fifth station · 2 December 2026')
    img(fig, os.path.join(R, 'over-air.png'), [0.04, 0.47, 0.45, 0.42]); img(fig, os.path.join(R, 'over-terrace.png'), [0.51, 0.47, 0.45, 0.42])
    tot = {k: sum(h['lengthFt'] for h in C[k]) for k in ('full', 'quick', 'long')}
    body = [
        'What is built: the plan book\'s Peaks and Troughs baked every 0.5 m into the game (src/putting/course-field.js), the same',
        'heights the ball rolls on and the mesh draws (bicubic between samples; within 1 cm of the plan book\'s landforms, tested).',
        'The course sits in its hollow west of the tee line with its banks up to the campus, the burn cut into the bank with two',
        'timber footbridges, 18 cups each with a knee-high pin (the hole in play\'s pennant yellow), start markers for the routing,',
        'and four masts on the rim lighting it. The west berm now starts past the course\'s banks; the trees that stood there are gone.',
        '',
        f'Play (putting-course.html, a tile on the Practice Ground page): the full 18 ({tot["full"]:,.0f} ft, par 36), the quick nine',
        f'({tot["quick"]:,.0f} ft, par 18), long putts ({tot["long"]:,.0f} ft, par 36), or free putting to any cup. The drills green\'s',
        'camera, grid and readout; the bar tops out at 8 m/s here. Par 2 a hole; a gimme (3 ft) counts one more stroke; the burn',
        'is a stroke and replay; five putts without holing picks up for a 6. Stimp 8 to 10 (9 by default). Putts go to My game.',
        '',
        'Checks: every hole of every routing holes out at stimp 8, 9 and 10 within the bar on the game\'s ground (check.mjs, no',
        'flags); npm test passes; the quick nine played through headlessly with Ideal putts. Not yet: the art pass (lanterns, the',
        'burn and bridges dressed, the turf, the banks, the terrace from below), saving a round in progress, the terrace\'s steps.',
    ]
    for i, l in enumerate(body): fig.text(0.04, 0.42 - i * 0.026, l, fontsize=8.6, color=INK if l else SOFT)
    pdf.savefig(fig); plt.close(fig)

    # the holes, six to a page
    for k in ('full', 'quick', 'long'):
        H, S = C[k], stories(k)
        for p0 in range(0, len(H), 6):
            fig = plt.figure(figsize=(11, 8.5), facecolor='white')
            page(fig, f'{RN[k]} · holes {p0 + 1}–{min(p0 + 6, len(H))}', 'From each hole\'s start as you play it, the slope grid up. Numbers at stimp 9.')
            for j, h in enumerate(H[p0:p0 + 6]):
                c, r = j % 3, j // 3
                x0, y0 = 0.04 + c * 0.315, 0.50 - r * 0.45
                img(fig, os.path.join(R, f'{k}-{p0 + j + 1:02d}.png'), [x0, y0 + 0.14, 0.295, 0.27])
                fall = h['fall']
                fig.text(x0, y0 + 0.125, f"{p0 + j + 1} · {h['name']}", fontsize=9.5, fontweight='bold')
                fig.text(x0, y0 + 0.103, f"{h['lengthFt']:.0f} ft · {'up' if fall > 0.05 else 'down' if fall < -0.05 else 'level'} {abs(fall):.2f} m · breaks {abs(h['breakFt']):.1f} ft · "
                         f"amateur leaves {h['amateur']['medianLeaveFt']:.1f} ft", fontsize=7.6, color=SOFT)
                st = S[p0 + j] if p0 + j < len(S) else ''
                for i, l in enumerate(textwrap.wrap(st, 62)[:2]): fig.text(x0, y0 + 0.082 - i * 0.019, l, fontsize=7.6)
                for i in range(2): fig.add_artist(plt.Line2D([x0, x0 + 0.295], [y0 + 0.025 - i * 0.03] * 2, color=FAINT, lw=0.5))
            pdf.savefig(fig); plt.close(fig)

    # the screens
    fig = plt.figure(figsize=(11, 8.5), facecolor='white')
    page(fig, 'The screens', 'At 667×375 (the smaller phone): the rounds, the card, the green\'s fly-out and the putter\'s bar; a finished quick nine at 844×390.')
    for j, n in enumerate(['menu-667x375', 'card-667x375', 'flyout-667x375', 'tool-667x375']):
        c, r = j % 2, j // 2
        img(fig, os.path.join(R, n + '.png'), [0.04 + c * 0.47, 0.50 - r * 0.42, 0.44, 0.38])
    pdf.savefig(fig); plt.close(fig)
    fig = plt.figure(figsize=(11, 8.5), facecolor='white')
    page(fig, 'A finished round, and the other views', 'The card at the end of the quick nine (Ideal putts, so all ones); from the west bank; the range\'s tee view now.')
    img(fig, os.path.join(R, 'round-end-844x390.png'), [0.04, 0.50, 0.44, 0.38]); img(fig, os.path.join(R, 'over-west.png'), [0.52, 0.50, 0.44, 0.38])
    img(fig, os.path.join(R, 'other-range.png'), [0.04, 0.08, 0.44, 0.38]); img(fig, os.path.join(R, 'hole1-1280x800.png'), [0.52, 0.08, 0.44, 0.38])
    pdf.savefig(fig); plt.close(fig)
print('wrote', OUT)
