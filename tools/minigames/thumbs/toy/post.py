#!/usr/bin/env python3
"""Finishes a toy render: a soft blur away from the subject (from the depth pass), a little bloom and colour,
and the game's name as a chunky logo. python3 post.py cannon zombies shape -> out/<name>-final.jpg"""
import subprocess, sys, os
import numpy as np, cv2
D = os.path.dirname(os.path.abspath(__file__))
# name: (focus near, focus far) as depth/60 kept sharp; logo lines [(text, size, face top, face bottom, edge)], centre x, top y, tilt
G = {
    'home': dict(focus=(.10, .40), logo=None, sat=1.06),  # the home screen's Mini games card: no logo, calmer colour
    'cannon': dict(focus=(.10, .28), logo=[('CANNON', 150, '#fffbe6', '#ffd23f', '#7a3a08'), ('DUEL', 132, '#ff9a5a', '#e8343f', '#5a0f14')], at=(350, 20), rot=-5),
    'zombies': dict(focus=(.10, .27), logo=[('GOLF', 120, '#fffbe6', '#ffd23f', '#5a2a08'), ('ZOMBIES', 158, '#d8ff7a', '#5fc23a', '#1f4a14')], at=(640, 14), rot=-3),
    'shape': dict(focus=(.06, .42), logo=[('SHAPE IT', 168, '#fffbe6', '#ffc21f', '#7a3a08')], at=(640, 16), rot=-3),
    'island': dict(focus=(.09, .36), logo=[('ISLAND', 150, '#fffbe6', '#ffd23f', '#7a3a08'), ('HOPPER', 150, '#bff3ff', '#2fa8f0', '#0f3a7a')], at=(860, 8), rot=4),
    'horse': dict(focus=(.10, .30), logo=[('GOLF', 120, '#fffbe6', '#ffd23f', '#7a3a08'), ('HORSE', 176, '#ffb07a', '#ff5a1f', '#6a1a08')], at=(350, 14), rot=-5),
    'gallery': dict(focus=(.09, .30), logo=[('SHOOTING', 132, '#fffbe6', '#ffd23f', '#7a3a08'), ('GALLERY', 142, '#ff9a8a', '#e8343f', '#5a0f14')], at=(640, 10), rot=-3),
    'trouble': dict(focus=(.08, .30), logo=[('TROUBLE', 150, '#fff6a8', '#ffc21f', '#7a3a08'), ('SHOOTERS', 126, '#ff9a8a', '#e8343f', '#5a0f14')], at=(820, 12), rot=3),
    'derby': dict(focus=(.09, .32), logo=[('PHOTO', 150, '#fffbe6', '#ffd23f', '#7a3a08'), ('FINISH', 150, '#ff9a8a', '#e8343f', '#5a0f14')], at=(400, 8), rot=-4),
    'spot': dict(focus=(.09, .32), logo=[('SPOT', 160, '#fffbe6', '#ffd23f', '#7a3a08'), ('CLAIM', 160, '#bfe0ff', '#2f7fd0', '#0f2a6a')], at=(330, 10), rot=-4),
    'tumble': dict(focus=(.08, .3), logo=[('TUMBLE', 150, '#fffbe6', '#ffd23f', '#7a3a08'), ('TOWER', 160, '#ffe2c8', '#e8743a', '#5a1e08')], at=(320, 8), rot=-4),
    'roll': dict(focus=(.08, .32), logo=[('ON A', 110, '#fffbe6', '#ffd23f', '#7a3a08'), ('ROLL', 176, '#d8f2ff', '#4fa8f0', '#0f2a6a')], at=(300, 6), rot=-4),
    'ladder': dict(focus=(.09, .34), logo=[('WEDGE', 156, '#fffbe6', '#ffd23f', '#7a3a08'), ('LADDER', 150, '#c8ffb0', '#4fc23a', '#1f4a14')], at=(400, 14), rot=-5),
    'bowling': dict(focus=(.08, .30), logo=[('GOLF', 120, '#fffbe6', '#ffd23f', '#7a3a08'), ('BOWLING', 160, '#bfe0ff', '#2f7fd0', '#0f2a6a')], at=(640, 10), rot=-3),
}

# Rhys, 15 December 2026: the colours toned down a little so the tiles match the rest of the menus (SAT was 1.16, DIM 1)
REAL = '--toy' not in sys.argv  # the calmer, less cartoony set (Rhys, 15 December 2026, evening)
SAT, DIM = .92, np.array([.93, .93, .95], np.float32)


def logo(lines, cx, top, rot, W=1280, H=720):
    y, body = top, ''
    for text, size, c0, c1, edge in lines:
        y += size * .86
        gid = f'g{abs(hash(text)) % 9999}'
        body += f'<linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 {y - size * .8:.0f}) scale(1 {size * .85:.0f})"><stop offset="0" stop-color="{c0}"/><stop offset="1" stop-color="{c1}"/></linearGradient>'
        t = f'x="{cx}" y="{y:.0f}" font-family="Lilita One" font-size="{size}" text-anchor="middle" letter-spacing="{size * .02:.1f}"'
        sw = size * .17
        body += f'<text {t} fill="#000" stroke="#000" stroke-width="{sw}" stroke-linejoin="round" opacity=".3" transform="translate(0 {size * .16:.0f})" filter="url(#b)">{text}</text>'
        for k in range(int(size * .1), 0, -1):
            body += f'<text {t} fill="{edge}" stroke="{edge}" stroke-width="{sw}" stroke-linejoin="round" transform="translate(0 {k})">{text}</text>'
        body += f'<text {t} fill="{edge}" stroke="{edge}" stroke-width="{sw}" stroke-linejoin="round">{text}</text>'
        body += f'<text {t} fill="#fff" stroke="#fff" stroke-width="{sw * .42}" stroke-linejoin="round">{text}</text>'
        body += f'<text {t} fill="url(#{gid})">{text}</text>'
        body += f'<text {t} fill="#fff" opacity=".55" clip-path="url(#h{gid})">{text}</text><clipPath id="h{gid}"><rect x="0" y="{y - size * .8:.0f}" width="{W}" height="{size * .3:.0f}"/></clipPath>'
        y += size * .06
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><defs><filter id="b" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="7"/></filter></defs>'
           f'<g transform="rotate({rot} {cx} {top + 100})">{body}</g></svg>')
    open('/tmp/logo.svg', 'w').write(svg)
    subprocess.run(['rsvg-convert', '/tmp/logo.svg', '-o', '/tmp/logo.png'], check=True)
    return cv2.imread('/tmp/logo.png', cv2.IMREAD_UNCHANGED)


for name in [a for a in sys.argv[1:] if not a.startswith('--')] or list(G):
    g = G[name]
    img = cv2.imread(f'{D}/out/{name}.png').astype(np.float32) / 255
    dep = cv2.imread(f'{D}/out/{name}-depth.png', cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255
    n, f = g['focus']
    a = np.clip(np.maximum((n - dep) / .05, (dep - f) / .3), 0, 1)
    a = cv2.erode(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))  # keep thin things in focus sharp against the sky
    a = cv2.GaussianBlur(a, (0, 0), 3)[..., None]
    b1, b2 = cv2.GaussianBlur(img, (0, 0), 5), cv2.GaussianBlur(img, (0, 0), 12)
    out = img * (1 - np.clip(a * 2, 0, 1)) + b1 * np.clip(a * 2, 0, 1)
    out = out * (1 - np.clip(a * 2 - 1, 0, 1)) + b2 * np.clip(a * 2 - 1, 0, 1)
    lum = out.min(axis=2, keepdims=True)  # only near-white glows (a blue sky must not)
    glow = cv2.GaussianBlur(out * np.clip((lum - .82) / .18, 0, 1), (0, 0), 12)
    out = 1 - (1 - out) * (1 - glow * .2)
    grey = out.mean(axis=2, keepdims=True)
    out = np.clip((grey + (out - grey) * g.get('sat', SAT) - .5) * 1.05 + .5, 0, 1)
    if 'sat' not in g: out = out * DIM
    if REAL: out = np.clip(((out - .5) * 1.08 + .5) * np.array([.95, .99, 1], np.float32), 0, 1)  # BGR: a little more contrast, a touch warmer  # the game tiles a touch darker, to sit on the menu's dark glass
    if g['logo'] and '--nologo' not in sys.argv:
        L = logo(g['logo'], g['at'][0], g['at'][1], g['rot']).astype(np.float32) / 255
        lg = L[..., :3].mean(axis=2, keepdims=True); L[..., :3] = lg + (L[..., :3] - lg) * (.72 if REAL else .86)  # the logo a little calmer too
        out = out * (1 - L[..., 3:]) + L[..., :3] * L[..., 3:]
    cv2.imwrite(f'{D}/out/{name}-final.jpg', (out * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(name)
