import random, math
from data import *
ts = targets()
# 1) no target hides another from the tee camera
bad = 0
for i, a in enumerate(ts):
    for b in ts[i+1:]:
        ua, va, wa, ha = screen(a); ub, vb, wb, hb = screen(b)
        ox = (wa + wb) / 2 - abs(ua - ub); oy = (ha + hb) / 2 - abs(va - vb)
        if ox > 0.004 and oy > 0.004 and (ox > 0.3 * min(wa, wb) or oy > 0.3 * min(ha, hb)) and not (ox<0.02 or oy<0.02):
            bad += 1; print('overlap', a['n'], a['name'], '/', b['n'], b['name'], round(ox, 3), round(oy, 3))
print('overlaps', bad, 'targets', len(ts))
# 2) reachable heights (max full-swing height from the game physics, tour clubs)
MAXH = {75: 27.5, 95: 28, 115: 28, 135: 27, 155: 28.6, 180: 29.6, 210: 25.5}
for t in ts:
    if t['y'] + t['h'] / 2 > MAXH[t['yd']]: print('too high', t['n'], t['name'], t['y'] + t['h'] / 2)
# 3) chance a decent amateur hits (a) the target aimed at, (b) anything, aiming at each target in turn
random.seed(4)
def hit(tlist, x, y, dtol=None):
    for t in tlist:
        if abs(x - t['x']) <= t['w'] / 2 and abs(y - t['y']) <= t['h'] / 2: return t
    return None
res = {}
for tier in TIERS:
    row = [t for t in ts if t['tier'] == tier]; a = b = 0; N = 4000
    for t in row:
        for _ in range(N):
            x = random.gauss(t['x'], t['ls']); y = random.gauss(t['y'], t['hs'])
            h = hit(row, x, y)
            if h is t: a += 1
            if h: b += 1
    res[tier] = (a / (N * len(row)), b / (N * len(row)))
    print(tier, TIERS[tier][0], len(row), 'aimed %.0f%%  anything in tier %.0f%%' % (100 * res[tier][0], 100 * res[tier][1]))
# today's Tin Gallery, same spread model (cans 75, boards 120, ducks 150 (5 on a 100 m rail), bell 210)
def tin(kind):
    N = 20000; a = b = 0
    if kind == 'cans':
        T2 = [dict(x=x, y=0.9 + 2.7, w=4, h=5.4) for x in (-27, -9, 9, 27)]; ls, hs = 4.0, 2.6
    elif kind == 'boards':
        T2 = [dict(x=x, y=10, w=10.8 * 0.886, h=10.8 * 0.886) for x in (-18, 18)]; ls, hs = 7.7, 4.7
    elif kind == 'ducks':
        T2 = [dict(x=-50 + 20 * i + 10, y=14, w=7.5 * 0.886, h=6 * 0.886) for i in range(5)]; ls, hs = 9.4, 5.0
    else:
        T2 = [dict(x=0, y=26, w=6.8 * 0.886, h=6.8 * 0.886)]; ls, hs = 13.0, 6.9
    for t in T2:
        for _ in range(N // len(T2)):
            x = random.gauss(t['x'], ls); y = random.gauss(t['y'], hs); h = hit(T2, x, y)
            if h is t: a += 1
            if h: b += 1
    n = (N // len(T2)) * len(T2); return a / n, b / n
for k in ('cans', 'boards', 'ducks', 'bell'): print('tin', k, '%.0f%% %.0f%%' % tuple(100 * v for v in tin(k)))
import json; json.dump({'new': res, 'tin': {k: tin(k) for k in ('cans', 'boards', 'ducks', 'bell')}}, open('odds.json', 'w'))
