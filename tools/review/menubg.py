# Menu backgrounds (src/menu-bg.js), saved from renders of the game into assets/bg/ at 1600x900:
#   python3 tools/review/menubg.py [--sheet]
# Render first (software GL, a minute or so each; one browser at a time):
#   node tools/review/range.mjs airF airE airG pgTee pgDrills pgPutt pgShort2 pgLab myA --w=1600 --h=900 --tag=bg
#                                                                              the Practice Ground's shots and My game
#   node tools/review/thumbs.mjs <course> <hole>:<view> --w=1600 --h=900      each course, at its tile's pick (thumbs.mjs PICKS)
#   node tools/review/games.mjs --only=wide --w=1600 --h=900 --tag=bg --noaim  every mini game, wide, without the aim line
# Re-run a course's or a game's after its art pass, then this. --sheet writes tools/review/out/menu-bg-sheet.jpg.
import os, sys, re
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
OUT = os.path.join(REPO, 'tools/review/out')
DST = os.path.join(REPO, 'assets/bg')
W, H, Q = 1600, 900, 80

def pick_view(course):
  """the course's tile pick from thumbs.mjs, as thumbs.mjs names its candidate file"""
  src = open(os.path.join(REPO, 'tools/review/thumbs.mjs')).read()
  m = re.search(course + r": \[(\d+), '([^']+)'\]", src)
  n, v = m.group(1), m.group(2)
  return f"thumb_{course}_{n}_{re.sub(r'[+/]', '_', v)}.png"

def courses():
  src = open(os.path.join(REPO, 'src/menu-bg.js')).read()
  return re.findall(r"'(\w+)'", re.search(r'export const COURSES = \[([^\]]+)\]', src).group(1))

def games():
  src = open(os.path.join(REPO, 'src/menu-bg.js')).read()
  return re.findall(r"'([\w-]+)'", re.search(r'export const GAMES = \[([^\]]+)\]', src).group(1))

PRACTICE = {'practice': 'airF', 'practice-air-west': 'airE', 'practice-air-east': 'airG', 'practice-range': 'pgTee',
  'practice-drills': 'pgDrills', 'practice-putting-course': 'pgPutt', 'practice-short-game': 'pgShort2', 'practice-swing-lab': 'pgLab'}
JOBS = [(k, f'range_{v}_bg.png') for k, v in PRACTICE.items()] + [('my-game', 'range_myA_bg.png')]
JOBS += [(f'course-{c}', pick_view(c)) for c in courses()]
JOBS += [(f'game-{g}', f'game_{g}_wide_bg.png') for g in games()]

os.makedirs(DST, exist_ok=True)
done = []
for name, src in JOBS:
  p = os.path.join(OUT, src)
  if not os.path.exists(p): print('missing', src, '(render it first)'); continue
  im = Image.open(p).convert('RGB')
  if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
  f = os.path.join(DST, name + '.jpg'); im.save(f, quality=Q, optimize=True, progressive=True)
  done.append((name, f)); print(name, '->', os.path.relpath(f, REPO), os.path.getsize(f) // 1024, 'KB')

if '--sheet' in sys.argv and done:
  cols, tw, th = 4, 400, 225
  sheet = Image.new('RGB', (cols * tw, -(-len(done) // cols) * th), 'white')
  for i, (_, f) in enumerate(done): sheet.paste(Image.open(f).resize((tw, th)), ((i % cols) * tw, (i // cols) * th))
  sheet.save(os.path.join(OUT, 'menu-bg-sheet.jpg'), quality=82)
