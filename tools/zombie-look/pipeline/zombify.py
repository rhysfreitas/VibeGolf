#!/usr/bin/env python3
# Zombify a Rocketbox avatar's textures by painting in 3D: every texel is mapped back to its
# rest-pose position on the body, so blood runs from the mouth down the shirt front, the eyes
# cloud over, wounds and torn cloth land on the body, and grime thickens toward the feet.
#   python3 zombify.py <dump stem> <textures dir> <out dir> <seed> [variant]
import sys, os, json, glob, numpy as np
from PIL import Image

stem, texdir, outdir, seed = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
os.makedirs(outdir, exist_ok=True)
D = np.load(stem + '.npz'); J = json.load(open(stem + '.json'))
P, N, UV, MI = D['P'], D['N'], D['UV'], D['MI']
B = {k: np.array(v, np.float32) for k, v in J['bones'].items()}
rs = np.random.RandomState(seed)

def tex_for(mat, sock):
    f = mat['imgs'].get(sock)
    if not f: return None
    p = os.path.join(texdir, os.path.basename(f))
    return p if os.path.exists(p) else None

# ---------- 3D value noise ----------
def h3(i, j, k):
    h = (i * 374761393 + j * 668265263 + k * 2147483647 + seed * 1013904223) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffffff) / float(0xffffff)
def vnoise(p):
    f = np.floor(p); t = p - f; f = f.astype(np.int64)
    u = t * t * (3 - 2 * t)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (u[..., 0] if dx else 1 - u[..., 0]) * (u[..., 1] if dy else 1 - u[..., 1]) * (u[..., 2] if dz else 1 - u[..., 2])
                out = out + w * h3(f[..., 0] + dx, f[..., 1] + dy, f[..., 2] + dz)
    return out
def fbm(p, o=4):
    a, s, t = 0.5, 1.0, 0
    for i in range(o): t = t + a * vnoise(p * s + i * 17.3); a *= 0.5; s *= 2.03
    return t / (1 - 0.5 ** o)
ss = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))

# ---------- rasterise a material's UV layout into position / normal maps ----------
def posmap(mi, W, H):
    pos = np.zeros((H, W, 3), np.float32); nor = np.zeros((H, W, 3), np.float32); cov = np.zeros((H, W), bool)
    tri = np.where(MI == mi)[0]
    for t in tri:
        uv = UV[t * 3:t * 3 + 3].copy(); uv[:, 0] = (uv[:, 0] % 1.0); uv[:, 1] = (uv[:, 1] % 1.0)
        px = uv[:, 0] * W - 0.5; py = (1 - uv[:, 1]) * H - 0.5
        x0, x1 = int(max(0, np.floor(px.min()) - 1)), int(min(W - 1, np.ceil(px.max()) + 1))
        y0, y1 = int(max(0, np.floor(py.min()) - 1)), int(min(H - 1, np.ceil(py.max()) + 1))
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        d = (py[1] - py[2]) * (px[0] - px[2]) + (px[2] - px[1]) * (py[0] - py[2])
        if abs(d) < 1e-9: continue
        a = ((py[1] - py[2]) * (gx - px[2]) + (px[2] - px[1]) * (gy - py[2])) / d
        b = ((py[2] - py[0]) * (gx - px[2]) + (px[0] - px[2]) * (gy - py[2])) / d
        c = 1 - a - b
        m = (a >= -0.02) & (b >= -0.02) & (c >= -0.02)
        if not m.any(): continue
        p3 = P[t * 3:t * 3 + 3]; n3 = N[t * 3:t * 3 + 3]
        pp = a[..., None] * p3[0] + b[..., None] * p3[1] + c[..., None] * p3[2]
        nn = a[..., None] * n3[0] + b[..., None] * n3[1] + c[..., None] * n3[2]
        ys, xs = gy[m], gx[m]
        pos[ys, xs] = pp[m]; nor[ys, xs] = nn[m]; cov[ys, xs] = True
    # bleed into the gutters so seams and mips carry the paint
    for _ in range(12):
        if cov.all(): break
        nc = cov.copy()
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            sh = np.roll(np.roll(cov, dy, 0), dx, 1); fill = sh & ~nc
            pos[fill] = np.roll(np.roll(pos, dy, 0), dx, 1)[fill]; nor[fill] = np.roll(np.roll(nor, dy, 0), dx, 1)[fill]; nc |= fill
        cov = nc
    nl = np.linalg.norm(nor, axis=-1, keepdims=True); nor = nor / np.maximum(nl, 1e-6)
    return pos, nor, cov

def load(path, W, H, mode='RGB'):
    im = Image.open(path).convert(mode)
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255.0

lum = lambda c: c[..., 0] * 0.299 + c[..., 1] * 0.587 + c[..., 2] * 0.114

# landmarks (rest pose; Z up, the character faces -Y)
head = B['Bip01 Head']; reye, leye = B['Bip01 REye'], B['Bip01 LEye']
lip = B.get('Bip01 MUpperLip', head + [0, -0.12, 0.03]); mouth = lip + np.array([0, 0.005, -0.022], np.float32)
neckZ = B['Bip01 Neck'][2]
fwd = np.array([0, -1, 0], np.float32)

def dist(p, q): return np.linalg.norm(p - q, axis=-1)
def eye_r(c):
    d = P - c; dd = np.linalg.norm(d, axis=1); rad = np.sum(N * d, 1) / np.maximum(dd, 1e-6)
    m = (dd < 0.025) & (rad > 0.97)
    return float(np.median(dd[m])) if m.sum() > 20 else 0.0185
EYE_R = (eye_r(reye) + eye_r(leye)) / 2
face_c = (reye + leye) / 2 + np.array([0, -0.02, -0.035], np.float32)

def paint(col, pos, nor, kind, skinref=None):
    """col: HxWx3 in 0..1 (sRGB). kind: 'head' | 'body' | 'hair'."""
    H, W, _ = col.shape
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    front = np.clip(-nor[..., 1], 0, 1)
    L = lum(col)
    # ---- skin mask ----
    if kind == 'head':
        skin = np.ones((H, W), np.float32)
        # hair/brows/eyes are darker or off-hue; keep them out of the skin recolour
        r, g, b = col[..., 0], col[..., 1], col[..., 2]
        skin *= ss(0.0, 0.06, r - b) * ss(0.12, 0.22, L)
    elif kind == 'body':
        ref = skinref
        cd = np.linalg.norm((col / np.maximum(L[..., None], 0.05)) - ref / max(lum(ref), 0.05), axis=-1)
        skin = (1 - ss(0.12, 0.3, cd)) * ss(0.12, 0.25, L) * ss(0.0, 0.05, col[..., 0] - col[..., 2])
    else:
        skin = np.zeros((H, W), np.float32)

    n1 = fbm(pos * 9.0); n2 = fbm(pos * 23.0 + 5); n3 = fbm(pos * 3.2 + 11)
    # ---- skin: pale grey-green, bruised, veined, mottled; keeps the original's detail ----
    rel = np.clip(L / max(np.median(L[skin > 0.5]) if (skin > 0.5).any() else 0.5, 0.05), 0.3, 1.6)
    pale = np.array([0.47, 0.50, 0.43]); bruise = np.array([0.36, 0.29, 0.33]); jaund = np.array([0.54, 0.50, 0.36]); necro = np.array([0.17, 0.13, 0.12])
    zs = pale[None, None] * (1 - ss(0.55, 0.8, n1)[..., None]) + bruise[None, None] * ss(0.55, 0.8, n1)[..., None]
    zs = zs * (1 - 0.35 * ss(0.5, 0.8, n3)[..., None]) + jaund * 0.35 * ss(0.5, 0.8, n3)[..., None]
    nec = ss(0.62, 0.72, fbm(pos * 13 + 61, 3)) * 0.8
    zs = zs * (1 - nec[..., None]) + necro * nec[..., None]
    zs = zs * (0.3 + 0.7 * rel[..., None]) * (0.8 + 0.35 * n2[..., None])
    vein = ss(0.035, 0.0, np.abs(fbm(pos * 38 + 3, 3) - 0.5)) * ss(0.4, 0.7, fbm(pos * 6 + 21, 3))
    zs = zs * (1 - 0.45 * vein[..., None]) + np.array([0.18, 0.16, 0.30]) * 0.45 * vein[..., None]
    out = col * (1 - skin[..., None]) + zs * skin[..., None]

    # ---- clothes and hair: drained of colour, filthy ----
    cloth = 1 - skin
    g = lum(out)[..., None]
    out = out * (1 - 0.45 * cloth[..., None]) + g * 0.45 * cloth[..., None]
    out = out * (1 - 0.22 * cloth[..., None])
    low = ss(0.75, 0.05, z)                                 # mud climbs from the feet
    dirt = np.clip(ss(0.45, 0.8, fbm(pos * 7 + 31)) * 0.7 + low * ss(0.3, 0.6, fbm(pos * 14 + 2)) * 0.9, 0, 1)
    out = out * (1 - dirt[..., None] * 0.55) + np.array([0.12, 0.09, 0.06]) * dirt[..., None] * 0.55

    if kind == 'head':
        # sunken, bruised sockets and clouded eyes
        de = np.minimum(dist(pos, reye), dist(pos, leye))
        sock = ss(0.048, 0.02, de)
        out = out * (1 - 0.72 * sock[..., None]) + np.array([0.08, 0.04, 0.05]) * 0.72 * sock[..., None]  # (the eyeballs are painted over it below)
        # a torn cheek on one side
        side = 1 if seed % 2 else -1
        ck = (reye if side < 0 else leye) + np.array([side * 0.012, -0.03, -0.055], np.float32)
        dck = dist(pos, ck) * (0.85 + 0.3 * fbm(pos * 70, 2))
        cw = ss(0.022, 0.012, dck) * ss(0.1, 0.4, front + 0.3) * (seed % 3 != 0)
        crim = ss(0.03, 0.02, dck) * (1 - cw) * ss(0.1, 0.4, front + 0.3) * (seed % 3 != 0)
        out = out * (1 - crim[..., None] * 0.7) + np.array([0.14, 0.05, 0.04]) * crim[..., None] * 0.7
        out = out * (1 - cw[..., None]) + (np.array([0.30, 0.05, 0.05]) * (0.4 + 0.8 * fbm(pos * 90, 2))[..., None] * (0.4 + 0.6 * ss(0.0, 0.012, dck))[..., None]) * cw[..., None]
        # the eyeballs (vertices within about 1.5 cm of the eye bones) clouded milky, a faint grey pupil left
        ra = np.where((dist(pos, reye) < dist(pos, leye))[..., None], pos - reye, pos - leye)
        radial = np.sum(nor * ra, -1) / np.maximum(np.linalg.norm(ra, axis=-1), 1e-6)
        ball = ss(0.0016, 0.0008, np.abs(de - EYE_R)) * ss(0.93, 0.97, radial)
        eyec = np.array([0.70, 0.72, 0.64]) * (0.85 + 0.2 * n2[..., None])
        eyec = eyec * (1 - 0.35 * ss(0.004, 0.0015, np.minimum(dist(pos, reye + np.array([0, -0.018, 0], np.float32)), dist(pos, leye + np.array([0, -0.018, 0], np.float32)))))[..., None]
        out = out * (1 - ball[..., None]) + eyec * ball[..., None]
        # lips dark, a ragged bloody mouth and chin
        dm = dist(pos, mouth)
        lipd = ss(0.03, 0.012, dm)
        out = out * (1 - 0.5 * lipd[..., None]) + np.array([0.22, 0.05, 0.06]) * 0.5 * lipd[..., None]
    # ---- blood: fresh from the mouth down the chin, neck and shirt front; old splashes ----
    dm = dist(pos, mouth)
    around = ss(0.04, 0.01, dm) * ss(0.35, 0.65, fbm(pos * 40, 3) + 0.25)
    streak = fbm(np.stack([x * 55, y * 55, z * 4.5], -1), 3)
    down = (z < mouth[2] + 0.005) & (z > 0.95)
    runw = 0.05 + 0.09 * ss(mouth[2], 1.15, z)                # the stain widens down the chest
    run = down * ss(runw, runw * 0.4, np.abs(x - 0.01 * np.sin(z * 30))) * ss(0.42, 0.6, streak) * ss(0.0, 0.4, front + 0.2)
    run *= ss(0.9, 1.25, z) * (1 - ss(mouth[2], mouth[2] + 0.02, z))
    noface = 1 - ss(0.12, 0.08, dist(pos, face_c))       # random splashes and wounds keep off the face
    spl = ss(0.74, 0.8, fbm(pos * 16 + 7, 3)) * (0.5 + 0.5 * front) * noface
    hands = np.minimum(dist(pos, B['Bip01 L Hand']), dist(pos, B['Bip01 R Hand']))
    gore_hands = ss(0.16, 0.05, hands) * ss(0.4, 0.6, fbm(pos * 30 + 9, 3))
    fresh = np.clip(around + run * 0.95 + gore_hands * 0.45, 0, 1)
    old = np.clip(spl * 0.85, 0, 1) * (1 - fresh)
    Lb = (0.55 + 0.9 * np.clip(lum(out), 0, 1))[..., None]          # the cloth's weave shows through the stain
    dry = ss(mouth[2] - 0.05, mouth[2] - 0.45, z)[..., None]           # fresher near the mouth, browner further down
    bcol = np.array([0.24, 0.012, 0.016]) * (1 - dry) + np.array([0.16, 0.035, 0.025]) * dry
    out = out * (1 - fresh[..., None] * 0.88) + bcol * Lb * fresh[..., None] * 0.88 * (0.7 + 0.5 * n2[..., None])
    out = out * (1 - old[..., None] * 0.75) + np.array([0.15, 0.06, 0.04])[None, None] * Lb * old[..., None] * 0.75

    # ---- wounds on skin, torn cloth over wounds ----
    wn = fbm(pos * 5.5 + 47, 3)
    wcore = ss(0.67, 0.73, wn) * noface; wrim = ss(0.61, 0.67, wn) * (1 - wcore) * noface
    if kind != 'hair':
        flesh = np.array([0.32, 0.05, 0.05]) * (0.6 + 0.6 * fbm(pos * 60, 2))[..., None]
        hole = wcore * cloth; fray = wrim * cloth
        out = out * (1 - fray[..., None] * 0.6) + (lum(out)[..., None] * 1.35 + 0.06) * fray[..., None] * 0.6   # pale frayed edge
        out = out * (1 - hole[..., None]) + flesh * 0.55 * hole[..., None]                                   # dark torn opening
        sk = wcore * skin
        out = out * (1 - sk[..., None]) + flesh * sk[..., None]
        crust = wrim * skin
        out = out * (1 - crust[..., None] * 0.7) + np.array([0.16, 0.06, 0.04]) * crust[..., None] * 0.7
    if kind == 'hair':
        out = out * 0.85
    return np.clip(out, 0, 1), fresh, wcore

def rough_from(fresh, wcore, base=0.82):
    r = base - 0.5 * fresh - 0.25 * wcore
    return np.clip(r, 0.2, 1)

meta = {}
skinref = None
order = sorted(range(len(J['mats'])), key=lambda i: 0 if 'head' in J['mats'][i]['name'] else (1 if 'body' in J['mats'][i]['name'] else 2))
for mi in order:
    mat = J['mats'][mi]; name = mat['name']
    kind = 'head' if 'head' in name else ('body' if 'body' in name else 'hair')
    W = {'body': 1024, 'head': 512, 'hair': 512}[kind]
    cpath = tex_for(mat, 'Base Color')
    pos, nor, cov = posmap(mi, W, W)
    if kind == 'hair':
        rgba = load(cpath, W, W, 'RGBA'); col = rgba[..., :3]
    else:
        col = load(cpath, W, W)
    if kind == 'head':
        cheek = (dist(pos, (reye + leye) / 2 + np.array([0, -0.01, -0.045], np.float32)) < 0.035) & cov
        skinref = np.median(col[cheek], 0) if cheek.any() else np.array([0.75, 0.55, 0.45])
    out, fresh, wcore = paint(col, pos, nor, kind, skinref)
    base = os.path.join(outdir, kind)
    if kind == 'hair':
        a = rgba[..., 3]
        # flood the hair colour out into the transparent area so mips and filtering don't bleed white into the strands
        m = a > 0.35; rgb = out.copy(); rgb[~m] = 0
        for _ in range(40):
            if m.all(): break
            acc = np.zeros_like(rgb); cnt = np.zeros(m.shape, np.float32)
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                acc += np.roll(np.roll(rgb * m[..., None], dy, 0), dx, 1); cnt += np.roll(np.roll(m, dy, 0), dx, 1)
            grow = (~m) & (cnt > 0); rgb[grow] = acc[grow] / cnt[grow][..., None]; m = m | grow
        rgb[~m] = out[a > 0.35].mean(0) if (a > 0.35).any() else 0.1
        Image.fromarray((np.dstack([rgb, a]) * 255 + 0.5).astype(np.uint8), 'RGBA').quantize(colors=64, method=Image.FASTOCTREE).save(base + '_color.png', optimize=True)  # a palette with alpha: a third of the size
    else:
        Image.fromarray((out * 255 + 0.5).astype(np.uint8)).save(base + '_color.jpg', quality=84, optimize=True)
        npath = tex_for(mat, 'Color') or tex_for(mat, 'Normal')
        if npath:
            Image.open(npath).convert('RGB').resize((512, 512), Image.LANCZOS).save(base + '_normal.jpg', quality=88, optimize=True)
        # roughness in G (glTF metallicRoughness): wet blood and open wounds shine
        rr = rough_from(fresh, wcore)
        rgb = np.dstack([np.ones_like(rr), rr, np.zeros_like(rr)])
        Image.fromarray((rgb * 255 + 0.5).astype(np.uint8)).resize((256, 256), Image.LANCZOS).save(base + '_rough.jpg', quality=85)
    meta[name] = kind
json.dump(meta, open(os.path.join(outdir, 'mats.json'), 'w'))
print('OK', outdir, {k: v for k, v in meta.items()})
