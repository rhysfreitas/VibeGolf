# On a Roll, grey-box book 2: two more scenes (the pinball table, the hamster's tank). White pages.
#   python3 tools/minigames/on-a-roll/greybox2/book.py      (after shoot.mjs has written out/p_*.png and out/h_*.png)
import os, textwrap, glob, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
from matplotlib.backends.backend_pdf import PdfPages
from PIL import Image
for f in glob.glob('/usr/share/fonts/truetype/liberation/LiberationSans-*.ttf'): fm.fontManager.addfont(f)
plt.rcParams.update({'font.family': 'Liberation Sans', 'pdf.fonttype': 42})
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); DEST = os.path.join(HERE, '..', 'out')
INK = '#1b1f24'; MUTE = '#5b6570'; LINE = '#c9d0d6'
W, H = 11, 8.5; ASP = 844 / 390


class Page:
    def __init__(s, pdf, n, title, sub):
        s.pdf = pdf; s.fig = plt.figure(figsize=(W, H)); s.fig.patch.set_facecolor('white')
        s.fig.text(0.04, 0.935, title, size=21, weight='bold', color=INK, va='center'); s.fig.text(0.04, 0.893, sub, size=11, color=MUTE, va='center')
        s.fig.add_artist(plt.Line2D([0.04, 0.96], [0.868, 0.868], color=LINE, lw=0.8))
        s.fig.text(0.04, 0.03, 'VibeGolf · On a Roll · grey-box book 2: two more scenes · 18 December 2026', size=8, color=MUTE); s.fig.text(0.96, 0.03, str(n), size=8, color=MUTE, ha='right')
        s.x = 0.585; s.y = 0.84; s.wch = 64

    def lh(s, size): return size * 1.36 / 72 / H

    def head(s, t):
        s.y -= 0.008; s.fig.text(s.x, s.y, t.upper(), size=8.5, weight='bold', color=MUTE, va='top'); s.y -= s.lh(8.5) + 0.006

    def para(s, t, size=9.2, color=INK, bullet=None, weight='normal'):
        for i, l in enumerate(textwrap.wrap(t, s.wch - (3 if bullet else 0))):
            if bullet and i == 0: s.fig.text(s.x, s.y, bullet, size=size, color=MUTE, va='top', weight='bold')
            s.fig.text(s.x + (0.018 if bullet else 0), s.y, l, size=size, color=color, va='top', weight=weight); s.y -= s.lh(size)
        s.y -= 0.004

    def bullets(s, items):
        for t in items: s.para(t, bullet='•')

    def steps(s, items):
        for i, t in enumerate(items, 1): s.para(t, bullet=str(i))

    def img(s, name, x, y, w, cap=None):
        hh = w * W / ASP / H; a = s.fig.add_axes([x, y - hh, w, hh]); a.imshow(Image.open(os.path.join(OUT, name + '.png')).convert('RGB')); a.set_xticks([]); a.set_yticks([])
        for sp in a.spines.values(): sp.set_color(LINE); sp.set_linewidth(0.6)
        if cap: s.fig.text(x, y - hh - 0.008, cap, size=7.8, color=MUTE, va='top')
        return y - hh - (0.03 if cap else 0.012)

    def done(s): s.pdf.savefig(s.fig); plt.close(s.fig)


def scene_page(pdf, n, k, title, sub, caps, blocks):
    p = Page(pdf, n, title, sub)
    y = p.img(k + '_tee', 0.04, 0.845, 0.515, caps[0])
    p.img(k + '_over', 0.04, y, 0.2525, caps[1]); y2 = p.img(k + '_ball', 0.3025, y, 0.2525, caps[2])
    p.img(k + '_teeB', 0.04, y2, 0.2525, caps[3])
    for kind, head, body in blocks:
        p.head(head)
        if kind == 'p': p.para(body)
        elif kind == 'b': p.bullets(body)
        else: p.steps(body)
    p.done()


os.makedirs(DEST, exist_ok=True)
with PdfPages(os.path.join(DEST, 'on-a-roll-greybox-book-2.pdf')) as pdf:
    # ---- 1: both tee views
    p = Page(pdf, 1, 'On a Roll: two more scenes', 'The pinball table and the hamster\'s tank, as grey-boxes for you to approve before anything is built')
    y = p.img('p_tee', 0.04, 0.845, 0.515, 'The pinball table from your ledge, through the game\'s camera at phone size (844 x 390).')
    p.img('h_tee', 0.04, y, 0.515, 'The hamster\'s tank from your ledge, the same camera.')
    p.head('What this is')
    p.para('You picked the pinball table and the hamster ball from the scene ideas. These are grey-boxes: plain shapes and flat colours, enough to judge what stands where and whether the view reads. Nothing in the game has changed.')
    p.head('What stays the same')
    p.bullets(['The rules, the field, the pit and its banks, the wall, the seven rings, the two ledges 14 m up, the clock, solo or a partner, and the yardages on the map.',
               'Bests and challenges are shared between scenes, as in Shape It. You would choose the scene on the start screen.',
               'Both are drawn on the game\'s own ground, read from its rules, so every bank, ring and ledge is exactly where the snowfield has it.'])
    p.head('What changes')
    p.bullets(['What everything looks like.', 'The words: "snowball" becomes "pinball" or "hamster ball" in the prompt and the challenges.'])
    p.head('How to read the pictures')
    p.bullets(['Ring 2 is lit and ring 3 is next, as at the start of a run. The big ball is on ring 1.',
               'Only about 8 degrees of the view is above the horizon, so anything tall behind the far ledge shows only its foot. Both scenes are laid out for that strip.',
               'Pages 2 and 3 take a scene each. Page 4 has what each thing becomes, and what building them takes.'])
    p.done()

    # ---- 2: the pinball table
    scene_page(pdf, 2, 'p', 'The pinball table', 'A table the size of a town, at night in an arcade; the ball has dropped into a sunken bowl in the playfield',
               ['From your ledge. The backbox and its marquee behind the far ledge, a pop bumper either side, the ramp top right.',
                'From above the left bank: the whole pit.', 'Beside the pinball: it mirrors the table.', 'From the far ledge: the apron and its cards.'],
               [('p', 'The idea', 'You stand on the table itself. The pit is a sunken bowl in the middle of the playfield, the pinball is 28 m across, and you knock it from one lit insert to the next. A ball landing beside it is a kicker firing under the playfield.'),
                ('b', 'What is drawn', [
                    'The playfield: blue and purple wedges with cream rays, and arrow inserts running from each ring to the next, so the route reads from the tee. In the game they could light as you go.',
                    'The banks: steel aprons with a red lane line. The wall: a white rubber rail with a neon tube along the top and a red star post every few metres; a low chrome kerb in front of each ledge.',
                    'Rings: red posts with rubber rings; lamps on the lit ring (amber) and the next (blue).',
                    'Behind the far ledge: three pop bumpers, the top lanes and the backbox with ON A ROLL in lights. Right: a clear ramp and a spinner. Left: four targets spelling ROLL.',
                    'Behind your ledge, seen from the far one: the slingshots, the two flippers and the apron with its cards. Round the horizon, the glow of other machines.']),
                ('s', 'Yours to pick', [
                    'The pinball is a perfect mirror here, and a mirror ball doesn\'t show that it is rolling (the snowball shows it by its facets). Plain chrome, or a painted stripe so you can see it roll?',
                    'Night with neon as drawn, or a bright table under the arcade\'s lights?',
                    'Anything you want from a real table that isn\'t here.']),
                ('p', 'To know', 'The mirror is the table drawn a second time into the ball. In the game that would happen only when the pinball has moved, as Mirror Lake does. Not yet measured on a phone.')])

    # ---- 3: the hamster's tank
    scene_page(pdf, 3, 'h', 'The hamster\'s tank', 'A hollow in the deep bedding of a giant tank on a sunny day, about 155 times life size',
               ['From your ledge. The wheel and the water bottle left of him, the food bowl, the tubes and the books right.',
                'From above the left bank: the whole pit.', 'Beside him: golden, white cheeks, running toward ring 2.', 'From the far ledge: the window behind your ledge.'],
               [('p', 'The idea', 'The snowball is a clear hamster ball with the hamster running inside it (at this scale an 18 cm ball is 28 m across). A golf ball landing near him sends him scurrying straight away from it, which is the game\'s shove as it is.'),
                ('b', 'What is drawn', [
                    'The floor and banks: wood shavings, paler where he runs and browner up the banks. His track through them would stay, as the snowball\'s does.',
                    'The wall: a palisade of round sticks (a bendy log bridge stood on edge), low in front of each ledge.',
                    'Rings: sunflower seeds stood round each one. Carrot tips mark the lit ring, blueberries the next.',
                    'The ledges: wooden platforms with a flag on each post.',
                    'Behind the far ledge: the wheel, the water bottle on the glass, the food bowl, a hideout, yellow tubes up to a blue lookout pod. Broccoli for trees, seeds for boulders, a carrot, chew blocks, a hay heap.',
                    'Through the glass: a bookshelf and a door behind the far ledge; the window, curtains and a plant on the sill behind yours.',
                    'He stays upright and faces the way he is going while the clear shell turns round him, so you can see that it rolls and which way.']),
                ('s', 'Yours to pick', [
                    'The hamster: golden with white cheeks as drawn, or another colour, and a name if you want one.',
                    'A hit in flight: proposed, he tumbles once and runs on. Nothing harsher.',
                    'A sunny room as drawn, or evening with a lamp on.'])])

    # ---- 4: what each thing becomes, building them
    p = Page(pdf, 4, 'What each thing becomes, and building them', 'The same game piece in the three scenes')
    rows = [('', 'The snowfield (built)', 'The pinball table', 'The hamster\'s tank'),
            ('The big ball', 'A snowball', 'A chrome pinball', 'A hamster in a clear ball'),
            ('The floor', 'Groomed snow with gentle slopes', 'A painted playfield with arrow inserts', 'Wood shavings'),
            ('The banks', 'Blue ice slopes', 'Steel aprons with a red lane line', 'Shavings heaped up the sides'),
            ('The wall', 'Ice blocks', 'A rubber rail, a neon tube, star posts', 'A palisade of round sticks'),
            ('A ring', 'Rune stones; braziers on the lit one', 'Posts with rubber rings; lamps on the lit one', 'Sunflower seeds; carrots on the lit one, blueberries on the next'),
            ('The ledges', 'Ice ledges, plank decks, braziers', 'Brass decks with lamps', 'Wooden platforms with flags'),
            ('A landing shoves it', 'Snow puffs up, it rolls away', 'A kicker fires under the playfield', 'He scurries away from it'),
            ('Round the pit', 'Seracs, a crag, mountains, the aurora', 'Bumpers, ramp, targets, flippers, the backbox', 'Wheel, bottle, bowl, tubes, the bedroom through the glass')]
    xs = [0.04, 0.2, 0.44, 0.7]; wc = [24, 36, 40, 40]; y = 0.835
    for ri, r in enumerate(rows):
        n = 1
        for c, x, wcol in zip(r, xs, wc):
            ls = textwrap.wrap(c, wcol) or ['']; n = max(n, len(ls))
            for j, l in enumerate(ls): p.fig.text(x, y - j * p.lh(9), l, size=8 if ri == 0 else 9, color=MUTE if ri == 0 else INK, va='top', weight='bold' if (ri == 0 or x == xs[0]) else 'normal')
        y -= p.lh(9) * n + 0.008; p.fig.add_artist(plt.Line2D([0.04, 0.96], [y + 0.004, y + 0.004], color=LINE, lw=0.5 if ri else 0.8)); y -= 0.004
    p.x = 0.04; p.y = y - 0.014; p.wch = 78
    p.head('Building one')
    p.bullets(['One new scene file beside the snowfield\'s, a Scene choice on the start screen (remembered, as Shape It\'s is), and the words for each scene. The rules file is not touched, so the tests and the odds stand.',
               'A menu background for each, and its tee view kept at least as good as the render in this book.',
               'About the same work each. The pinball\'s mirror and neon, and the clear shell over the hamster, are the parts to check on a phone.'])
    top = p.y
    p.x = 0.585; p.y = top + 0.0; p.wch = 64
    # right column beside "Building one"
    p.y = y - 0.014
    p.head('Not decided')
    p.steps(['Which to build first (or both together).', 'The names on the start screen. Proposed: The Snowfield, The Pinball Table, The Hamster\'s Tank.', 'The picks on pages 2 and 3.'])
    p.head('Next')
    p.para('Your notes on the two views. Then I build the one you choose and send its tee render beside this book\'s.')
    p.done()
print('book written')
