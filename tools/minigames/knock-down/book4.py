# Knock-down game, the Cliffside mine: grey-box book 4 (irregular builds: uneven spacing, mixed materials, leaning parts; the balance run again). White landscape pages.
# Run after gen.mjs (both halves, pick 0, pick 1, pick merge), meta.mjs, odds.mjs (both halves, then merge), tumble.mjs and shoot.mjs (see README).
import json, math, os, cairocffi as cairo
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W,H=792,612; OUT='out/Knock-down-Cliffside-mine-grey-box-book-4.pdf'
O=json.load(open('odds.json')); B=json.load(open('builds.json'))
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83)
RED=(0.75,0.22,0.16); BLUE=(0.17,0.39,0.69); GOLD=(0.80,0.62,0.15); GREEN=(0.25,0.56,0.33)
LV=['beginner','amateur','pro','tour']; LCOL=[GREEN,BLUE,GOLD,RED]; LAB=dict(beginner='Beginner',amateur='Amateur',pro='Pro',tour='Tour')
FOOT='VibeGolf · knock-down game (no name yet) · the Cliffside mine · grey-box book 4 · 17 December 2026'
O3=json.load(open('out/b3/odds.json')); B3=json.load(open('out/b3/builds.json'))
surf=cairo.PDFSurface(OUT,W,H); c=cairo.Context(surf); PAGE=[0]
def col(r,a=1): c.set_source_rgba(r[0],r[1],r[2],a)
def font(s,b=False): c.select_font_face('DejaVu Sans',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD if b else cairo.FONT_WEIGHT_NORMAL); c.set_font_size(s)
def tw(s,sz,b=False): font(sz,b); return c.text_extents(s)[4]
def text(x,y,s,sz=9,b=False,color=INK,align='l'):
    font(sz,b); w=c.text_extents(s)[4]; x-= w/2 if align=='c' else w if align=='r' else 0; col(color); c.move_to(x,y); c.show_text(s); c.new_path()
def wrap(s,sz,mw,b=False):
    out=[];cur=''
    for w_ in s.split():
        t=(cur+' '+w_).strip()
        if tw(t,sz,b)<=mw: cur=t
        else: out.append(cur); cur=w_
    if cur: out.append(cur)
    return out
def para(x,y,s,sz=9,mw=300,color=INK,b=False):
    for ln in wrap(s,sz,mw,b): text(x,y,ln,sz,b,color); y+=sz*1.4
    return y
def line(x1,y1,x2,y2,color=LIGHT,lw=0.5):
    col(color); c.set_line_width(lw); c.move_to(x1,y1); c.line_to(x2,y2); c.stroke()
def rect(x,y,w,h,fill=None,stroke=None,lw=0.6):
    c.rectangle(x,y,w,h)
    if fill: col(fill); c.fill_preserve() if stroke else c.fill()
    if stroke: col(stroke); c.set_line_width(lw); c.stroke()
    c.new_path()
def image(path,x,y,w):
    im=cairo.ImageSurface.create_from_png(path); s=w/im.get_width(); h=im.get_height()*s
    c.save(); c.translate(x,y); c.scale(s,s); c.set_source_surface(im,0,0); c.paint(); c.restore()
    rect(x,y,w,h,stroke=LIGHT); return h
def header(t,sub):
    PAGE[0]+=1; text(36,40,t,17,True); y=56
    for ln in wrap(sub,9.2,W-72): text(36,y,ln,9.2,color=GREY); y+=12
    line(36,y-4,W-36,y-4,LIGHT,0.8)
    text(36,H-22,FOOT,7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r'); return y+8
def cols(y,items,n=3,sz=8.6):
    cw=(W-72-18*(n-1))/n; yy=y
    for i,(t,b) in enumerate(items):
        x=36+i*(cw+18); text(x,y,t,10.5,True); yy=max(yy,para(x,y+14,b,sz,cw))
    return yy
def badge(x,y,n,r=7.5,fill=INK):
    col((1,1,1)); c.arc(x,y,r+1.2,0,7); c.fill(); col(fill); c.arc(x,y,r,0,7); c.fill(); text(x,y+r*0.42,str(n),r*1.15,True,(1,1,1),'c')

pc=lambda v:'%d%%'%round(v*100)
BL=B['builds']; LVL={l['id']:l for l in B['levels']}; K=B['base']
def mats(b):
    h=b['has']; out=['timber']
    if h['rock']: out.append('rock base')
    if h['keg']: out.append('%d keg%s'%(h['keg'],'s' if h['keg']>1 else ''))
    if h['rope']: out.append('%d rope%s'%(h['rope'],'s' if h['rope']>1 else ''))
    if h['crate']: out.append('crates')
    if h['cart']: out.append('cart')
    return ', '.join(out)
def bullets(x,y,items,sz=8.6,mw=330):
    for it in items:
        text(x,y,'•',sz); y=para(x+9,y,it,sz,mw-9)+2.5
    return y

NOTES=["A ball on a bottom leg brings down 57% of the build on average; 78% of bottom legs bring down 40% or more and 49% bring down 60% or more. In book 3's regular builds every working leg did the same thing; here each leg does something different.", "With book 3's level numbers the irregular builds were harder for the better players: Pro 3.0 balls and Tour 3.2, with some Stamp Mills not cleared in 10. I gave their ball some strength back (Pro and Tour: ball x0.9, keeps 65% and 60% through timber, goblins run at 80% down). Beginner and Amateur are unchanged.", 'The builds differ more than before: 1.0 to 4.8 balls. The Double Gantry is the easy one; the Stamp Mills and one Three Stacks are the hard ones (Three Stacks 4.2 for an Amateur).']

def has(b):
    h=b['has']; out=[]
    if h.get('lean'): out.append('%d leaning'%h['lean'])
    if h.get('ramp'): out.append('ramp')
    if h['rock']: out.append('rock')
    if h.get('crib'): out.append('crib base')
    if h['keg']: out.append('%d keg%s'%(h['keg'],'s' if h['keg']>1 else ''))
    if h['rope']: out.append('rope')
    if h['crate']: out.append('crates')
    return ', '.join(out) or 'timber only'
g=B['gen']; cw=(W-72-30)/4; ih=cw*440/660
legshare=lambda b: (sum(1 for w in b['ways'] if w['m']=='timber' and w['flat']>=0.4), sum(1 for w in b['ways'] if w['m']=='timber'))
# ---------------- 1 ----------------
y=header('Twelve irregular builds','The same eight templates, rebuilt so that nothing repeats: every storey its own height, every tower its own width, leg size and overhangs. %d were made; %d passed the checks, relaxed as you said: it stands when left alone; one ball on its best way in brings down 60%% of it; and a ball on at least half of its bottom legs brings down 40%% or more (a leg that does is one that "works"). It no longer has to be cleared outright.'%(g['tried'],g['passed']))
for i,b in enumerate(BL):
    x=36+(i%4)*(cw+10); yy=y+(i//4)*(ih+47)
    image('out/p-%s.png'%b['id'],x,yy,cw); badge(x+11,yy+11,i+1)
    a=O['levels']['amateur']['builds'][b['id']]; t=yy+ih+10; k,n=legshare(b)
    text(x,t,b['name'],9,True); text(x+cw,t,'%d pieces · %d goblins'%(b['count'],b['goblins']),7.2,color=GREY,align='r')
    text(x,t+9.6,has(b),7.4,color=GREY)
    w=b['weak']; text(x,t+19.2,'Best way in: %s · %s down · clears %d of %d'%(w['kind'],pc(w['flat']),w['all'],w['n']),7.2)
    text(x,t+28.8,'Amateur %.1f balls'%a['mean'],7.4,True,BLUE); text(x+cw,t+28.8,'%d of %d bottom legs work'%(k,n),7.2,color=GREY,align='r')
c.show_page()
# ---------------- 2 ----------------
y=header('What changed in the builds','Book 3\'s builds on the top row, the same templates now under them. Then what the generator varies, and what happened to the leaning parts.')
pairs=[('pair','Twin Hoists'),('trio','Three Stacks'),('mill','Stamp Mill'),('stair','Headframe Stair')]
for i,(tp,nm) in enumerate(pairs):
    x=36+i*(cw+10); old=[b for b in B3['builds'] if b['tpl']==tp][0]; new=[b for b in BL if b['tpl']==tp][-1]
    image('out/b3/p-%s.png'%old['id'],x,y,cw); image('out/p-%s.png'%new['id'],x,y+ih+6,cw)
    text(x+4,y+11,'book 3',7.4,True,(1,1,1)); text(x+4,y+ih+17,'now',7.4,True,(1,1,1)); text(x,y+2*ih+17,nm,8.6,True)
y2=y+2*ih+34; c3=(W-72-36)/3
text(36,y2,'What now varies',10,True)
bullets(36,y2+13,['Storey heights: 3.3 to 8 m of clear height (4 to 10 m at the Amateur\'s size), each storey its own. Book 3: every one 5.5.','Bay widths from 5.2 to 8.2, leg widths 1.8 to 2.4, a different overhang each side; upper storeys can step in.','Deck levels only line up where a bridge needs them to. Where they are 1.2 to 2.2 apart the bridge is a ramp.'],8.2,c3)
text(36+c3+18,y2,'Materials and tops',10,True)
bullets(36+c3+18,y2+13,['A storey of rock part way up a timber tower (about one tall tower in five).','A crib of stacked logs for a base (about one tower in seven): the ball takes a log at a time, so the way in is the storey above it.','Tops: a hut with a goblin in it, an A-frame of two leaning planks, a post on end, stacked crates, a rock, or nothing.'],8.2,c3)
ld=sum(b['has'].get('lean',0) for b in BL); lb=sum(1 for b in BL if b['has'].get('lean'))
text(36+2*(c3+18),y2,'Leaning parts',10,True)
bullets(36+2*(c3+18),y2+13,['Three kinds: braces leaning on a tower with a rock chock at the foot, A-frame roofs, and ramps. %d leaning pieces in %d of these twelve.'%(ld,lb),'They hold by friction alone, so they are the least reliable part: %d of the %d builds made would not stand, nearly all because a chock or the goblin under an A-frame got pushed out. The check throws those away.'%(g['why']['stand'],g['tried']),'A plank leaning free against nothing is not in: it slides.'],8.2,c3)
c.show_page()
# ---------------- 3 ----------------
NB=O['levels']['amateur']['builds'][BL[0]['id']]['n']
y=header('The balance, run again','The same run as book 3 on the new builds, with one change to the Pro and Tour ball (below). %d builds a level here (%d of each of the twelve), so read these a little more loosely than book 3\'s.'%(NB*len(BL),NB))
iw=340; hh=image('out/m4-tee.png',36,y,iw); text(36,y+hh+11,'From the mat at the Amateur\'s size: a Powder Store at 105 yd, a Three Stacks at 168.',7.6,color=GREY)
x=36+iw+20; mw=W-36-x
CXX=[x,x+78,x+158,x+232,x+292]
for t_,xx in zip(['Level','Balls a build','One-ball clears','First ball','Easiest to'],CXX): text(xx,y+8,t_,7.4,True,GREY)
for t_,xx in zip(['','book 3  →  now','','touches','hardest'],CXX): text(xx,y+17,t_,6.6,color=GREY)
line(x,y+21,W-36,y+21); yy=y+36
for i,l in enumerate(LV):
    o=O['levels'][l]; ms=[v['mean'] for v in o['builds'].values()]
    text(CXX[0],yy,LAB[l],10,True,LCOL[i]); text(CXX[1],yy,'%.1f  →  %.1f'%(O3['levels'][l]['mean'],o['mean']),10,True); text(CXX[2],yy,pc(o['one']),9); text(CXX[3],yy,pc(o['touch']),9); text(CXX[4],yy,'%.1f to %.1f'%(min(ms),max(ms)),9); yy+=17
line(x,yy-7,W-36,yy-7)
text(x,yy+10,'What I found',10,True); yn=bullets(x,yy+23,NOTES,8.2,mw)
y=max(y+hh+34,yn+14)
gx,gy,gw,gh=64,y+10,W-36-64-20,96; lo,hi=1,5
text(36,y,'Balls to clear each build',9.5,True)
for i,l in enumerate(LV): col(LCOL[i]); c.arc(gx+170+i*58,y-2.6,2.6,0,7); c.fill(); text(gx+176+i*58,y,LAB[l],7.2)
for v in [1,2,3,4,5]:
    yy=gy+gh-(v-lo)/(hi-lo)*gh; line(gx,yy,gx+gw,yy,LIGHT,0.4); text(gx-6,yy+3,str(v),7.2,color=GREY,align='r')
yy=gy+gh-(2.5-lo)/(hi-lo)*gh; c.set_dash([3,3]); line(gx,yy,gx+gw,yy,GREY,0.7); c.set_dash([])
for j,b in enumerate(BL):
    xx=gx+(j+0.5)*gw/len(BL); text(xx,gy+gh+10,'%d %s'%(j+1,b['name'].split()[-1] if b['tpl']!='crane' else 'D. Gantry'),6.8,True,align='c')
    for i,l in enumerate(LV):
        v=min(hi,O['levels'][l]['builds'][b['id']]['mean']); col(LCOL[i]); c.arc(xx+(i-1.5)*5.2,gy+gh-(v-lo)/(hi-lo)*gh,2.6,0,7); c.fill()
bk=O['bank']; r=O['rec']; para(36,gy+gh+28,'The ball bank I suggested in book 3 (8; a clear +2, a one-ball clear +3; one fewer for a clear from the 6th build), builds cleared in a typical run: '+', '.join('%s %d (%d to %d)'%(LAB[l],bk[l][r]['p50'],bk[l][r]['p10'],bk[l][r]['p90']) for l in LV)+'.',7.8,W-72)
R3=O['race']['3']; R5=O['race']['5']; text(36,gy+gh+54,'The race, swings for an Amateur: first to 3 builds %d (%d to %d); first to 5 %d (%d to %d).'%(R3['amateur']['p50'],R3['amateur']['p10'],R3['amateur']['p90'],R5['amateur']['p50'],R5['amateur']['p10'],R5['amateur']['p90']),7.8)
c.show_page(); surf.finish(); print('wrote',OUT)
