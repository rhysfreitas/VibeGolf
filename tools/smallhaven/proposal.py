# Smallhaven round 0: scale, surfaces and falls, a proposal on white pages.
# node tools/smallhaven/proposal-data.mjs > tools/smallhaven/out/proposal-data.json
# python3 tools/smallhaven/proposal.py   -> tools/smallhaven/out/smallhaven-round0-scale-surfaces.pdf
import json, os, textwrap
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.patches import Rectangle, Polygon, FancyArrowPatch

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'out', 'proposal-data.json')))
OUT = os.path.join(HERE, 'out', 'smallhaven-round0-scale-surfaces.pdf')
YD, FT = 0.9144, 0.3048
INK, MUTE, ACC, WARN, BAD, OK = '#222222', '#777777', '#2f6f9f', '#c8962e', '#b03a2e', '#3f7f4f'
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 9, 'axes.edgecolor': '#999999', 'axes.labelcolor': INK,
                     'xtick.color': INK, 'ytick.color': INK, 'figure.facecolor': 'white', 'axes.facecolor': 'white'})
W, H = 11, 8.5


def page(title, sub=None):
    fig = plt.figure(figsize=(W, H))
    fig.text(0.05, 0.94, title, fontsize=17, weight='bold', color=INK)
    if sub: fig.text(0.05, 0.915, textwrap.fill(sub, 150), fontsize=9.5, color=MUTE, va='top')
    fig.text(0.95, 0.03, 'Smallhaven · round 0 · scale, surfaces and falls · 6 Dec 2026', fontsize=7, color=MUTE, ha='right')
    return fig


def table(ax, rows, cols, widths, head=True, fs=9, rowh=None, colors=None):
    ax.axis('off')
    n = len(rows) + (1 if head else 0); rh = rowh or 1 / max(n, 1)
    x = [0]
    for w in widths: x.append(x[-1] + w)
    y = 1
    if head:
        for i, c in enumerate(cols): ax.text(x[i] + 0.005, y - rh / 2, c, va='center', fontsize=fs, weight='bold', color=INK)
        ax.plot([0, 1], [y - rh, y - rh], color='#999999', lw=0.8); y -= rh
    for r, row in enumerate(rows):
        if colors and colors[r]: ax.add_patch(Rectangle((0, y - rh), 1, rh, color=colors[r], lw=0))
        for i, c in enumerate(row): ax.text(x[i] + 0.005, y - rh / 2, c, va='center', fontsize=fs, color=INK)
        ax.plot([0, 1], [y - rh, y - rh], color='#e0e0e0', lw=0.6); y -= rh
    ax.set_xlim(0, 1); ax.set_ylim(0, 1)


pdf = PdfPages(OUT)

# ---- 1. at a glance -------------------------------------------------------------------------------------------
fig = page('Smallhaven, round 0: scale, surfaces and falls',
           'Before any hole is shaped: how ×60 is built, how the ball flies down the stairs, what each floor plays as, and what a fall is. '
           'Every number is from the game\'s own physics.')
ax = fig.add_axes([0.05, 0.12, 0.9, 0.74])
rows = [
    ['Scale', '×60 exactly: 1 m of the house = 60 m (65.6 yd) of course', 'The approved yardages hold; no room needs tuning', 'p. 2'],
    ['Flight with the drop', 'Down 280 ft a club carries 60–75 yd further', 'Marble 245 yd: a tour 6 iron (7 iron 238)', 'p. 3–4'],
    ['Stairs tees', 'Marble 245 · Jack 225 · Button 205 · Bead 185', 'Tour 6i / 8i / 9i / PW; amateur HY / 5i / 7i / 9i', 'p. 4'],
    ['Stair treads', 'Level treads hold most short balls (13% go on down)', 'Q2: treads canted 10% to the landing: all go on', 'p. 5'],
    ['Hard floors', 'Boards, stone, decking', 'Q1: Wrecker\'s Reach links turf (a drive runs 33 yd)', 'p. 6'],
    ['Everything else', 'Rugs fairway, carpet rough, flour sand…', 'Existing surfaces, no physics change', 'p. 6'],
    ['Greens', 'Felt, mats, the towel, the atlas: all putt as today\'s green', 'Q4: a speed for each, stored for real putting', 'p. 6'],
    ['A fall', 'The floor under a counter, table or rail is painted', 'Q3: a stroke, a drop on top where it went over', 'p. 7'],
    ['Walls and furniture', 'Soak 45% (drop at the foot), like Cloudrest\'s cliffs', 'Cushions and timbers 0%: they play it back', 'p. 7'],
    ['Gulfs (3, 4)', 'Short is a fall; long hardly ever is', 'The 4th\'s Bead tee needs a spot nearer in', 'p. 8'],
]
table(ax, rows, ['Topic', 'What the numbers say', 'Proposal', ''], [0.15, 0.40, 0.40, 0.05], fs=9)
fig.text(0.05, 0.075, 'The four questions (Q1–Q4) come in the picker. Nothing in the game changes until you pick.', fontsize=10, color=ACC)
pdf.savefig(fig); plt.close(fig)

# ---- 2. scale -------------------------------------------------------------------------------------------------
fig = page('How ×60 is built', 'The house stays in real metres (the approved plan); the world multiplies by 60. Course data is in course metres like every other course.')
ax = fig.add_axes([0.05, 0.45, 0.42, 0.4])
rows = [['Real thing', 'Real', '×60'],
        ['Ceiling (ground floor)', '2.4 m', '144 m · 472 ft'], ['Doorway lintel', '2.0 m', '120 m · 394 ft'],
        ['Kitchen counter', '0.91 m', '55 m · 180 ft'], ['Pool table (felt)', '0.79 m', '47 m · 155 ft'],
        ['Stair riser · tread', '0.178 · 0.28 m', '35 ft · 18 yd'], ['Top flight (8 risers)', '1.42 m', '85 m · 280 ft'],
        ['Counter depth', '0.62 m', '41 yd'], ['Floorboard', '0.12 m', '7 m wide'], ['Uncut lawn', '0.10 m', '20 ft'],
        ['You (eye height)', '2.8 cm', '1.7 m']]
table(ax, rows[1:], rows[0], [0.45, 0.25, 0.3], fs=9)
ax = fig.add_axes([0.53, 0.45, 0.42, 0.4])
rows = [['', '×56', '×60 (proposed)', '×64'],
        ['Course total', '3,230 yd', '3,460 yd', '3,690 yd'], ['The Counter (3)', '317 yd', '340 yd', '363 yd'],
        ['The Landing (2)', '229 yd', '245 yd', '261 yd'], ['Stairs drop', '261 ft', '280 ft', '299 ft'],
        ['Kitchen gap', '65 yd', '70 yd', '75 yd'], ['Counter width', '38 yd', '41 yd', '44 yd'],
        ['Long Stripe (8)', '569 yd', '610 yd', '651 yd'], ['Room height', '134 m', '144 m', '154 m']]
table(ax, rows[1:], rows[0], [0.34, 0.2, 0.26, 0.2], fs=9, colors=[None] * 8)
fig.text(0.53, 0.87, 'What a tuned scale would change', fontsize=10, weight='bold')
fig.text(0.05, 0.87, 'Real sizes at ×60', fontsize=10, weight='bold')
txt = ('How it is built: tools/smallhaven/house.mjs holds the house and grounds in real metres (x east, y north, street at y = 0), as in the\n'
       'approved plan. The world function reads them and returns course metres: X = 60·x, Z = −60·y, height = 60·h. Holes take their frames\n'
       'from that world like Cloudrest and Wrecker\'s Reach, so a moved table moves every hole that sees it.\n\n'
       'Why exactly 60: the concept chat measured every hole at ×60 and you approved those yardages. Each hole already fits its room\n'
       '(the tightest, the 3rd\'s 41 yd counter, is the one tight hole on purpose). A scale of 56 or 64 moves every hole by ±7% and buys nothing\n'
       'no single room needs; where a room does need room (a forward tee, the plank) I\'ll change the furniture, not the scale.')
fig.text(0.05, 0.12, txt, fontsize=9.5, color=INK, va='bottom')
pdf.savefig(fig); plt.close(fig)

# ---- 3. clubs with drops --------------------------------------------------------------------------------------
fig = page('Club against carry, with the house\'s drops', 'Carry measured to a level floor below the tee, in the game\'s flight model (still air, sea level). '
           'Tour = the game\'s clubs (TrackMan tour averages); amateur = 85% of the ball speed, 2° higher, 90% of the spin.')
for k, (who, x0) in enumerate([('tour', 0.06), ('amateur', 0.54)]):
    ax = fig.add_axes([x0, 0.17, 0.41, 0.66])
    rows = D['carries'][who]; ids = [r['club'] for r in rows]; xs = range(len(ids))
    for key, lab, col in [('d0', 'level', '#bbbbbb'), ('d150', '150 ft down (the 4th\'s gulf)', '#8fb3cf'), ('d180', '180 ft down (the kitchen)', '#5b8db5'), ('d280', '280 ft down (the stairs)', ACC)]:
        ax.plot(xs, [r[key] for r in rows], 'o-', color=col, label=lab, lw=1.6, ms=4)
    for i, r in enumerate(rows):
        ax.text(i, r['d280'] + 6, f"{r['d280']:.0f}", ha='center', fontsize=7, color=ACC)
        ax.text(i, r['d0'] - 14, f"{r['d0']:.0f}", ha='center', fontsize=7, color=MUTE)
    ax.set_xticks(list(xs)); ax.set_xticklabels(ids); ax.set_ylabel('carry, yards (horizontal)')
    ax.set_title(f'{who.capitalize()} ({rows[0]["speed"]} mph driver)', fontsize=10, loc='left')
    ax.grid(axis='y', color='#eeeeee'); ax.set_ylim(40, 350)
    if k == 0: ax.legend(fontsize=8, frameon=False, loc='upper right')
fig.text(0.06, 0.06, 'Down the stairs every club gains 60–75 yd (the concept chat\'s rough model said a 7 iron goes about 240: the game says 238).\n'
         'Across a level gulf nothing changes until the ball comes up short: then it falls 150–180 ft and lands 35–45 yd beyond where it would\nhave stopped, on the floor.', fontsize=9.5)
pdf.savefig(fig); plt.close(fig)

# ---- 4. the stairs --------------------------------------------------------------------------------------------
fig = page('The Landing (2): tee sets from the numbers', 'Side view along the line, to scale (heights ×1). Each tee\'s player hits the club that carries to the green\'s middle 280 ft below.')
ax = fig.add_axes([0.06, 0.4, 0.9, 0.46])
G = D['stairs']['geom']; pr = G['profile']
ax.fill_between([p[0] for p in pr], [p[1] for p in pr], -100, color='#efe6d8', step='post', lw=0)
ax.plot([p[0] for p in pr], [p[1] for p in pr], color='#8a6a45', lw=1.2, drawstyle='steps-post')
ax.add_patch(Rectangle((G['wall'], -100), 8, 160, color='#d9d2c6', lw=0))
ax.add_patch(Rectangle((G['green'] - 20, -85.3), 40, 1.5, color=OK, lw=0))
ax.text(G['green'], -95, 'green (the landing\'s rug)', ha='center', fontsize=8, color=OK)
ax.text(G['wall'] + 4, 30, 'wall behind\nthe landing\n(backstop;\nthe picture\nis the marker)', fontsize=7.5, color=MUTE, ha='center')
ax.text(G['head'], 6, 'stair head', fontsize=8, color=MUTE, ha='center')
ax.text(-35, 6, 'the gallery (upper floor)', fontsize=8, color=MUTE)
cols = {'Thimble (tips, off)': '#999999', 'Marble': '#6b4f3a', 'Jack': ACC, 'Button': WARN, 'Bead': OK}
for t in D['stairs']['tees']:
    c = cols[t['name']]
    ax.plot([t['s0']], [0.8], 'v', color=c, ms=7)
    if t['tourPath']: ax.plot([p[0] for p in t['tourPath']], [p[1] for p in t['tourPath']], color=c, lw=1.1)
ax.set_xlim(-40, 265); ax.set_ylim(-100, 45); ax.set_aspect('equal')
ax.set_xlabel('metres along the line from the approved back tee'); ax.set_ylabel('metres')
ax.grid(color='#f0f0f0')
ax2 = fig.add_axes([0.06, 0.07, 0.6, 0.25])
rows = []
for t in D['stairs']['tees']:
    rows.append([t['name'], f"{t['yards']:.0f} yd", f"{(G['head'] - t['s0']) / YD:.0f} yd" if t['s0'] < G['head'] else 'at the head',
                 f"{t['tour']['id']} ({t['flatTour']:.0f} on the level)", t['amateur']['id']])
table(ax2, rows, ['Tee', 'Card', 'Back from the head', 'Tour player', 'Amateur'], [0.2, 0.11, 0.21, 0.31, 0.17], fs=9)
fig.text(0.69, 0.3, 'Marble stays where you approved it: 245 yd,\na tour 6 iron (or a hard 7) where on the level\nit would be a 9 iron. "Not just a SW."\n\n'
         'Bead at the stair head: the green is 27° down\n(the camera shows 31°), but the nosing hides it\nunless the ball sits within about 0.3 m of the lip.\nFirst thing to check in a tee render. The others\nare blind at the picture, as carded.\n\n'
         'The gallery runs 66 m behind Marble:\nThimble (tips) 24 yd back, 265 yd, a 5 iron.\nThe double-height hall leaves about 150 m\nover the gallery; a 6 iron peaks at 30 m.', fontsize=9, va='top')
pdf.savefig(fig); plt.close(fig)

# ---- 5. the steps ---------------------------------------------------------------------------------------------
fig = page('A short ball on the steps', 'Each tread is 18 yd deep. A wedge coming down at 57° with spin stops on a level tread. 240 short shots '
           '(SW to 7 iron, 40–100% swings, both players, four tee spots) that landed on a step:')
ax = fig.add_axes([0.16, 0.5, 0.3, 0.33])
rows = D['steps']['rows']; labs = []; vals = []; colr = []
for r in rows:
    labs.append(f"{ {'fairway': 'Fairway', 'links': 'Links turf', 'floor': 'Hard floor (new)'}[r['surf']]}, {r['cant'] * 100:.0f}%")
    vals.append(100 * r['ok'] / r['n'])
    colr.append(OK if r['surf'] == 'links' and r['cant'] == 0.1 else '#9fb7c9')
ax.barh(range(len(labs)), vals, color=colr)
for i, v in enumerate(vals): ax.text(v + 1, i, f'{v:.0f}%', va='center', fontsize=8)
ax.set_yticks(range(len(labs))); ax.set_yticklabels(labs, fontsize=8); ax.invert_yaxis()
ax.set_xlim(0, 112); ax.set_xlabel('went on down to the landing'); ax.set_title('Tread surface, nose-down cant', fontsize=10, loc='left')
ax = fig.add_axes([0.5, 0.5, 0.46, 0.33])
pc = D['steps']['profileCant']
ax.fill_between([p[0] for p in pc], [p[1] for p in pc], -100, color='#efe6d8', lw=0)
ax.plot([p[0] for p in pc], [p[1] for p in pc], color='#8a6a45', lw=1)
for k, col, lab in [('demoLevel', BAD, 'level fairway treads: stops on step 5'), ('demoCant', OK, 'links, canted 10%: hops on down to the landing')]:
    p = D['steps'][k]['path']; ax.plot([q[0] for q in p], [q[1] for q in p], color=col, lw=1.2, label=lab)
    ax.plot([D['steps'][k]['restS']], [D['steps'][k]['restY']], 'o', color=col, ms=5)
ax.set_xlim(40, 262); ax.set_ylim(-95, 30); ax.set_aspect('equal'); ax.legend(fontsize=8, frameon=False, loc='upper right')
ax.set_title('A tour sand wedge at 65% from the stair head', fontsize=10, loc='left'); ax.grid(color='#f0f0f0')
fig.text(0.06, 0.12, 'Proposal: the treads are the house\'s hard floor (links turf, Q1) with a 10% fall toward the landing on each tread (1.7 m over 18 yd; 3 mm on\n'
         'the real stair, invisible). Every short ball then bounces on down, as the card says: "a step, and a bounce toward the green". A ball rolling\n'
         'off the last tread runs onto the landing and the wall stops it. No new physics; the alternative is a slicker new surface (5% is enough there).',
         fontsize=9.5)
pdf.savefig(fig); plt.close(fig)

# ---- 6. surfaces ----------------------------------------------------------------------------------------------
fig = page('What each thing plays as', 'Run-out past the landing, yards, on level ground. Links turf is Wrecker\'s Reach\'s fairway; "hard floor" is a new surface measured here only.')
ax = fig.add_axes([0.06, 0.45, 0.5, 0.4])
S = D['surfaces']; shots = list(S['fairway'].keys())
sel = [('floor', 'Hard floor (new)', '#c9a98a'), ('links', 'Links turf (Q1 proposal)', OK), ('fairway', 'Fairway (today)', '#9fb7c9'), ('firstcut', 'First cut', '#cccccc'), ('rough', 'Rough', '#aaaaaa')]
bw = 0.16
for j, (k, lab, col) in enumerate(sel):
    vals = [S[k][s] for s in shots]
    ax.bar([i + (j - 2) * bw for i in range(len(shots))], vals, bw, color=col, label=lab)
    for i, v in enumerate(vals): ax.text(i + (j - 2) * bw, v + 1, f'{v:.0f}', ha='center', fontsize=6.5)
ax.set_xticks(range(len(shots))); ax.set_xticklabels(shots, fontsize=8); ax.set_ylabel('run-out, yd')
ax.legend(fontsize=8, frameon=False); ax.grid(axis='y', color='#eeeeee')
ax = fig.add_axes([0.59, 0.3, 0.38, 0.55])
rows = [['Boards, stone, decking, treads', 'links (Q1)', 'Boards · Stone · Deck'],
        ['Rugs, the mown stripe', 'fairway', 'Rug · Lawn'], ['Carpet, door mats, matting', 'rough', 'Carpet · Matting'],
        ['Duvet, cushions to stand on', 'firstcut', 'Duvet'], ['Uncut lawn (20 ft)', 'tussock', 'Long grass'],
        ['Flour, sandbox sand', 'sand', 'Flour · Sand'], ['Felt, mat, towel, atlas, lawn', 'green', '(Q4)'],
        ['Pool water', 'water', 'Water'], ['Floor under a counter, table', 'fall (new, Q3)', 'Off the counter'],
        ['Walls, furniture', 'soak 45%', ''], ['Cushions, sandbox timbers', 'play back', '']]
table(ax, rows, ['Thing', 'Plays as', 'Lie reads'], [0.5, 0.24, 0.26], fs=8)
fig.text(0.06, 0.12, 'Q1 hard floors. Today\'s fairway runs a drive 17 yd: the floors would play like grass. Links turf runs it 33 (an amateur\'s 41), firm but\n'
         'fair on the 41 yd counter, and needs no new physics. A real hard floor (lively bounce, 74–92 yd of run) is what a floor would do, but the\n'
         'counter becomes a bowling lane and a lay-up to a number stops being one.\n\n'
         'Q4 greens. On the courses a green\'s speed only changes putting, and course putting doesn\'t read speed yet (chip run-out moves under\n'
         'a yard between stimp 8 and 12). Proposal: store one per green now (felt 11, atlas 10, mat 9.5, lawn 9, towel 8) so they differ when\n'
         'real putting comes to the courses; until then they putt alike.', fontsize=9)
pdf.savefig(fig); plt.close(fig)

# ---- 7. falls -------------------------------------------------------------------------------------------------
fig = page('A fall, and walls', 'The engine can\'t tell a fall from a playable lower level by height alone (the stairs\' green is 280 ft down). So the floor under a fall is painted.')
ax = fig.add_axes([0.04, 0.38, 0.44, 0.47])
ax.add_patch(Rectangle((0, 0), 41, 3, color='#c9c2b8')); ax.text(20, 1.5, 'stone counter top (links)', ha='center', fontsize=8)
ax.add_patch(Rectangle((-6, -55), 6, 70, color='#e3ddd2')); ax.text(-3, -30, 'backsplash: soaks,\nback onto the counter', ha='center', fontsize=7, rotation=90)
ax.add_patch(Rectangle((0, -55), 37, 55, color='#eeeae3')); ax.text(18, -25, 'cabinets', ha='center', fontsize=8, color=MUTE)
ax.add_patch(Rectangle((37, -9), 22, 1.5, color=WARN)); ax.plot([59, 59], [-9, -1], color='#8a6a45', lw=2)
ax.text(48, -14, 'open drawer, 30 ft down:\nplayable (a lie)', ha='center', fontsize=7.5, color='#8a6a45')
ax.add_patch(Rectangle((37, -57), 60, 2, color=BAD)); ax.text(78, -52, 'kitchen floor: painted "fall"', ha='center', fontsize=8, color=BAD)
ax.annotate('', xy=(52, -8), xytext=(30, 3), arrowprops=dict(arrowstyle='->', color=OK, connectionstyle='arc3,rad=-0.3'))
ax.annotate('', xy=(80, -55), xytext=(34, 3), arrowprops=dict(arrowstyle='->', color=BAD, connectionstyle='arc3,rad=-0.25'))
ax.plot([36], [4.5], 'x', color=ACC, ms=9, mew=2); ax.text(30, 8, 'drop: on top, 3 m in from\nwhere it went over (+1)', fontsize=7.5, color=ACC)
ax.set_xlim(-8, 100); ax.set_ylim(-60, 20); ax.set_aspect('equal'); ax.axis('off')
ax.set_title('The Counter (3), across the counter (course metres)', fontsize=10, loc='left', pad=14)
ax = fig.add_axes([0.52, 0.38, 0.44, 0.47])
ax.add_patch(Rectangle((-20, -1.5), 22, 1.5, color='#c9c2b8')); ax.text(-9, 3, 'shelf (tee)', ha='center', fontsize=8)
ax.add_patch(Rectangle((140, -47.4), 164, 47.4, color='#eeeae3')); ax.add_patch(Rectangle((140, -1), 164, 1, color=OK))
ax.add_patch(Rectangle((140, -1), 4, 3.2, color='#2f5f3f')); ax.add_patch(Rectangle((300, -1), 4, 3.2, color='#2f5f3f'))
ax.text(222, -20, 'the pool table', ha='center', fontsize=8, color=MUTE)
ax.add_patch(Rectangle((-20, -49.4), 340, 2, color=BAD)); ax.text(70, -45, 'games-room floor: "fall"', ha='center', fontsize=8, color=BAD)
p = D['gulfs']['fourth']['shots'][2][1]['path']; ax.plot([q[0] for q in p], [q[1] for q in p], color=BAD, lw=1)
ax.add_patch(Rectangle((146, -0.9), 28, 0.8, color=ACC, alpha=0.6)); ax.text(160, 5, 'drop zone on\nthe near apron', ha='center', fontsize=7.5, color=ACC)
ax.set_xlim(-25, 325); ax.set_ylim(-55, 40); ax.set_aspect('equal'); ax.axis('off')
ax.set_title('Eight Ball (4): short hits the table\'s side and drops', fontsize=10, loc='left')
fig.text(0.05, 0.08,
         'Q3, the proposal: the ground under a counter, a table, the atlas\'s plinth and the stair rail is painted as a new penalty surface, "fall". The ball is\n'
         'seen to land there; then it\'s a stroke and a drop on top, 3 m in from where its path last crossed playable ground, no nearer the hole (the game\'s\n'
         'water rule, so the code is already there; the toast says "Off the counter", "Off the table", "Through the rail"). Where that spot is the tee\n'
         '(a par 3 across a gulf), the hole carries a drop zone instead: the 4th\'s on the near apron. Lower levels meant to be played (the drawers, the stairs\'\n'
         'landing, the floor of the kid\'s room) are simply not painted. Walls and furniture soak 45% like Cloudrest\'s cliffs (the ball drops at the foot,\n'
         'else it\'s knocked back); the pool table\'s cushions and the sandbox\'s timbers are 0%: they play the ball back on purpose.', fontsize=9)
pdf.savefig(fig); plt.close(fig)

# ---- 8. gulfs -------------------------------------------------------------------------------------------------
fig = page('The two gulfs', 'Side views along the line, to scale. Short is a fall on both; long is hard to find.')
for k, (key, x0, title) in enumerate([('fourth', 0.05, 'Eight Ball (4): Marble, 190 yd, level across 153 yd of air'), ('third', 0.05, 'The Counter (3): the approach across the 70 yd gap')]):
    g = D['gulfs'][key]; ax = fig.add_axes([x0, 0.53 - k * 0.38, 0.9, 0.3])
    if key == 'fourth':
        ax.add_patch(Rectangle((-20, -2), 22, 2, color='#c9c2b8')); ax.add_patch(Rectangle((140, -47.4), 164, 47.4, color='#eeeae3')); ax.add_patch(Rectangle((140, -1), 164, 1, color=OK))
        ax.plot([174], [0], 'v', color=OK); ax.text(174, 4, 'pin', ha='center', fontsize=7.5)
        ax.set_xlim(-25, 320)
    else:
        ax.add_patch(Rectangle((-10, -54.9), 102, 54.9, color='#eeeae3')); ax.add_patch(Rectangle((156, -54.9), 108, 54.9, color='#eeeae3')); ax.add_patch(Rectangle((156, -1), 50, 1, color=OK))
        ax.plot([175], [0], 'v', color=OK); ax.text(175, 4, 'pin', ha='center', fontsize=7.5); ax.text(40, -25, 'counter', ha='center', color=MUTE, fontsize=8); ax.text(210, -25, 'island', ha='center', color=MUTE, fontsize=8)
        ax.set_xlim(-10, 290)
    ax.add_patch(Rectangle((-30, -g['depth'] - 2), 400, 2, color=BAD))
    for (lab, s), col in zip(g['shots'], [OK, ACC, BAD] if key == 'fourth' else [OK, BAD, ACC]):
        p = s['path']; ax.plot([q[0] for q in p], [q[1] for q in p], color=col, lw=1.2, label=f"{lab}: rests {s['rest'][0] / YD:.0f} yd out" + (', on the floor (+1)' if s['rest'][1] < -10 else ''))
    ax.set_ylim(-60, 40); ax.set_aspect('equal'); ax.grid(color='#f0f0f0'); ax.legend(fontsize=8, frameon=False, loc='upper left')
    ax.set_title(title, fontsize=10, loc='left')
fig.text(0.05, 0.07, 'A Must to fix in the plan book: on a par 3 the forward tees may carry no more than 60% of 150 yd (90 yd). The 4th\'s gap is 153 yd, so Bead needs\n'
         'a tee nearer the table: a bar stool or a chair at felt height beside it. The kitchen\'s 70 yd gap is under 90, and the plank is the way round.',
         fontsize=9.5, color=BAD)
pdf.savefig(fig); plt.close(fig)
pdf.close()
print(OUT)
