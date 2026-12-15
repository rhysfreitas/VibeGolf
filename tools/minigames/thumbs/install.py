#!/usr/bin/env python3
"""Puts the toy-3D thumbnails on the menu: assets/thumb-<game id>.jpg (800x450) from toy/out/<name>-final.jpg,
and the home screen's Mini games card (assets/thumb-home-games.jpg, 448x280, four of them in a 2x2 grid).
python3 tools/minigames/thumbs/install.py   (after sh toy/render.sh)"""
import os
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(D, '../../../assets')
IDS = {'zombies': 'zombies', 'shape': 'shape-it', 'island': 'island-hopper', 'horse': 'horse', 'gallery': 'shooting-gallery', 'trouble': 'trouble-shooters',
       'cannon': 'cannon-duel', 'derby': 'carnival-derby', 'ladder': 'wedge-ladder', 'bowling': 'golf-bowling'}
HOME = ['zombies', 'cannon', 'shape', 'bowling']
for k, gid in IDS.items():
    Image.open(f'{D}/toy/out/{k}-final.jpg').convert('RGB').resize((800, 450), Image.LANCZOS).save(f'{A}/thumb-{gid}.jpg', quality=86, optimize=True, progressive=True)
card = Image.new('RGB', (448, 280))
for i, k in enumerate(HOME):
    im = Image.open(f'{D}/toy/out/{k}-final.jpg').convert('RGB')
    w, h = im.size; cw = int(h * 224 / 140); im = im.crop(((w - cw) // 2, 0, (w - cw) // 2 + cw, h)).resize((224, 140), Image.LANCZOS)
    card.paste(im, ((i % 2) * 224, (i // 2) * 140))
card.save(f'{A}/thumb-home-games.jpg', quality=86, optimize=True)
print('installed', len(IDS), 'tiles and the home card')
