# Knock-down game, the Cliffside mine: grey-box book 5 (mix-and-match builds by size, boulders, rock steps, gates, walls and pyramids, timber strengths, set pieces; a run that grows). White landscape pages.
# Run after gen.mjs (both halves, pick 0, pick 1, pick merge), meta.mjs, odds.mjs (both halves, then merge), tumble.mjs and shoot.mjs (see README).
import json, math, os, cairocffi as cairo
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W,H=792,612; OUT='out/Knock-down-Cliffside-mine-grey-box-book-5.pdf'
O=json.load(open('odds.json')); B=json.load(open('builds.json'))
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83)
RED=(0.75,0.22,0.16); BLUE=(0.17,0.39,0.69); GOLD=(0.80,0.62,0.15); GREEN=(0.25,0.56,0.33)
LV=['beginner','amateur','pro','tour']; LCOL=[GREEN,BLUE,GOLD,RED]; LAB=dict(beginner='Beginner',amateur='Amateur',pro='Pro',tour='Tour')
FOOT='VibeGolf · knock-down game (no name yet) · the Cliffside mine · grey-box book 5 · 17 December 2026'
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

NOTES=["Tier 1 is not the easy one yet. An Amateur needs 3.4 balls for a tier-1 build and 2.6 for a tier-2. A small build is a small thing to hit: the two-tower one has no keg, and the chute's block is a small target high on its shelf. The one-tower Hoist is easy (about 2 balls). Next I would make every tier-1 build a single form with a keg or one obvious leg, on the nearest pad.", 'Tier 3 is the hardest (4.0 for an Amateur): the Gate and Gantry and the chute with two towers leave goblins a single ball cannot reach. The set pieces, laid out by hand, are the easiest big builds (2.4).', 'Two rules changed to get here: small builds are drawn bigger (tier 1 x1.6, tier 2 x1.3, tier 3 x1.1), and the last goblin of a build runs once half of it is down. Before those, tier 1 took an Amateur 5 balls and a third of runs cleared nothing.', "With the bank at the bottom of the table a typical run is 6 builds and about 20 swings, and 22% of an Amateur's runs reach the big builds. That is too few for the big ones to be the reason to keep going; it should rise once tier 1 is easy. Tiers of two builds each would also get there sooner."]; REC_=6

g=B['gen']; TN=['Tier 1 · builds 1 to 3','Tier 2 · builds 4 to 6','Tier 3 · builds 7 to 9','Tier 4 · build 10 on','Set pieces · every 5th from the 10th']
def has(b):
    h=b['has']; out=[]
    if h.get('boulder'): out.append('boulder')
    if h.get('step'): out.append('rock step')
    if h['keg']: out.append('%d keg%s'%(h['keg'],'s' if h['keg']>1 else ''))
    if h.get('platform'): out.append('hung camp')
    elif h['rope']: out.append('bucket')
    if h.get('rotten'): out.append('rotten')
    if h.get('tough'): out.append('iron-bound')
    if h.get('lean'): out.append('leaning')
    return ', '.join(out[:4]) or 'timber only'
col_=lambda b: 4 if b['set'] else b['tier']-1
cw5=(W-72-4*8)/5; ih5=cw5*440/660
# ---------------- 1 ----------------
y=header('Fifteen builds, small to large','Every build is now put together from parts chosen separately: what stands in each place (a tower, a gate, a block wall, a pyramid, a boulder chute), whether it stands on a rock step, how neighbours are joined, what is on top. A column is a size; a run starts at the left. %d were made, %d passed the checks, %d of those were thrown out for being too like another.'%(g['tried'],g['passed'],g['same']))
for k in range(5): text(36+k*(cw5+8),y+2,TN[k],8.4,True,[GREEN,BLUE,GOLD,RED,INK][k])
y+=10; rowc=[0]*5
for b in BL:
    k=col_(b); r=rowc[k]; rowc[k]+=1; x=36+k*(cw5+8); yy=y+r*(ih5+50)
    image('out/p-%s.png'%b['id'],x,yy,cw5); a=O['levels']['amateur']['builds'][b['id']]; t=yy+ih5+9.5
    text(x,t,b['name'],7.8,True); text(x,t+9,'%d pieces · %d goblins'%(b['count'],b['goblins']),6.8,color=GREY)
    text(x,t+18,has(b),6.8,color=GREY)
    text(x,t+27,'Best way in: %s, %s down'%(b['weak']['kind'],pc(b['weak']['flat'])),6.8)
    text(x,t+36,'Amateur %.1f balls · Beginner %.1f'%(a['mean'],O['levels']['beginner']['builds'][b['id']]['mean']),6.8,True,BLUE)
c.show_page()
# ---------------- 2 ----------------
y=header('The new parts and rules','What you picked, and what each became in the prototype. The strip is the Ore Chute, one of the three set pieces: a ball on the timber block frees the boulder.')
for i,(f,cap) in enumerate(zip([1,3,4,5,6],['0.3 s. The ball has broken the block that held the boulder.','4.6 s. It has rolled off the shelf and down the slide.','5.4 s. Through the hut: a rolling boulder breaks timber and keeps 93% of its speed.','6.4 s. Into the keg between the hut and the tower.','8.6 s. All of it is down and all 8 goblins are out.'])):
    x=36+i*(cw5+8); image('out/q-roll%d.png'%f,x,y,cw5); yy=y+ih5+9
    for ln in wrap(cap,7,cw5): text(x,yy,ln,7); yy+=8.8
y2=y+ih5+44; c3=(W-72-36)/3
text(36,y2,'New parts',10,True)
ya=bullets(36,y2+13,['Rolling weights: a boulder on a rock shelf behind a timber block, with a slide down at its neighbours. It takes about 5 seconds to arrive.','Uneven ground: about a third of the places stand on a rock step 2.5 to 5.5 m high. Steps, shelves and slides are fixed rock.','Forms that are not towers: a gate (rock piers, a rock lintel on timber corbels), a wall of blocks in courses, a pyramid of crates or logs, and towers with one rock leg.','Timber strengths: rotten timber (pale green) breaks at any speed and under anything that lands on it; iron-bound timber (dark, banded) takes two hits.','A hung camp: a platform with goblins on it on ropes under a beam, as well as the bucket.'],8,c3)
text(36+c3+18,y2,'New rules',10,True)
yb=bullets(36+c3+18,y2+13,['Mix and match replaces the eight templates: one to four places in a row by tier, each a tower or another form; neighbouring towers are joined by a bridge, a ramp, a beam with a bucket or a camp hung from it, or stand apart with a keg between.','A keg stands between unjoined neighbours three times in four. Without it a build of separate forms could not pass: one ball only reached one of them.','Sameness: no two builds with the same parts joined the same way in the same order, no two of a tier with skylines within 10%, one boulder chute a tier, and no level skyline.','Tier 1 must be easy: its best way in brings down 70% and clears it at least once in two test balls.','Set pieces are laid out by hand and pass the same checks: the Ore Chute, the Keystone Gate, the Hanging Camp.'],8,c3)
st=g.get('stood',{}); text(36+2*(c3+18),y2,'What did not work',10,True)
yc=bullets(36+2*(c3+18),y2+13,['Not in: round logs and wedges (the prototype\'s engine handles those shapes badly), a counterweighted arm, a second row behind the first.','Two boulders behind one block would not hold; a chute has one.','A ball could not get at a corbel under the lintel until the corbels were made taller and stood proud of it.','%d of the %d builds made would not stand (%s) and %d were too weak. Builds with a gate and builds of three separate forms fail most.'%(g['why'].get('stand',0),g['tried'],', '.join('%d by a %s'%(v,k) for k,v in sorted(st.items(),key=lambda q:-q[1])[:3]),g['why'].get('weak',0)),'A boulder chute is drawn as a slab on a block; the game would make it a rock outcrop.'],8,c3)
c.show_page()
# ---------------- 3 ----------------
NB=O['levels']['amateur']['builds'][BL[0]['id']]['n']
y=header('A run that grows','Small, easy builds first; the bigger ones are the reason to keep going. In this model builds 1 to 3 of a run are tier 1, 4 to 6 tier 2, 7 to 9 tier 3, then tier 4, with a set piece as every fifth build from the 10th. %d runs of each build at each level.'%NB)
iw=290; hh=image('out/m5-a.png',36,y,iw); image('out/m5-b.png',36+iw+12,y,iw)
para(36+2*iw+26,y+8,'Left: the first build of a run from the mat, a tier-1 Hoist at 105 yd at the Amateur\'s size. Small builds are drawn 1.6 times bigger than the rest, so it is seven chunky pieces. Right: a set piece on the same pad, the Hanging Camp, 48 pieces.',8,W-36-(36+2*iw+26),GREY)
y+=hh+18
text(36,y,'Balls to clear a build, by size',10,True); text(W-36,y,'balls a build (cleared with one ball)',7.2,color=GREY,align='r'); y+=14
xs=[150,270,390,510,640]
for k in range(5): text(xs[k]+40,y,['Tier 1','Tier 2','Tier 3','Tier 4','Set pieces'][k],8.4,True,[GREEN,BLUE,GOLD,RED,INK][k],'c')
y+=5; line(36,y,W-36,y); y+=13
for i,l in enumerate(LV):
    text(36,y,LAB[l],9.5,True,LCOL[i])
    for k in range(5):
        t=O['tiers'][l][k]; text(xs[k]+40,y,'%.1f  (%s)'%(t['mean'],pc(t['one'])) if t else '-',9,align='c')
    y+=15
line(36,y-6,W-36,y-6); y+=10
text(36,y,'The ball bank on a run that grows',10,True); text(W-36,y,'builds cleared in a typical run (1 run in 10 below to 1 in 10 above) · share of runs that reach the big builds (build 10)',7.2,color=GREY,align='r'); y+=14
xb=[370,470,570,670]
for i,l in enumerate(LV): text(xb[i]+38,y,LAB[l],8.4,True,LCOL[i],'c')
y+=4; line(36,y,W-36,y); y+=11
REC=REC_
SHOW={0:'Start with 6; a clear +2, a one-ball clear +3 (your first pick)',1:'6; a clear +2',5:'6; a clear +2, a one-ball clear +3; never more than 8 in hand',6:'8; a clear +2, a one-ball clear +3; from the 6th build a clear +1'}
for r,(nm,rule) in enumerate(O['bankRules']):
    if r not in SHOW: continue
    nm=SHOW[r]; rec=(r==REC)
    if rec: rect(34,y-8.5,W-68,20,fill=(0.93,0.96,0.90))
    text(36,y,nm,8,rec); 
    if rec: text(36,y+8.5,'the best of these so far',6.6,True,GREEN)
    for i,l in enumerate(LV):
        b=O['bank'][l][r]; text(xb[i]+38,y,'%d  (%d to %d)'%(b['p50'],b['p10'],b['p90']),8,rec,align='c'); text(xb[i]+38,y+8.5,'%s reach build 10'%pc(b['reach10']),6.4,color=GREY,align='c')
    y+=20
line(36,y-7,W-36,y-7); y+=6
bullets(36,y+4,NOTES,8.2,W-72)
c.show_page(); surf.finish(); print('wrote',OUT)
