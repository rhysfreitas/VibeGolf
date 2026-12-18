#!/usr/bin/env python3
"""Puts the toy-3D thumbnails on the menu: assets/thumb-<game id>.jpg (800x450) from toy/out/<name>-final.jpg,
and the home screen's Mini games card (assets/thumb-home-games.jpg, 448x288, from toy/out/home-final.jpg).
python3 tools/minigames/thumbs/install.py   (after sh toy/render.sh)"""
import os
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(D, '../../../assets')
IDS = {'zombies': 'zombies', 'shape': 'shape-it', 'island': 'island-hopper', 'horse': 'horse', 'gallery': 'shooting-gallery', 'trouble': 'trouble-shooters',
       'cannon': 'cannon-duel', 'derby': 'carnival-derby', 'spot': 'spot-claim', 'roll': 'on-a-roll', 'tumble': 'tumble-tower', 'ladder': 'wedge-ladder', 'bowling': 'golf-bowling'}
for k, gid in IDS.items():
    Image.open(f'{D}/toy/out/{k}-final.jpg').convert('RGB').resize((800, 450), Image.LANCZOS).save(f'{A}/thumb-{gid}.jpg', quality=86, optimize=True, progressive=True)
# the home card is its own picture: a piece from five games round one ball, in calmer colours (sh toy/render.sh home)
Image.open(f'{D}/toy/out/home-final.jpg').convert('RGB').resize((448, 288), Image.LANCZOS).save(f'{A}/thumb-home-games.jpg', quality=88, optimize=True)
print('installed', len(IDS), 'tiles and the home card')
