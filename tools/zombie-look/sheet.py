# Contact sheet for the zombie look test: a multi-page PDF on white pages (to save ink), the night
# renders lifted so they print. Renders from dbg.mjs with CLEAN=1 (see README).
#   python3 tools/zombie-look/sheet.py <renders dir> <out.pdf> <stats.json from check.mjs>
import sys, json
from PIL import Image, ImageDraw, ImageFont

src, out, statsf = sys.argv[1], sys.argv[2], sys.argv[3]
W, H, M = 1754, 1240, 80  # A4 landscape at 150 dpi
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans'
font = lambda s, b=False: ImageFont.truetype(F + ('-Bold' if b else '') + '.ttf', s)
stats = {r['view']: r for r in json.load(open(statsf)) if r.get('size') == '844x390' and 'view' in r}
INK, GREY = (24, 24, 28), (110, 110, 118)

def lift(im):
    # lift the shadows so a night scene prints: a gentle gamma plus a small floor
    lut = [min(255, int(18 + 237 * (i / 255) ** 0.62)) for i in range(256)]
    return im.convert('RGB').point(lut * 3)

def img(name, w):
    im = lift(Image.open(f'{src}/{name}.png'))
    return im.resize((w, int(im.height * w / im.width)), Image.LANCZOS)

def page(title, sub=None):
    p = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(p)
    d.text((M, 56), title, font=font(46, True), fill=INK)
    if sub: d.text((M, 118), sub, font=font(22), fill=GREY)
    return p, d

def text(d, xy, s, size=22, width=1590, fill=INK, bold=False):
    f = font(size, bold); x, y = xy; line = ''
    for word in s.split():
        t = (line + ' ' + word).strip()
        if d.textlength(t, font=f) > width: d.text((x, y), line, font=f, fill=fill); y += int(size * 1.4); line = word
        else: line = t
    if line: d.text((x, y), line, font=f, fill=fill); y += int(size * 1.4)
    return y

def frame(p, d, im, x, y, cap=None):
    p.paste(im, (x, y)); d.rectangle([x - 1, y - 1, x + im.width, y + im.height], outline=(200, 200, 205))
    if cap: d.text((x, y + im.height + 10), cap, font=font(20), fill=GREY)

pages = []
# 1. cover
p, d = page('Zombie look test: contact sheet', 'VibeGolf · 9 December 2026 · rhysfreitas.github.io/VibeGolf/zombie-look.html')
frame(p, d, img('lineup', 900), M, 170, 'The six models, lit by a torch (the Line-up button)')
y = 170
x2 = M + 960
d.text((x2, y), 'Measured headlessly (844 × 390)', font=font(24, True), fill=INK); y += 44
rows = [('View', 'Zombies', 'Draws', 'Triangles', 'Anim ms')]
for k, n in [('window', 'Window'), ('far', '150 yd'), ('horde', 'Horde'), ('attack', 'Attack')]:
    s = stats.get(k, {})
    rows.append((n, str(s.get('zombies', '')), str(s.get('calls', '')), f"{s.get('tris', 0) / 1000:.0f}k", f"{s.get('cpuMs', 0):.1f}"))
cols = [0, 160, 290, 400, 540]
for i, r in enumerate(rows):
    for c, v in zip(cols, r): d.text((x2 + c, y), v, font=font(21, i == 0), fill=INK)
    y += 34
y += 16
y = text(d, (x2, y), 'Download: 3.9 MB of zombies (six models 0.56–0.73 MB each, the clips 0.58 MB), loaded once; the page adds 0.16 MB. Not in the service worker\'s precache.', 20, 700)
y += 10
y = text(d, (x2, y), 'Frame rate: the horde drew a frame in about 14 ms in software rendering on two CPU cores, animation 2.5 ms of it. A phone\'s GPU does the drawing far faster; Rhys\'s phone is the real test (the fps readout is in the corner).', 20, 700)
y += 10
y = text(d, (x2, y), 'Models: Microsoft Rocketbox Avatar Library (MIT licence, redistribution allowed with the notice): six realistic avatars, repainted as zombies, with motion-captured walks (bruised, drunk, injured), an injured run, a drunk idle and door clips. Credits: assets/zombies/CREDITS.md.', 20, 700)
pages.append(p)

# 2. the window
p, d = page('At the window', 'Inside the dark room, looking out through the boards. Four zombies at 1 to 10 yd: one reaching through, one pulling at a board, two walking up.')
frame(p, d, img('window', 790), M, 180, 'As it opens on a phone')
frame(p, d, img('window-zoom', 790), M + 830, 180, 'Zoom: the faces and hands')
y = 180 + int(390 * 790 / 844) + 60
y = text(d, (M, y), 'What to judge: faces (milky eyes, sunken sockets, blood from the mouth), hands through the boards, torn and filthy clothes, the warm bulb flickering on them from the room behind you.', 22)
for i in range(4): d.line([(M, y + 30 + i * 46), (W - M, y + 30 + i * 46)], fill=(215, 215, 220))
pages.append(p)

# 3. 150 yd
p, d = page('At 150 yd', 'A pack of six walking in from 150 yd, seen from an upper window. Markers every 50 yd. The moon behind them puts light on their edges.')
frame(p, d, img('far', 790), M, 180, 'The game\'s view: a zombie at 150 yd is about 5 px tall on a phone')
frame(p, d, img('far-zoom', 790), M + 830, 180, 'Zoom (×4): about 23 px tall; the arms and the shamble read')
y = 180 + int(390 * 790 / 844) + 60
y = text(d, (M, y), 'Finding: at the normal field of view the pack is specks at 150 yd. Silhouette and gait only read zoomed. A long shot will need help to see its target: a narrower view, a scope, or the map.', 22)
for i in range(4): d.line([(M, y + 30 + i * 46), (W - M, y + 30 + i * 46)], fill=(215, 215, 220))
pages.append(p)

# 4. the horde
s = stats.get('horde', {})
p, d = page('The horde', f"40 zombies from 40 to 220 yd, all walking, height, tint, clip and pace varied. {s.get('calls', '')} draws, {s.get('tris', 0) / 1000:.0f}k triangles.")
frame(p, d, img('horde', 790), M, 180, 'As it opens')
frame(p, d, img('horde-zoom', 790), M + 830, 180, 'Zoom')
y = 180 + int(390 * 790 / 844) + 60
y = text(d, (M, y), 'Past 26 m each zombie swaps to a far model on the same skeleton: about 1,000 triangles, colours baked into the vertices, one draw, no shadow. Near ones are the full 6,800–8,300 triangle models with three textures.', 22)
for i in range(3): d.line([(M, y + 30 + i * 46), (W - M, y + 30 + i * 46)], fill=(215, 215, 220))
pages.append(p)

# 5. the attack
p, d = page('The attack', 'The run ends: the boards splinter, they come through at you, the view shakes and red closes in with each hit, you go down, then dark.')
for i, (n, c) in enumerate([('attack1', '1  The boards give'), ('attack2', '2  In your face'), ('attack3', '3  Red closes in; you go down'), ('attack4', '4  Dark')]):
    frame(p, d, img(n, 790), M + (i % 2) * 830, 170 + (i // 2) * 470, c)
pages.append(p)

# 6. the six faces
p, d = page('The six faces', 'Close on each model under a torch: Sweater, Flannel, Suit (top); Woman, Soldier, Nurse (bottom).')
for i in range(6):
    im = img(f'face{i}', 520)
    frame(p, d, im, M + (i % 3) * 545, 170 + (i // 3) * 300)
y = 170 + 2 * 300 + 20
y = text(d, (M, y), 'Each texture is repainted in 3D: blood runs from the mouth down the front, eyes cloud over, wounds and torn cloth land on the body, mud climbs from the feet. The skin keeps the original\'s detail under a grey-green pallor with veins and bruising.', 22)
pages.append(p)

pages[0].save(out, save_all=True, append_images=pages[1:], resolution=150)
print('wrote', out, len(pages), 'pages')
