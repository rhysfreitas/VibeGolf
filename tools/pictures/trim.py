#!/usr/bin/env python3
"""Trim the rendered club and ball images to their content and save them for the picture bar.
   python3 tools/pictures/trim.py <tmp dir from render.mjs> <assets/pictures>
Prints each image's file, its size on an 844 x 390 screen and its anchor, as JSON."""
import json, os, sys
from PIL import Image

tmp, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
meta = json.load(open(os.path.join(tmp, 'meta.json')))
# on-screen px per rendered px (renders are 5 px a millimetre), the same for every club so they share a scale: the
# side view at 0.46 px/mm (the 7 iron about 24 x 51 px), the top view at 0.62 px/mm (the 7 iron about 66 x 26); the ball 42 px across
SCALE = {'Side': 0.0918, 'Top': 0.124}
out = {}
for k, m in meta.items():
    im = Image.open(os.path.join(tmp, k + '.png')).convert('RGBA')
    box = im.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox()
    pad = 4
    box = (max(0, box[0] - pad), max(0, box[1] - pad), min(im.width, box[2] + pad), min(im.height, box[3] + pad))
    if k.endswith('Top'):
        # the head, the hosel and a stub of shaft: a window round the leading edge's middle, then trimmed top and bottom
        l, r = (430, 330) if k == 'driverTop' else (310, 225)
        x0, x1 = max(0, round(m['ax'] - l)), min(im.width, round(m['ax'] + r))
        sub = im.crop((x0, 0, x1, im.height)).getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox()
        box = (x0, max(0, sub[1] - pad), x1, min(im.height, sub[3] + pad))
    im = im.crop(box)
    if k == 'ball':
        s = 42 / im.width
        store = im.resize((168, round(168 * im.height / im.width)), Image.LANCZOS)
        ax = ay = None
        cx, cy = im.width / 2 * s, im.height / 2 * s
        ax, ay = round(cx, 2), round(cy, 2)
    else:
        s = next(v for t, v in SCALE.items() if k.endswith(t))
        if k.startswith('driver'):
            s *= 0.72  # a deliberate cheat: the driver's head drawn smaller so it fits the same figure
        store = im.resize((max(1, round(im.width * s * 3)), max(1, round(im.height * s * 3))), Image.LANCZOS)
        ax, ay = round((m['ax'] - box[0]) * s, 2), round((m['ay'] - box[1]) * s, 2)
    name = {'ironSide': 'iron-side', 'ironTop': 'iron-top', 'wedgeSide': 'wedge-side', 'wedgeTop': 'wedge-top',
            'driverSide': 'driver-side', 'driverTop': 'driver-top', 'ball': 'ball'}[k] + '.png'
    store.save(os.path.join(dst, name), optimize=True)
    out[k] = {'file': name, 'w': round(im.width * s, 1), 'h': round(im.height * s, 1), 'ax': ax, 'ay': ay}
print(json.dumps(out))
