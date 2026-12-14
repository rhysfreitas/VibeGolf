# Cannon Duel, the hill forts (Classic): grey-box book 1 (white landscape pages).
# Run after odds.mjs, geom.mjs and shoot.mjs (see README). Needs cairocffi.
import json, math, os, cairocffi as cairo
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W,H=792,612; OUT='out/Cannon-Duel-hill-forts-grey-box-book-1.pdf'
O=json.load(open('odds.json')); G=json.load(open('geom.json')); FL=json.load(open('out/fort.json'))
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83); PALE=(0.94,0.94,0.95)
RED=(0.71,0.20,0.16); BLUE=(0.17,0.39,0.69); GOLD=(0.80,0.62,0.15); STONE=(0.72,0.69,0.62); GRASS=(0.62,0.76,0.52)
LV=['beginner','amateur','pro','tour']; LCOL=[(0.25,0.56,0.33),BLUE,GOLD,RED]
YD=0.9144; P=O['pieces']; A=O['levels']['amateur']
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
def line(x1,y1,x2,y2,color=LIGHT,lw=0.5,dash=None):
    col(color); c.set_line_width(lw); c.set_dash(dash or []); c.move_to(x1,y1); c.line_to(x2,y2); c.stroke(); c.set_dash([])
def rect(x,y,w,h,fill=None,stroke=None,lw=0.6):
    c.rectangle(x,y,w,h)
    if fill: col(fill); c.fill_preserve() if stroke else c.fill()
    if stroke: col(stroke); c.set_line_width(lw); c.stroke()
def image(path,x,y,w):
    im=cairo.ImageSurface.create_from_png(path); s=w/im.get_width(); h=im.get_height()*s
    c.save(); c.translate(x,y); c.scale(s,s); c.set_source_surface(im,0,0); c.paint(); c.restore()
    rect(x,y,w,h,stroke=LIGHT); return h
def header(t,sub):
    PAGE[0]+=1; text(36,40,t,17,True); y=56
    for ln in wrap(sub,9.2,W-72): text(36,y,ln,9.2,color=GREY); y+=12
    line(36,y-4,W-36,y-4,LIGHT,0.8)
    text(36,H-22,'VibeGolf · Cannon Duel · the hill forts (Classic) · grey-box book 1 · 13 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def cols3(y,items,cw=228,sz=8.6):
    for i,(t,b) in enumerate(items):
        x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,sz,cw)
def badge(x,y,n,r=7.5,fill=INK):
    col((1,1,1)); c.arc(x,y,r+1.2,0,7); c.fill(); col(fill); c.arc(x,y,r,0,7); c.fill(); text(x,y+r*0.42,str(n),r*1.15,True,(1,1,1),'c')
pc=lambda v:'%d%%'%round(v*100)
NUM={p['id']:i+1 for i,p in enumerate(P)}

# ---------------- 1: the view ----------------
header('Cannon Duel, the hill forts: the view from your battery','A mock-up of the Classic game: the same fort each side and a plain cannonball. Nothing in the game has changed.')
h=image('out/tee.png',36,80,720)
cols3(80+h+20,[('Two forts, one valley','You hit from the gun deck of your own fort (blue), between two cannons, your towers either side and bunting overhead. Across the valley, 118 to 166 yd out, stands their fort (red) on its hill: two bastions and a gatehouse low in front, two towers behind, the keep on top.'),
 ('Your ball is the cannonball','Your gun fires as you swing and the ball flies as a cannonball with a smoke trail. Fly it into any standing piece of their fort and that piece comes down. It is hit in the air, like the Shooting Gallery: no landing needed.'),
 ('They are shooting back','In real time. The red trail is their ball on its way to your east tower; the puff on their keep is the gun that fired it. Each of their hits brings down a piece of your fort. First to knock out the other side\'s cannon wins.')])
c.show_page()

# ---------------- 2: their fort, piece by piece ----------------
header('Their fort, piece by piece','Seven things to knock down. The six stone pieces can go in any order; the cannon is inside the keep and only shows once all six are down.')
IW=470; ih=image('out/fort.png',36,80,IW)
for f in FL:
    if f['id']=='cannon': continue
    badge(36+f['mid'][0]*IW,80+f['mid'][1]*ih-(10 if f['id'] in('keep','wt','et') else 2),NUM[f['id']],7.5,RED)
kp=[f for f in FL if f['id']=='keep'][0]; badge(36+kp['mid'][0]*IW+17,80+kp['mid'][1]*ih+16,7,6.5,INK)
text(36,80+ih+13,'Their fort from the valley (closer than your view). 7, the cannon, fires through the port in the keep until the keep falls.',7.6,color=GREY)
# table
x0=524; y=92; text(x0,y,'Sizes for an Amateur',10.5,True); y+=15
heads=[('',0),('Piece',16),('Yards',88),('Up',116),('Size, m',150),('Club',196),('Hit',222)]
for t,dx in heads: text(x0+dx,y,t,7.4,True,GREY)
y+=4; line(x0,y,W-36,y); y+=12
for i,p in enumerate(P):
    badge(x0+6,y-3,i+1,5.6,INK if p['id']=='cannon' else RED)
    text(x0+16,y,p['name'],8.4,True); text(x0+88,y,'%d'%p['yd'],8.4); text(x0+116,y,'%+.0f m'%p['y'],8.4)
    text(x0+150,y,'%d x %d'%(p['w'],p['h']),8.4); text(x0+196,y,A['clubs'][i],8.4)
    text(x0+222,y,pc(A['cannon'] if p['id']=='cannon' else A['lastOne'][i]),8.4,True)
    y+=15
y+=2; y=para(x0,y,'Up: the middle of the piece above your mat. Club: the one the game\'s amateur needs. Hit: an Amateur aiming at that piece when it is the only one left (while others stand, a miss often finds a neighbour).',7.4,232,GREY)
y+=8; text(x0,y,'Sized for each player',10.5,True); y+=14
for i,k in enumerate(LV):
    L=O['levels'][k]; text(x0,y,L['label'],8.4,True,LCOL[i]); text(x0+62,y,'x%.2f'%L['s'],8.4); text(x0+100,y,'bastion %d m wide, tower %d m tall'%(round(20*L['s']),round(24*L['s'])),8.4); y+=13
y=para(x0,y+2,'The fort you shoot at is drawn at your size, on the same spots, as the Derby\'s rings were. Your opponent sees theirs at their size.',7.4,232,GREY)
y+=6; base=y+62; line(x0,base,x0+232,base,GREY,0.6)
for i,k in enumerate(LV):
    L=O['levels'][k]; s_=L['s']*1.55; cx=x0+30+i*58
    rect(cx-10*s_,base-12*s_,20*s_,12*s_,fill=STONE,stroke=LCOL[i],lw=0.8); rect(cx+11*s_,base-24*s_,7*s_,24*s_,fill=STONE,stroke=LCOL[i],lw=0.8)
    text(cx+4,base+10,L['label'],7.2,True,LCOL[i],'c')
text(x0,base+24,'A bastion and a tower at each level, to one scale.',7.4,color=GREY)
# what is scenery
yy=80+ih+34; text(36,yy,'What counts and what does not',10.5,True)
para(36,yy+14,'The six pieces each carry a red banner; a standing piece shields what is behind it only where it actually stands in the way (a high ball to the keep clears the gatehouse by 10 m or more). The low curtain walls between them are scenery: a ball into one does nothing. A fallen piece is a heap of rubble with its dust hanging over it, and the corner map marks it off.',8.6,470)
c.show_page()

# ---------------- 3: the numbers: plan and profile ----------------
header('From above and from the side, with the numbers','Drawn from the same data the picture and the odds use. Metres on the grid, yards on the labels.')
# plan: x across (-70..70 m), distance down the page? Put the tee at the left, downrange to the right.
PX0,PY0,PW,PH=36,84,720,214; D0,D1=-14,176; XS=PH/2/66
sx=lambda d:PX0+(d-D0)/(D1-D0)*PW; sy=lambda x:PY0+PH/2+x*XS
rect(PX0,PY0,PW,PH,fill=(0.93,0.96,0.90)); c.save(); c.rectangle(PX0,PY0,PW,PH); c.clip()
GR=G['grid']
for i,row in enumerate(GR['rows']):
    for j,hh in enumerate(row):
        t=max(0,min(1,(hh+24)/38)); col((0.93-0.25*t,0.96-0.16*t,0.90-0.27*t)); x_=GR['x0']+i*GR['step']; d_=GR['d0']+j*GR['step']
        c.rectangle(sx(d_)-0.1,sy(x_)-0.1,GR['step']/(D1-D0)*PW+0.3,GR['step']*XS+0.3); c.fill()
col((0.45,0.66,0.84)); c.set_line_width(7)
for i,(x,d) in enumerate(G['river']): (c.move_to if i==0 else c.line_to)(sx(d),sy(x))
c.stroke()
for yd in (100,125,150,175):
    r=(yd*YD)/(D1-D0)*PW; col(GREY,0.55); c.set_line_width(0.5); c.set_dash([3,3]); c.arc(sx(0),sy(0),r,-0.5,0.5); c.stroke(); c.set_dash([])
c.restore()
for yd in (100,125,150,175): text(sx(yd*YD*math.cos(0.5))+2,sy(-yd*YD*math.sin(0.5)*PW/(D1-D0)/XS)-(0),'',6)
for yd in (100,125,150,175): text(sx(yd*YD)+3,PY0+PH-4,'%d yd'%yd,6.8,color=GREY)
# your battery
rect(sx(-9),sy(-27),sx(4.2)-sx(-9),sy(27)-sy(-27),fill=(0.80,0.84,0.93),stroke=BLUE)
for s in (-1,1): col(BLUE); c.arc(sx(9),sy(s*14.5),4.6*XS,0,7); c.fill()
col(INK); c.arc(sx(0),sy(0),2.2,0,7); c.fill(); text(sx(-9),sy(-27)-4,'Your gun deck and two towers',7.4,True,BLUE)
text(sx(42),sy(52),'the valley, 24 m down',7.2,color=GREY); text(sx(74),sy(-58),'the river',7.2,color=(0.25,0.45,0.65))
for i,p in enumerate(P):
    if p['id']=='cannon': continue
    x,y_,w,h_=sx(p['d']-p['dp']/2),sy(p['x']-p['w']/2),p['dp']/(D1-D0)*PW,p['w']*XS
    rect(x,y_,w,h_,fill=STONE,stroke=RED,lw=0.9); badge(x+w/2,y_+h_/2,i+1,5.4,RED)
kp=P[5]; badge(sx(kp['d'])+13,sy(0),7,4.8,INK)
for i,p in enumerate(P[:6]):
    line(sx(0),sy(0),sx(p['d']-p['dp']/2),sy(p['x']),(0.3,0.3,0.3),0.35,[2,2])
text(PX0+6,PY0+12,'From above',9.5,True)
# profile
QX0,QY0,QW,QH=36,318,720,186; Y0,Y1=-30,38
qx=lambda d:QX0+(d-D0)/(D1-D0)*QW; qy=lambda y:QY0+QH-(y-Y0)/(Y1-Y0)*QH
rect(QX0,QY0,QW,QH,fill=(0.97,0.98,1.0)); c.save(); c.rectangle(QX0,QY0,QW,QH); c.clip()
for yy_ in (-20,-10,0,10,20,30): line(QX0,qy(yy_),QX0+QW,qy(yy_),LIGHT,0.35 if yy_ else 0.7)
col(GRASS); c.move_to(qx(D0),qy(Y0))
for d,y_ in G['prof']:
    if D0<=d<=D1: c.line_to(qx(d),qy(y_))
c.line_to(qx(D1),qy(Y0)); c.close_path(); c.fill()
# pieces along the centre line drawn solid; the wings (off the line) hatched lighter
for i,p in enumerate(P):
    if p['id']=='cannon': continue
    on=abs(p['x'])<1; x=qx(p['d']-p['dp']/2); w=p['dp']/(D1-D0)*QW; y_=qy(p['gy']+p['h']); h_=qy(p['gy'])-y_
    rect(x,y_,w,h_,fill=STONE if on else (0.86,0.84,0.79),stroke=RED,lw=0.9 if on else 0.5)
cn=P[6]; rect(qx(cn['d']-cn['dp']/2),qy(cn['gy']+cn['h']),cn['dp']/(D1-D0)*QW,qy(cn['gy'])-qy(cn['gy']+cn['h']),fill=(0.35,0.36,0.4))
# flights
FC={'wb':(0.25,0.56,0.33),'gate':BLUE,'eb':(0.25,0.56,0.33),'wt':GOLD,'et':GOLD,'keep':RED}
for pid in ('gate','wt','keep'):
    pts=O['paths'][pid]; col(FC[pid]); c.set_line_width(1.1)
    for i,(d,y_) in enumerate(pts): (c.move_to if i==0 else c.line_to)(qx(d),qy(y_))
    c.stroke()
c.restore()
for i,p in enumerate(P):
    if p['id']=='cannon': continue
    badge(qx(p['d'])+(4 if p['id'] in('eb','et') else -4 if p['id'] in ('wb','wt') else 0),qy(p['gy']+p['h'])-9-(0 if abs(p['x'])<1 else 0),i+1,5.2,RED)
badge(qx(cn['d'])+12,qy(cn['gy']+cn['h']/2),7,4.6,INK)
for yy_ in (-20,0,20): text(QX0+3,qy(yy_)-2,'%+d m'%yy_ if yy_ else 'your mat',6.6,color=GREY)
for yd in (25,50,75,100,125,150,175): line(qx(yd*YD),QY0+QH,qx(yd*YD),QY0+QH+3,GREY,0.5); text(qx(yd*YD),QY0+QH+11,'%d yd'%yd,6.8,color=GREY,align='c')
text(QX0+6,QY0+12,'From the side (down the middle; the wings in paler stone)',9.5,True)
g=[i for i,p in enumerate(P) if p['id']=='gate'][0]; w_=[i for i,p in enumerate(P) if p['id']=='wt'][0]; k_=5
lx=QX0+6; rect(lx-2,QY0+17,372,13,fill=(0.97,0.98,1.0)); text(lx,QY0+26,'Flights of the game\'s amateur:',7.6,color=GREY)
for j,(pid,i) in enumerate((('gate',g),('wt',w_),('keep',k_))):
    xx=lx+122+j*84; line(xx,QY0+23,xx+12,QY0+23,FC[pid],1.4); text(xx+15,QY0+26,'%s, %s'%(P[i]['name'],A['clubs'][i]),7.6)
y=QY0+QH+28
para(36,y,'The low pieces are wedge and 9 iron shots that drop onto them; the towers a 7 iron; the keep and the gun a 5 iron that arrives about 20 m up. Your deck is about 5 m below the foot of their towers and 12 m below the foot of the keep. Tee camera as usual for these scenes: 5.2 m back, 1.6 m up, a 46 degree lens, pitched up 0.07.',8.4,720,GREY)
c.show_page()

# ---------------- 4: how a duel plays ----------------
header('How a duel plays','Real time, pure offence: both sides fire whenever ready. Online, or against the computer on a steady clock.')
iw=352; h1=image('out/mid.png',36,80,iw); h2=image('out/late.png',36+iw+16,80,iw)
text(36,80+h1+12,'Mid duel: three of theirs down, your west tower gone.',8.4,True); text(36+iw+16,80+h2+12,'The last shot: all six down, their cannon in the open.',8.4,True)
# status strip mock
def strip(x,y,label,colr,down,gun_open):
    text(x,y+8,label,7.6,True,colr); xx=x+38
    for i in range(6):
        if i in down: rect(xx,y,11,10,stroke=LIGHT,lw=0.8); line(xx+2,y+8,xx+9,y+2,LIGHT,0.8)
        else: rect(xx,y,11,10,fill=colr)
        xx+=14
    col(colr if gun_open else LIGHT); c.arc(xx+6,y+5,5,0,7); c.fill() if gun_open else c.stroke()
y=80+h1+30; text(36,y,'Keeping track of both forts',10.5,True)
para(36,y+14,'Your own fort is behind you, so two things tell you how you stand: your two towers in the frame are the first of your pieces to fall, and a small strip (drawn here, top centre in the game) shows both forts, six squares and the gun each.',8.6,330)
rect(392,y+4,150,40,fill=(0.98,0.98,0.98),stroke=LIGHT); strip(400,y+10,'Them',RED,{1,3,2},False); strip(400,y+26,'You',BLUE,{3},False)
rect(566,y+4,150,40,fill=(0.98,0.98,0.98),stroke=LIGHT); strip(574,y+10,'Them',RED,{0,1,2,3,4,5},True); strip(574,y+26,'You',BLUE,{3,4,0,5},False)
text(392,y+54,'mid duel',7.2,color=GREY); text(566,y+54,'the last shot',7.2,color=GREY)
# numbers per level
y0=y+78; line(36,y0-12,W-36,y0-12); text(36,y0,'How it flies for each level ({:,} swings a case, each level at its own size and scatter)'.format(O['N']),10.5,True)
bw=170
for i,k in enumerate(LV):
    L=O['levels'][k]; x=36+i*(bw+13); cl=LCOL[i]; rect(x,y0+10,bw,104,stroke=LIGHT)
    text(x+8,y0+25,L['label'],10,True,cl); text(x+bw-8,y0+25,'pieces x%.2f'%L['s'],7.6,color=GREY,align='r')
    for j,(lab,v) in enumerate([('First swing',L['first']),('One piece left',L['lastMean']),('The cannon',L['cannon'])]):
        yy=y0+38+j*14; text(x+8,yy+7,lab,7.6); rect(x+78,yy,60,8,fill=PALE); rect(x+78,yy,60*v,8,fill=cl); text(x+142,yy+7,pc(v),7.6,True)
    text(x+8,y0+92,'A duel: %.1f swings'%L['swings'],8.8,True); text(x+8,y0+105,'8 in 10: %d to %d · about %d:%02d at 20 s'%(L['p10'],L['p90'],int(L['swings']*20//60),int(L['swings']*20%60)),7.4,color=GREY)
y1=y0+134; m=O['matchups']
def mu(k): a,t=m[k]; return a,1-a-t,t
text(36,y1,'Who gets there in fewer swings',10.5,True)
rows=[('Beginner v Tour','beginner v tour','Beginner','Tour'),('Amateur v Pro','amateur v pro','Amateur','Pro'),('Beginner v Amateur','beginner v amateur','Beginner','Amateur')]
for i,(t,k,a,b) in enumerate(rows):
    w1,w2,tt=mu(k); text(36,y1+15+i*13,t,8.4,True); text(150,y1+15+i*13,'%s %s · %s %s · level %s'%(a,pc(w1),b,pc(w2),pc(tt)),8.4)
para(36,y1+15+3*13+4,'A first tune: the four levels finish within two swings of each other, and the better player is still ahead. The scatter per level is my assumption, as in the Derby (Beginner 1.5x the game\'s amateur, Pro 0.65x, Tour 0.42x).',7.4,350,GREY)
x2=420; text(x2,y1,'The computer, a swing every 20 s',10.5,True); C=O['computer']
for i,(k,nm) in enumerate((('rookie','Rookie'),('regular','Regular'),('sharp','Sharp'))):
    q=C[k]; text(x2,y1+15+i*13,nm,8.4,True); text(x2+56,y1+15+i*13,'%s a swing · done in %.1f swings · an Amateur beats it %s'%(pc(q['p']),q['swings'],pc(q['vAmateur'][0])),8.4)
c.show_page()

# ---------------- 5: the whole scene, the rules, questions ----------------
header('The whole scene, the rules as drawn, and what to decide','Over your shoulder: your fort, the valley with its river and village, their fort on the far hill.')
IW=330; ih=image('out/over.png',36,80,IW)
y=80+ih+18; text(36,y,'Classic, as drawn',10.5,True); y+=14
for b in ['Both forts are the same: six stone pieces and the cannon.',
          'Fly your ball into a standing piece and it falls. Any order.',
          'The cannon shows when all six are down. Hit it and you win.',
          'Nothing you do defends: no repairs, and losing pieces costs you nothing but the race.',
          'Each player\'s target fort is sized for their level.',
          'A near miss says how far ("3 yd left of the keep").']:
    text(36,y,'·',9,True); y=para(46,y,b,8.5,IW-12)+2
x=36+IW+22; y=92; text(x,y,'Questions for you',12,True); y+=18
A_=O['levels']['amateur']
QS=[('1','How long should a duel be?','As drawn an Amateur needs about %.0f swings (%d to %d), roughly %d minutes at a swing every 20 s; the Derby was 8 or 9. Options: as drawn; four pieces and the gun (about 8 swings); or eight pieces for a longer siege.'%(A_['swings'],A_['p10'],A_['p90'],round(A_['swings']*20/60))),
 ('2','Any order, or a way in?','As drawn you take the six in any order, so the first swings are easy (%s to hit something) and it tightens as the fort thins. Options: as drawn; tier by tier (outworks, then towers, then keep); or the gun shows as soon as the keep falls, so a brave player can go straight for it.'%pc(A_['first'])),
 ('3','The last shot','The gun is a %s shot for an Amateur with a 5 iron, about two tries. Options: as drawn; a bigger gun (about 70%%) so duels end quickly; or smaller, so the lead can still change at the very end.'%pc(A_['cannon'])),
 ('4','Clubs: a wedge to a 5 iron','The fort runs from 118 to 166 yd and its keep tops out 32 m above your mat, so a duel uses four or five clubs. Options: as drawn; a shallower fort (125 to 150 yd, two or three clubs); or distances set from each player\'s bag once profiles carry it.'),
 ('5','Seeing your own fort','Your two towers in the frame plus the strip. Options: as drawn; a glance-back cut each time you are hit; or a small picture of your fort in the corner instead of the strip.'),
 ('6','The look','A clear afternoon, storybook stone, red against blue. Does their fort read big enough from 118 yd, or should it stand closer and larger with every piece scaled up?'),
 ('7','The computer','Three levels on a 20 s clock, as in the Derby. Is 20 s right for you with the R10, or should it learn your pace?')]
for n,t,b in QS:
    text(x,y,n,10.5,True,RED); text(x+16,y,t,9.2,True); y=para(x+16,y+12,b,8.1,W-36-x-16)+6
c.show_page(); surf.finish(); print(OUT)
