# Saves menu-background renders into assets/bg/ at 1600x900 (src/menu-bg.js). Run through tools/review/menubg.mjs,
# which works out what is out of date, renders it and stamps it:
#   python3 tools/review/menubg.py <picture>=<render in tools/review/out> ... [--sheet]
# e.g. course-aerie=thumb_aerie_6_tee_10_15.png. --sheet writes tools/review/out/menu-bg-sheet.jpg of what was saved.
import os, sys
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
OUT = os.path.join(REPO, 'tools/review/out')
DST = os.path.join(REPO, 'assets/bg')
W, H, Q = 1600, 900, 80

os.makedirs(DST, exist_ok=True)
done = []
for a in sys.argv[1:]:
  if '=' not in a: continue
  name, src = a.split('=', 1)
  im = Image.open(os.path.join(OUT, src)).convert('RGB')
  if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
  f = os.path.join(DST, name + '.jpg'); im.save(f, quality=Q, optimize=True, progressive=True)
  done.append((name, f)); print(name, '->', os.path.relpath(f, REPO), os.path.getsize(f) // 1024, 'KB', flush=True)

if '--sheet' in sys.argv and done:
  cols, tw, th = 4, 400, 225
  sheet = Image.new('RGB', (cols * tw, -(-len(done) // cols) * th), 'white')
  for i, (_, f) in enumerate(done): sheet.paste(Image.open(f).resize((tw, th)), ((i % cols) * tw, (i // cols) * th))
  sheet.save(os.path.join(OUT, 'menu-bg-sheet.jpg'), quality=82)
