# The rock the ball hits, from the same land that is drawn: a height every 1.2 m, the lowest of what is round it, so an
# overhang never stops a ball in the open. python3 solids.py → src/minigames/gallery/land-<scene>.js
import numpy as np,base64,json
from scipy.ndimage import minimum_filter
for s in('backwoods','oldwest'):
    z=np.load(f'out/land_{s}.npz');t=minimum_filter(z['top'],3)[1::2,1::2]-.1;X,D=np.meshgrid(z['xs'][1::2],z['ds'][1::2],indexing='ij')
    for q in json.load(open(f'out/{s}.json'))['T']: # a target stands clear: nothing solid in its plate, or just in front of it
        m=(abs(X-q['x'])<q['w']*.68+1.3)&(D>q['d']-4)&(D<q['d']+1.9);t=np.where(m,np.minimum(t,q['y']-q['h']/2-.3),t)
    h=np.clip(np.floor((t+9)*4),0,255).astype(np.uint8)
    b=base64.b64encode(h.tobytes()).decode()
    open(f'../../../../src/minigames/gallery/land-{s}.js','w').write(f"""// The {'camp' if s=='backwoods' else 'town'}'s land as the ball meets it: its height every 1.2 m, a byte each (quarter metres over -9 m), x then downrange.
// Generated from the land the picture is drawn from by tools/minigames/shooting-gallery/bake/solids.py: don't hand-edit.
export const LAND = {{ x0: {z['xs'][1]:.2f}, d0: {z['ds'][1]:.2f}, step: 1.2, nx: {h.shape[0]}, nd: {h.shape[1]}, data: '{b}' }};
""");print(s,h.shape,len(b)//1024,'KB')
