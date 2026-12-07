# python3 tools/smallhaven/sheet.py [names...] -> out/views/sheet.png (two across, labelled)
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'views')
notes = json.load(open(os.path.join(D, 'notes.json')))
args = sys.argv[1:]
out = 'sheet.png'
if args and args[0].startswith('--out='): out = args.pop(0)[6:]
names = args or list(notes)
W, H = 844, 390
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
rows = (len(names) + 1) // 2
s = Image.new('RGB', (W * 2, (H + 24) * rows), 'white'); d = ImageDraw.Draw(s)
for i, n in enumerate(names):
    im = Image.open(os.path.join(D, n + '.png')).resize((W, H))
    x, y = (i % 2) * W, (i // 2) * (H + 24)
    s.paste(im, (x, y + 24)); d.text((x + 6, y + 4), f'{n}: {notes.get(n, "")}', fill='black', font=f)
s.save(os.path.join(D, out), quality=88)
print(os.path.join(D, out))
