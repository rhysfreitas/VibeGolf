# Knock-down game, the Cliffside mine: grey-box book 3 (powder kegs, ropes, goblins, twelve generated builds, the balance). White landscape pages.
# Run after gen.mjs (both halves, pick 0, pick 1, pick merge), meta.mjs, odds.mjs (both halves, then merge), tumble.mjs and shoot.mjs (see README).
import json, math, os, cairocffi as cairo
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W,H=792,612; OUT='out/Knock-down-Cliffside-mine-grey-box-book-3.pdf'
O=json.load(open('odds.json')); B=json.load(open('builds.json'))
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83)
RED=(0.75,0.22,0.16); BLUE=(0.17,0.39,0.69); GOLD=(0.80,0.62,0.15); GREEN=(0.25,0.56,0.33)
LV=['beginner','amateur','pro','tour']; LCOL=[GREEN,BLUE,GOLD,RED]; LAB=dict(beginner='Beginner',amateur='Amateur',pro='Pro',tour='Tour')
FOOT='VibeGolf · knock-down game (no name yet) · the Cliffside mine · grey-box book 3 · 17 December 2026'
BOOK2=dict(beginner=4.6,amateur=4.0,pro=3.7,tour=3.1)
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

# ---------------- 1: the twelve ----------------
g=B['gen']
y=header('Twelve builds from the generator','Eight templates, each turned into a build by a seed (tower heights, spacing, where the bridges rest, what stands on it). %d were made and %d passed three checks at the Amateur\'s size: it stands when left alone; one ball on its best way in brings down 60%% of it and 70%% of its goblins; and that ball sometimes clears it outright. These are twelve of them. Piece sizes are book 2\'s.'%(g['tried'],g['passed']))
cw=(W-72-30)/4; ih=cw*440/660
for i,b in enumerate(BL):
    x=36+(i%4)*(cw+10); yy=y+(i//4)*(ih+47)
    image('out/p-%s.png'%b['id'],x,yy,cw); badge(x+11,yy+11,i+1)
    a=O['levels']['amateur']['builds'][b['id']]; t=yy+ih+10
    text(x,t,b['name'],9,True); text(x+cw,t,'%d pieces · %d goblins'%(b['count'],b['goblins']),7.2,color=GREY,align='r')
    text(x,t+9.6,mats(b),7.4,color=GREY)
    w=b['weak']; text(x,t+19.2,'Best way in: %s · %s down · clears %d of %d'%(w['kind'],pc(w['flat']),w['all'],w['n']),7.2)
    text(x,t+28.8,'Amateur %.1f balls'%a['mean'],7.4,True,BLUE); text(x+cw,t+28.8,'%d of %d ways in work'%(b['good'],len(b['ways'])),7.2,color=GREY,align='r')
c.show_page()

# ---------------- 2: the keg and the rope ----------------
kg=B['keg']; rp=B['rope']
y=header('The powder keg and the rope','Two new pieces. Each is a second way in: a small thing to hit with a big effect. Both are in the prototype\'s tumble and in every number in this book.')
def strip(y,name,frames,caps):
    for i,(f,cap) in enumerate(zip(frames,caps)):
        x=36+i*(cw+10); image('out/q-%s%d.png'%(name,f),x,y,cw); yy=y+ih+10
        for ln in wrap(cap,7.6,cw): text(x,yy,ln,7.6); yy+=9.6
    return y+ih+40
kegs=sum(b['has']['keg'] for b in BL); kb=sum(1 for b in BL if b['has']['keg']); kgood=sum(1 for b in BL if any(w['m']=='keg' and w['flat']>=0.6 for w in b['ways'])); kbest=sum(1 for b in BL if b['weak']['kind']=='a keg')
y2=strip(y,'keg',[1,2,3,6],['0 s. The ball meets the keg under the first span of the Viaduct.','0.1 s. Its blast has taken the legs either side; the next keg, 17.5 m away, is going.','0.3 s. The third keg. Every leg next to a keg is gone.','2.6 s. 95% of it is down and all 7 goblins are out.'])
c3=(W-72-36)/3
text(36,y2,'What sets a keg off',10,True); bullets(36,y2+13,['The ball meeting it, at any speed.','Anything heavy landing on it at %.1f m/s (15 mph) or more: a falling deck, a bucket.'%6.5,'Another keg going off within %.0f m, %.2f s later.'%(kg['rc']*K,kg['fuse'])],8.4,c3)
text(36+c3+18,y2,'What it does',10,True); bullets(36+c3+18,y2+13,['Breaks every timber piece and crate within %.0f m, and puts out every goblin there.'%(kg['rb']*K),'Throws everything within %.0f m outward at up to %d m/s. Rock moves a third as far.'%(kg['rp']*K,kg['kick']),'Cuts any rope within %.0f m.'%(kg['rb']*K)],8.4,c3)
text(36+2*(c3+18),y2,'Where it stands',10,True); bullets(36+2*(c3+18),y2+13,['On the ground between two towers, so it takes the inside leg of both.','Under a hung bucket; on the first floor of a Stamp Mill tower; under the spans of a Viaduct.','In these twelve: %d kegs in %d builds. A keg is a way in that works in %d of them and the best way in for %d.'%(kegs,kb,kgood,kbest)],8.4,c3)
y3=y2+98
y4=strip(y3,'rope',[1,3,4,6],['0.25 s. The ball has gone through the Gantry\'s rope. The bucket is falling.','1.95 s. It has gone through the hut\'s roof and set off the keg inside.','4.5 s. Both towers have lost their inside legs and are going over.','8.6 s. 94% of it is down and all 5 goblins are out.'])
text(36,y4,'What cuts a rope',10,True); bullets(36,y4+13,['The ball passing within %.1f m of the rope, or striking the bucket.'%(rp['near']*K+B['rules']['ball']['r']*K),'A keg\'s blast.','The beam it hangs from breaking, or dropping %.1f m.'%(rp['slack']*K)],8.4,c3)
text(36+c3+18,y4,'What the bucket does',10,True); bullets(36+c3+18,y4+13,['Hangs still until then. It does not swing (my simplification).','Falls, breaks the timber it lands on and keeps %d%% of its speed, so it goes through a roof and the floors under it.'%(rp['keep']*100),'Sets off a keg it lands on. A goblin under it is out.'],8.4,c3)
text(36+2*(c3+18),y4,'How it tested',10,True); bullets(36+2*(c3+18),y4+13,['12 balls through each of the four ropes in these builds: all 48 cleared the build.','With no keg under it the bucket only took the hut (17 to 32% of the build), so the generator always stands a keg under a bucket.','No build has the rope as its single best way in: a leg or the keg does as much.'],8.4,c3)
c.show_page()

NB=O['levels']['amateur']['builds'][BL[0]['id']]['n']
# ---------------- 3: the levels ----------------
y=header('Balance: the four levels','The aim: every level takes about 2.5 balls a build for its own player, the Beginner a little under. Book 2 had 4.6, 4.0, 3.7 and 3.1, with the Beginner the hardest. %d builds a level here (%d of each of the twelve), each on one pad.'%(NB*len(BL),NB))
# the same build from the mat at each level
lb=[json.load(open('out/lv-%s.json'%l)) for l in LV]; pad=[p for p in lb[1]['pads'] if p['id']=='landing'][0]
x0,x1=pad['left'][0]-0.02,pad['right'][0]+0.02; y0=min(l['box'][1][1] for l in lb)-0.04; y1=pad['front'][1]+0.03
for i,l in enumerate(LV):
    im=Image.open('out/lv-%s.png'%l); w_,h_=im.size; im.crop((int(x0*w_),int(max(0,y0)*h_),int(x1*w_),int(y1*h_))).save('out/lvc-%s.png'%l)
    x=36+i*(cw+10); hh=image('out/lvc-%s.png'%l,x,y,cw); L=LVL[l]; s=O['levels'][l]['builds']['pair2']['scale']
    text(x,y+hh+11,LAB[l],9.5,True,LCOL[i]); text(x+cw,y+hh+11,'build x%.2f · ball x%.2f'%(s,L['r']),7.6,color=GREY,align='r')
text(36,y+hh+23,'The same Twin Hoists on the Landing (125 yd) from the mat at each level.',7.6,color=GREY)
y+=hh+42
CX=[36,140,215,300,395,485,562,636,756]
cols_=[('Level',CX[0],'l'),('Build size',CX[1],'c'),('Ball size',CX[2],'c'),('Kept through timber',CX[3],'c'),('Goblins run at',CX[4],'c'),('Balls a build',CX[5],'c'),('One-ball clears',CX[6],'c'),('First ball touches',CX[7],'c'),('Easiest to hardest',CX[8],'r')]
for t,x,al in cols_: text(x,y,t,7.4,True,GREY,al)
text(CX[1],y+9,'(no wider than the pad)',6.4,color=GREY,align='c'); text(CX[5],y+9,'book 2  →  now',6.4,color=GREY,align='c'); text(CX[4],y+9,'this much down',6.4,color=GREY,align='c'); text(CX[3],y+9,'the ball\'s speed',6.4,color=GREY,align='c'); text(CX[8],y+9,'build, in balls',6.4,color=GREY,align='r')
line(36,y+13,W-36,y+13); y+=27
for i,l in enumerate(LV):
    L=LVL[l]; o=O['levels'][l]; ms=[v['mean'] for v in o['builds'].values()]; sc=[v['scale'] for v in o['builds'].values()]
    text(36,y,LAB[l],10,True,LCOL[i]); text(CX[1],y,('x%.2f'%L['s']) if min(sc)>=L['s']-0.01 else 'x%.2f to x%.2f'%(min(sc),max(sc)),9,align='c'); text(CX[2],y,'x%.2f'%L['r'],9,align='c'); text(CX[3],y,pc(L['keep']),9,align='c'); text(CX[4],y,pc(L['flat']),9,align='c')
    text(CX[5],y,'%.1f  →  %.1f'%(BOOK2[l],o['mean']),10,True,align='c'); text(CX[6],y,pc(o['one']),9,align='c'); text(CX[7],y,pc(o['touch']),9,align='c'); text(CX[8],y,'%.1f to %.1f'%(min(ms),max(ms)),9,align='r'); y+=17
line(36,y-7,W-36,y-7); y+=8
# the chart: balls a build, every build at every level
gx,gy,gw,gh=64,y+4,W-36-64-250,118; lo,hi=1,4.5
text(36,y-2,'Balls to clear each build',9.5,True)
for v in [1,2,3,4]:
    yy=gy+gh-(v-lo)/(hi-lo)*gh; line(gx,yy,gx+gw,yy,LIGHT,0.4); text(gx-6,yy+3,str(v),7.2,color=GREY,align='r')
yy=gy+gh-(2.5-lo)/(hi-lo)*gh; c.set_dash([3,3]); line(gx,yy,gx+gw,yy,GREY,0.7); c.set_dash([]); text(gx+gw+3,yy+2.5,'2.5',7,color=GREY)
for j,b in enumerate(BL):
    xx=gx+(j+0.5)*gw/len(BL); text(xx,gy+gh+10,str(j+1),7.4,True,align='c')
    for i,l in enumerate(LV):
        v=min(hi,O['levels'][l]['builds'][b['id']]['mean']); col(LCOL[i]); c.arc(xx+(i-1.5)*5.2,gy+gh-(v-lo)/(hi-lo)*gh,2.6,0,7); c.fill()
text(gx+gw/2,gy+gh+21,'the builds, numbered as on page 1',7,color=GREY,align='c')
for i,l in enumerate(LV): col(LCOL[i]); c.arc(gx+170+i*58,y-4.6,2.6,0,7); c.fill(); text(gx+176+i*58,y-2,LAB[l],7.2)
nx=gx+gw+26; text(nx,y-2,'What I found',9.5,True)
bullets(nx,y+12,['Size alone could not do it. A Beginner\'s build can only grow as far as the 72 m pad lets it (the Viaduct only x1.05), so the Beginner also gets a ball twice the size that goes through three or four pieces.',
  'For Pro and Tour I shrank the builds less than I could have (a Tour build at x0.5 is still about a fifth of the screen\'s height) and made the ball smaller and weaker instead.',
  'The builds differ more than the levels do: %.1f to %.1f balls. The Stamp Mills are hard at every level. The Powder Store and the Stair are easy for an Amateur and hard for a Tour player, whose ball goes through less.'%(min(v['mean'] for l in LV for v in O['levels'][l]['builds'].values()),max(v['mean'] for l in LV for v in O['levels'][l]['builds'].values()))],8,250-26)
c.show_page()

# ---------------- 4: the rules, the bank, the race ----------------
y=header('Balance: the rules, the ball bank and the race','What changed in the tumble since book 2, and what the new numbers do to the two game modes you picked.')
text(36,y+2,'Rules that changed',10.5,True); yy=y+17
for a,b_,why in [('A goblin that is out','stayed on the pad until the next ball  →  pops at once','They were holding up what was falling: a bucket stopped dead on a goblin\'s head.'),
  ('Powder kegs and ropes','none  →  page 2','The second ways in you asked for.'),
  ('The ball\'s size and what it goes through','the same at every level  →  set by level (page 3)','Building size could not balance the levels alone.'),
  ('"Flattened" (the goblins left run)','80% down  →  70% Beginner, 80% Amateur, 85% Pro and Tour','A Beginner should not be left chasing one goblin in the wreckage.'),
  ('A build must pass','2 checks  →  3: its best way in clears it outright at least once in two test balls','It drops builds with no real weak spot. The Row could not pass.')]:
    text(36,yy,a,8.4,True); text(256,yy,b_,8.4)
    yy=para(256,yy+10.5,why,7.6,W-36-256,GREY)+4
line(36,yy,W-36,yy); yy+=14
text(36,yy,'The endless run: how long a ball bank lasts',10.5,True); text(W-36,yy,'builds cleared in a typical run (1 run in 10 below  to  1 in 10 above); swings in a typical run',7.2,color=GREY,align='r'); yy+=15
xs=[350,460,570,680]
for i,l in enumerate(LV): text(xs[i]+38,yy,LAB[l],8.4,True,LCOL[i],'c')
yy+=4; line(36,yy,W-36,yy); yy+=12
def cell(b): return ('%d  (%d to %d)'%(b['p50'],b['p10'],b['p90']), '%d swings'%b['swings'] + (' · %s never end'%pc(b['endless']) if b['endless']>=0.01 else ''))
REC=O.get('rec',None); T6='from the 6th build a clear gives one ball fewer'
NAMES=[('Start with 6; a clear +2, a one-ball clear +3','your pick'),('6; a clear +2',''),('5; a clear +2',''),('6; a clear +2, a one-ball clear +3','never more than 8 in hand'),('6; a clear +2','never more than 6 in hand'),('6; a clear +2, a one-ball clear +3',T6),('6; a clear +2',T6),('8; a clear +2',T6),('8; a clear +2, a one-ball clear +3',T6+'  ·  my suggestion')]
for r,(nm,rule) in enumerate(O['bankRules']):
    rec=(r==REC)
    if rec: rect(34,yy-9.5,W-68,22,fill=(0.93,0.96,0.90))
    n1,n2=NAMES[r]; text(36,yy,n1,8.2,rec); text(36,yy+9,n2,6.8,rec,GREEN if rec else GREY)
    for i,l in enumerate(LV):
        a,b_=cell(O['bank'][l][r]); text(xs[i]+38,yy,a,8.2,rec,align='c'); text(xs[i]+38,yy+9,b_,6.6,color=GREY,align='c')
    yy+=22
line(36,yy-8,W-36,yy-8); yy+=8
text(36,yy,'The race',10.5,True); yy+=14
R3,R5=O['race']['3'],O['race']['5']; M3,M5=O['matchups']['3'],O['matchups']['5']
half=(W-72-24)/2
for k,(nm,RR,MM) in enumerate([('First to clear 3 builds (your pick)',R3,M3),('First to clear 5 builds',R5,M5)]):
    x=36+k*(half+24); text(x,yy,nm,9,True)
    text(x,yy+12,'Swings to finish, typical (1 in 10 quicker to 1 in 10 slower):',7.6,color=GREY)
    for i,l in enumerate(LV): text(x+(i%2)*150,yy+24+(i//2)*11,'%s %d (%d to %d)'%(LAB[l],RR[l]['p50'],RR[l]['p10'],RR[l]['p90']),7.8,True,LCOL[i])
    para(x,yy+50,'Each on their own level: an Amateur beats a Pro %s of the time and loses %s; a Beginner beats a Tour player %s and loses %s; two Amateurs tie %s.'%(pc(MM['amateur v pro'][0]),pc(1-MM['amateur v pro'][0]-MM['amateur v pro'][1]),pc(MM['beginner v tour'][0]),pc(1-MM['beginner v tour'][0]-MM['beginner v tour'][1]),pc(MM['amateur v amateur'][1])),7.6,half)
c.show_page()

A_=O['levels']['amateur']['builds']; bypad={}
for b in BL: bypad.setdefault(b['pad'],[]).append(A_[b['id']]['mean'])
PM={p['id']:(p['yd'],sum(bypad[p['id']])/len(bypad[p['id']])) for p in B['pads']}
mills=[b['id'] for b in BL if b['tpl']=='mill']; mm=lambda l:(min(O['levels'][l]['builds'][m]['mean'] for m in mills),max(O['levels'][l]['builds'][m]['mean'] for m in mills))
M3=O['matchups']['3']; M5=O['matchups']['5']
OPEN=['The Stamp Mills are the hard builds: %.1f to %.1f balls for an Amateur, %.1f to %.1f for a Pro. The rock base is why. I moved their goblins out from between the pillars; they are still about a ball harder.'%(mm('amateur')+mm('pro')),
  'Because the Beginner is a little easier on purpose, a Beginner beats a Tour player in a race to 3 %s of the time (to 5, %s).'%(pc(M3['beginner v tour'][0]),pc(M5['beginner v tour'][0])),
  'By pad, for the Amateur: %s. Each build was only tested on one pad, so part of that is the build.'%', '.join('%d yd %.1f balls'%PM[p['id']] for p in B['pads']),
  'A tall tower that loses a leg to a blast takes up to 6 seconds to come down (the Gantry on page 2).',
  'Only 3 of the 12 builds have a rope.',
  'The levels\' scatter is still Cannon Duel\'s assumption, not measured from play. Nothing has been run on a phone.']
QUESTIONS=['The keg: is a 10 m blast that sets off the next keg within 19 m the right strength, or too much?',
  'The rope: is a still bucket that always hangs over a keg right, or should it swing, or hang over other things too?',
  'The levels: are you happy that the Beginner gets a ball twice the size, and that a Tour build is half the Amateur\'s size with a weaker ball?',
  'Difficulty: about 2.5 balls a build now (4 in book 2). Right, or should a build take longer?',
  'The ball bank: my suggestion on page 4 (start with 8, tighter from the 6th build) or your first pick?',
  'The race: first to 3 is now about 7 swings. Stay at 3, or go to 5 (about 13 swings, the length 3 was before)?',
  'The Stamp Mills: keep them as the hard builds, or soften the rock (lower pillars, or rock that cracks after two hits)?',
  'Still open from book 2: how fast the fall should be, whether the camera glides in to watch it, and showing the next build going up.']
QH=33
# ---------------- 5: the mat, and what is left ----------------
y=header('From the mat, and what is still open','Two of the twelve at the Amateur\'s size with the goblins on them: the Powder Store at 105 yd and the Double Gantry at 168. In the game one build stands at a time.')
iw=470; hh=image('out/m-tee.png',36,y,iw)
x=36+iw+18; mw=W-36-x
text(x,y+8,'Not right yet',10.5,True)
yy=bullets(x,y+22,OPEN,8.2,mw)
text(36,y+hh+18,'Questions for you',10.5,True)
qw=(W-72-24)/2; qy=y+hh+32
for i,q in enumerate(QUESTIONS):
    xx=36+(i%2)*(qw+24); yq=qy+(i//2)*QH
    badge(xx+7,yq-3,i+1,6.5,BLUE); para(xx+20,yq,q,8.2,qw-20)
gy_=qy+((len(QUESTIONS)+1)//2)*QH+2; gw_=135
for i,nm in enumerate(['g-close1','g-close2']): image('out/%s.png'%nm,36+i*(gw_+10),gy_,gw_)
text(36+2*(gw_+10)+4,gy_+12,'The goblins, close up',9.5,True); para(36+2*(gw_+10)+4,gy_+25,'Your pick over the knockers. Grey-box figures: green, long ears and nose, a lamp helmet and a pick. One that is out pops at once.',8,260,GREY)
c.show_page(); surf.finish(); print('wrote',OUT)
