# Cannon Duel, the pirate bay and the space battleships: a grey-box book each (white landscape pages).
#   python3 book2.py pirate|space     after odds2.mjs and shoot.mjs (see README). Needs cairocffi.
import json, math, os, sys, cairocffi as cairo
SC=sys.argv[1]; PI=SC=='pirate'; K='p' if PI else 's'
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W,H=792,612; TITLE='the pirate bay' if PI else 'space battleships'; BOOK=int(sys.argv[2]) if len(sys.argv)>2 else 1; OUT='out/Cannon-Duel-%s-grey-box-book-%d.pdf'%('pirate-bay' if PI else 'space-battleships',BOOK)
O=json.load(open('odds-%s.json'%SC)); FL=json.load(open('out/%s-fort.json'%K))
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
    text(36,H-22,'VibeGolf · Cannon Duel · %s · grey-box book %d · 14 December 2026'%(TITLE,BOOK),7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def cols3(y,items,cw=228,sz=8.6):
    for i,(t,b) in enumerate(items):
        x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,sz,cw)
def badge(x,y,n,r=7.5,fill=INK):
    col((1,1,1)); c.arc(x,y,r+1.2,0,7); c.fill(); col(fill); c.arc(x,y,r,0,7); c.fill(); text(x,y+r*0.42,str(n),r*1.15,True,(1,1,1),'c')
pc=lambda v:'%d%%'%round(v*100)
NUM={p['id']:i+1 for i,p in enumerate(P)}; SHIPS={'pirate':{'bow':[-31,106],'stern':[31,154],'beam':17},'space':{'bow':[33,104],'stern':[-33,156],'beam':18}}[SC]
TW=O['levels']   # per level; the twist's numbers are under 'swell' or 'rocks'
def game(L): return L['swell'] if PI else L['rocks']['smart']
SEA=-9; WOODC=(0.62,0.47,0.33); HULLC=(0.66,0.69,0.73); PC=WOODC if PI else HULLC
names=[p['name'] for p in P]; lo=min(p['yd'] for p in P); hi=max(p['yd'] for p in P)
clubs=[]; [clubs.append(x) for x in A['clubs'] if x not in clubs]

# ---------------- 1: the view ----------------
if PI:
    header('Cannon Duel, the pirate bay: the view from your gun deck','A mock-up of the second scene. The same Classic rules as the hill forts, plus one twist: the swell. Nothing in the game has changed.')
    h=image('out/p-tee.png',36,80,720)
    cols3(80+h+20,[('Ship against ship, at sunset','You hit from your own gun deck (blue), a cannon either side, your shrouds at the edges of the view and lanterns strung between them. Their galleon (red) lies at an angle across the bay, bow nearer on the left at %d yd, stern further on the right at %d.'%(lo,hi)),
     ('Six pieces, then the great gun','Bow, gun deck and stern castle low on the hull; three masts whose sails are the tall targets. Fly your ball into a standing piece and it comes down; when all six are gone the great gun stands in the open on her main deck.'),
     ('The twist: the swell','Her whole ship rides up and down on the swell, %d m either way every %d seconds, and rolls a little, so the sails sway. Your own deck stays still, so the view never moves. Page 3 shows what it does to the shot.'%(O['swell']['A'],O['swell']['T']))])
else:
    header('Cannon Duel, space battleships: the view from your gun gallery',('Book 2: their ship redrawn darker and more detailed (layered decks, lit galleries, a stacked tower, a long prow). Sizes, rules and odds are unchanged. ' if BOOK>1 else '')+'The same Classic rules as the hill forts, plus one twist: drifting asteroids. Nothing in the game has changed.')
    h=image('out/s-tee.png',36,80,720)
    cols3(80+h+20,[('Two ships, low over a planet','You hit from an open gun gallery on your ship\'s flank (blue): a twin gun either side of the mat, a pillar at each edge of the view and a lit beam overhead, the force field between them. Their ship (red) lies at an angle, prow nearer on the right at %d yd, engines further on the left at %d.'%(lo,hi)),
     ('Six pieces, then the main gun','Prow, hangar bay and engines low on the hull; the forward turret, the bridge tower and the sensor mast standing up from it. Your ball is a blue bolt that flies as it does on Earth. When all six are gone the main gun runs out through her flank.'),
     ('The twist: drifting asteroids','Two big rocks drift slowly across between the ships, one each way, and come round again. A shot that meets one is stopped. So you look before you swing: wait a few seconds, or take another target. Page 3 has the numbers.')])
c.show_page()

# ---------------- 2: their ship, piece by piece ----------------
header('Their ship, piece by piece','Seven things to knock down. The six pieces in any order; %s only shows once all six are down.'%names[6].lower())
IW=470; ih=image('out/%s-fort.png'%K,36,80,IW)
for f in FL:
    if f['id']=='cannon': continue
    badge(36+f['mid'][0]*IW,80+f['mid'][1]*ih,NUM[f['id']],7.5,RED)
text(36,80+ih+13,'Their ship from closer than your view. Each piece carries a red mark; 7 is hidden until the other six are gone.',7.6,color=GREY)
x0=524; y=92; text(x0,y,'Sizes for an Amateur',10.5,True); y+=15
for t,dx in [('',0),('Piece',16),('Yards',92),('Up',120),('Size, m',152),('Club',196),('Hit',222)]: text(x0+dx,y,t,7.4,True,GREY)
y+=4; line(x0,y,W-36,y); y+=12
for i,p in enumerate(P):
    badge(x0+6,y-3,i+1,5.6,INK if p['id']=='cannon' else RED)
    text(x0+16,y,p['name'],8.4,True); text(x0+92,y,'%d'%p['yd'],8.4); text(x0+120,y,'%+.0f m'%p['y'],8.4)
    text(x0+152,y,'%d x %d'%(p['w'],p['h']),8.4); text(x0+196,y,A['clubs'][i],8.4)
    text(x0+222,y,pc(A['cannon'] if p['id']=='cannon' else A['lastOne'][i]),8.4,True); y+=15
y+=2; y=para(x0,y,'Up: the middle of the piece above your mat. Club: the one the game\'s amateur needs. Hit: an Amateur aiming at that piece when it is the only one left, %s.'%('with her ship sitting level' if PI else 'with no rock in the way'),7.4,232,GREY)
y+=8; text(x0,y,'Sized for each player',10.5,True); y+=14
big=max(P[:6],key=lambda p:p['w']); tall=max(P[:6],key=lambda p:p['h'])
for i,k in enumerate(LV):
    L=O['levels'][k]; text(x0,y,L['label'],8.4,True,LCOL[i]); text(x0+62,y,'x%.2f'%L['s'],8.4); text(x0+100,y,'%d m wide · %d m tall'%(round(big['w']*L['s']),round(tall['h']*L['s'])),8.4); y+=13
y=para(x0,y+2,'The %s\'s width and the %s\'s height at each level. As on the hill forts, the ship you shoot at is drawn at your size, on the same spots.'%(big['name'].lower(),tall['name'].lower()),7.4,232,GREY)
yy=80+ih+34; text(36,yy,'How it differs from the hill forts',10.5,True)
para(36,yy+14,('The galleon sits lower than the fort did, so nothing here needs more than a %s: the clubs are %s. The hull pieces are low and wide, a ball dropping onto them; the sails are tall and narrow. A fallen mast leaves a stump and its sail across the deck; a hull piece leaves a smoking gap.' if PI else 'The ship sits lower than the fort did, so nothing here needs more than a %s: the clubs are %s. The hull pieces are low and wide; the tower and the mast are tall and narrow. A destroyed piece is a scorched, glowing wreck with debris drifting off it.')%(clubs[-1] if clubs[-1]!='PW' else '7i',', '.join(sorted(set(A['clubs']),key=lambda q:['PW','9i','7i','5i','HY','3W','DR'].index(q) if q in ['PW','9i','7i','5i','HY','3W','DR'] else 9))),8.6,470)
c.show_page()

# ---------------- 3: plan, profile and the twist ----------------
header('From above and from the side, with the twist','Drawn from the same data the picture and the odds use. Metres on the grid, yards on the labels.')
PX0,PY0,PW,PH=36,84,720,208; D0,D1=-14,176; XS=PH/2/62
sx=lambda d:PX0+(d-D0)/(D1-D0)*PW; sy=lambda x:PY0+PH/2+x*XS
rect(PX0,PY0,PW,PH,fill=(0.86,0.92,0.96) if PI else (0.93,0.94,0.97)); c.save(); c.rectangle(PX0,PY0,PW,PH); c.clip()
for yd in (100,125,150,175):
    r=(yd*YD)/(D1-D0)*PW; col(GREY,0.55); c.set_line_width(0.5); c.set_dash([3,3]); c.arc(sx(0),sy(0),r,-0.55,0.55); c.stroke(); c.set_dash([])
# their hull from above
bx,bd=SHIPS['bow']; ex,ed=SHIPS['stern']; Lh=math.hypot(ex-bx,ed-bd); ux,ud=(ex-bx)/Lh,(ed-bd)/Lh; nx,nd=-ud,ux; hb=SHIPS['beam']/2
pts=[]
for i in range(21):
    t=i/20; w=hb*(min(1,t*3.2)**0.6) if PI else hb*(0.14+0.86*min(1,t*1.7)**1.2); pts.append((bx+ux*Lh*t+nx*w,bd+ud*Lh*t+nd*w))
for i in range(20,-1,-1):
    t=i/20; w=hb*(min(1,t*3.2)**0.6) if PI else hb*(0.14+0.86*min(1,t*1.7)**1.2); pts.append((bx+ux*Lh*t-nx*w,bd+ud*Lh*t-nd*w))
col(PC,0.55)
for i,(x,d) in enumerate(pts): (c.move_to if i==0 else c.line_to)(sx(d),sy(x))
c.close_path(); c.fill_preserve(); col(RED); c.set_line_width(0.8); c.stroke()
if not PI:
    for (d,yh,r,v,x0_) in O['rocks']:
        line(sx(d),PY0,sx(d),PY0+PH,(0.55,0.5,0.45),0.6,[5,4]); xx=-18 if v>0 else 22
        col((0.56,0.52,0.47)); c.arc(sx(d),sy(xx),r*XS,0,7); c.fill()
        a=1 if v>0 else -1; line(sx(d),sy(xx+a*(r+3)),sx(d),sy(xx+a*(r+17)),INK,0.9); c.move_to(sx(d),sy(xx+a*(r+19))); c.line_to(sx(d)-3,sy(xx+a*(r+13))); c.line_to(sx(d)+3,sy(xx+a*(r+13))); col(INK); c.fill()
c.restore()
for yd in (100,125,150,175): text(sx(yd*YD)+3,PY0+PH-4,'%d yd'%yd,6.8,color=GREY)
rect(sx(-9),sy(-30),sx(4.2)-sx(-9),sy(30)-sy(-30),fill=(0.80,0.84,0.93),stroke=BLUE); col(INK); c.arc(sx(0),sy(0),2.2,0,7); c.fill(); text(sx(-9),sy(-30)-4,'Your gun deck',7.4,True,BLUE)
for i,p in enumerate(P[:6]):
    line(sx(0),sy(0),sx(p['d']-p['dp']/2),sy(p['x']),(0.3,0.3,0.3),0.35,[2,2])
for i,p in enumerate(P[:6]):
    x,y_,w,h_=sx(p['d']-p['dp']/2),sy(p['x']-p['w']/2),p['dp']/(D1-D0)*PW,p['w']*XS
    rect(x,y_,w,h_,fill=(0.95,0.9,0.78) if p['h']>18 else (0.85,0.78,0.7),stroke=RED,lw=0.9); badge(x+w/2,y_+h_/2,i+1,5.2,RED)
text(PX0+6,PY0+12,'From above',9.5,True)
if not PI:
    for (d,yh,r,v,x0_) in O['rocks']: text(sx(d)+4,PY0+22,'%.1f m/s, %d m up'%(abs(v),yh),6.8,color=GREY)
    text(PX0+70,PY0+12,'(the dashed lines are the lanes the two asteroids drift along, %d m either side of the middle, then round again)'%O['lane'],7.2,color=GREY)
else: text(PX0+70,PY0+12,'(sails pale, hull pieces darker)',7.2,color=GREY)
# profile
QX0,QY0,QW,QH=36,310,720,190; Y0,Y1=-16,44
qx=lambda d:QX0+(d-D0)/(D1-D0)*QW; qy=lambda y:QY0+QH-(y-Y0)/(Y1-Y0)*QH
rect(QX0,QY0,QW,QH,fill=(0.97,0.98,1.0)); c.save(); c.rectangle(QX0,QY0,QW,QH); c.clip()
for yy_ in (-10,0,10,20,30,40): line(QX0,qy(yy_),QX0+QW,qy(yy_),LIGHT,0.35 if yy_ else 0.7)
if PI:
    rect(QX0,qy(SEA),QW,QY0+QH-qy(SEA),fill=(0.72,0.84,0.92))
    rect(qx(-9),qy(0),qx(4.4)-qx(-9),qy(SEA)-qy(0),fill=(0.80,0.84,0.93),stroke=BLUE)
    rect(qx(104),qy(-1.5),qx(158)-qx(104),qy(SEA)-qy(-1.5),fill=(0.8,0.7,0.6))
    for sgn in (1,-1):   # the swell: every piece as high and as low as it rides
        for p in P[:6]:
            c.set_dash([2.5,2.5]); rect(qx(p['d']-p['dp']/2),qy(p['gy']+p['h']+sgn*O['swell']['A']),p['dp']/(D1-D0)*QW,qy(p['gy'])-qy(p['gy']+p['h']),stroke=(0.5,0.5,0.55),lw=0.45); c.set_dash([])
else:
    rect(qx(-9),qy(0),qx(4.4)-qx(-9),qy(-9)-qy(0),fill=(0.80,0.84,0.93),stroke=BLUE)
    rect(qx(102),qy(6),qx(158)-qx(102),qy(-8)-qy(6),fill=(0.82,0.84,0.87))
    for (d,yh,r,v,x0_) in O['rocks']:
        col((0.56,0.52,0.47)); c.arc(qx(d),qy(yh),r/(D1-D0)*QW,0,7); c.fill()
for i,p in enumerate(P):
    if p['id']=='cannon': continue
    x=qx(p['d']-p['dp']/2); w=p['dp']/(D1-D0)*QW; y_=qy(p['gy']+p['h']); h_=qy(p['gy'])-y_
    rect(x,y_,w,h_,fill=(0.95,0.9,0.78) if p['h']>18 else (0.85,0.78,0.7),stroke=RED,lw=0.8)
cn=P[6]; rect(qx(cn['d']-cn['dp']/2),qy(cn['gy']+cn['h']),cn['dp']/(D1-D0)*QW,qy(cn['gy'])-qy(cn['gy']+cn['h']),fill=(0.35,0.36,0.4))
FCOL=[(0.25,0.56,0.33),BLUE,GOLD,RED]; show=[P[0]['id'],P[3]['id'],P[5]['id']]
for j,pid in enumerate(show):
    col(FCOL[j+1]); c.set_line_width(1.1)
    for i,q in enumerate(O['paths'][pid]): (c.move_to if i==0 else c.line_to)(qx(q[0]),qy(q[1]))
    c.stroke()
c.restore()
for i,p in enumerate(P[:6]): badge(qx(p['d']),qy(p['gy']+p['h'])-8,i+1,5,RED)
badge(qx(cn['d'])+11,qy(cn['gy']+cn['h']/2),7,4.4,INK)
for yy_ in (0,20): text(QX0+3,qy(yy_)-2,'%+d m'%yy_ if yy_ else 'your mat',6.6,color=GREY)
for yd in (25,50,75,100,125,150,175): line(qx(yd*YD),QY0+QH,qx(yd*YD),QY0+QH+3,GREY,0.5); text(qx(yd*YD),QY0+QH+11,'%d yd'%yd,6.8,color=GREY,align='c')
text(QX0+6,QY0+12,'From the side'+(' (the dashed boxes: each piece at the top and the bottom of the swell)' if PI else ' (the asteroids at their heights, on the flights\' way)'),9.5,True)
lx=QX0+6; text(lx,QY0+25,'Flights of the game\'s amateur:',7.6,color=GREY)
for j,pid in enumerate(show):
    i=NUM[pid]-1; xx=lx+122+j*104; line(xx,QY0+22,xx+12,QY0+22,FCOL[j+1],1.4); text(xx+15,QY0+25,'%s, %s'%(P[i]['name'],A['clubs'][i]),7.6)
y=QY0+QH+27; Am=O['levels']['amateur']; To=O['levels']['tour']
if PI:
    para(36,y,'What the swell costs: you aim at where she sits level and she is somewhere within %d m of it when the ball arrives. For an Amateur that takes the last standing piece from %s to %s on average and a duel from %.1f to %.1f swings. It bites harder the smaller the target: Tour, with pieces about half the size, goes from %.1f to %.1f swings. A player who watches the swell and swings as she comes level gets the first number.'%(O['swell']['A'],pc(Am['lastMean']),pc(Am['swell']['lastMean']),Am['swings'],Am['swell']['swings'],To['swings'],To['swell']['swings']),8.4,720,GREY)
else:
    R=Am['rocks']; para(36,y,'What the asteroids cost: swing without looking and a rock stops %s of an Amateur\'s shots, which stretches a duel from %.1f to %.1f swings. Look first, and take a clear target or wait a few seconds, and it is %.1f swings with about %.1f short waits a duel. Any one line to a piece has a rock on it roughly %s of the time.'%(pc(R['blocked']),Am['swings'],R['naive']['swings'],R['smart']['swings'],R['smart']['waits'],pc(sum(R['lineBlocked'])/7)),8.4,720,GREY)
c.show_page()

# ---------------- 4: how a duel plays ----------------
header('How a duel plays','Real time, pure offence, any order, about a dozen swings: the hill forts\' rules. The map top right is the one you picked for the forts.')
iw=352; h1=image('out/%s-mid.png'%K,36,80,iw); h2=image('out/%s-late.png'%K,36+iw+16,80,iw)
text(36,80+h1+12,('Mid duel: three down, your rail shot away, her ship low in the swell.' if PI else 'Mid duel: three down, your left pillar gone, a rock on your line.'),8.2,True); text(36+iw+16,80+h2+12,'The last shot: all six down, %s in the open.'%names[6].lower(),8.2,True)
# the minimap, drawn
def minimap(x,y,w,h,down_them,down_you,gun):
    rect(x,y,w,h,fill=(0.10,0.13,0.17) if not PI else (0.16,0.28,0.36),stroke=INK,lw=0.8); m=w/150
    def ship(cy,colr,down,flip):
        f=-1 if flip else 1
        for i,p in enumerate(P[:6]):
            px=x+w/2+f*p['x']*m*1.9; py=cy-f*(p['d']-130)*m*1.9; ww=p['w']*m*1.5; hh=p['dp']*m*1.7
            if i in down: rect(px-ww/2,py-hh/2,ww,hh,stroke=(0.5,0.52,0.55),lw=0.5); line(px-ww/2,py+hh/2,px+ww/2,py-hh/2,(0.5,0.52,0.55),0.5)
            else: rect(px-ww/2,py-hh/2,ww,hh,fill=colr)
        if gun: col((1,0.85,0.3)); c.arc(x+w/2,cy,2.6,0,7); c.fill()
    ship(y+h*0.25,(0.85,0.3,0.24),down_them,False); ship(y+h*0.75,(0.3,0.55,0.9),down_you,True)
    if not PI:
        for k,(xx,yy) in enumerate([(0.3,0.44),(0.66,0.56)]): col((0.6,0.56,0.5)); c.arc(x+w*xx,y+h*yy,3.2,0,7); c.fill()
    else: line(x+4,y+h/2,x+w-4,y+h/2,(0.6,0.75,0.85),0.5,[2,2])
    col((1,1,1)); c.arc(x+w/2,y+h-7,1.6,0,7); c.fill()
y=80+h1+30; text(36,y,'The corner map',10.5,True)
para(36,y+14,'Both ships from above, a block a piece; a piece that has fallen is an empty outline, and a gold dot marks a gun in the open. Yours is the lower ship and the white dot is you.'+('' if PI else ' The asteroids show as grey dots, so you can see one coming before it reaches your line.'),8.6,300)
minimap(392,y-2,62,88,{1,2,5},{3},False); minimap(566,y-2,62,88,{0,1,2,3,4,5},{0,3,4,5},True)
text(460,y+40,'mid duel',7.2,color=GREY); text(634,y+40,'the last shot',7.2,color=GREY)
y0=y+108; line(36,y0-12,W-36,y0-12); text(36,y0,'How it flies for each level ({:,} swings a case, each level at its own size and scatter, with the {})'.format(O['N'],'swell' if PI else 'asteroids, looking first'),10.5,True)
bw=170
for i,k in enumerate(LV):
    L=O['levels'][k]; Gm=game(L); x=36+i*(bw+13); cl=LCOL[i]; rect(x,y0+10,bw,92,stroke=LIGHT)
    text(x+8,y0+25,L['label'],10,True,cl); text(x+bw-8,y0+25,'pieces x%.2f'%L['s'],7.6,color=GREY,align='r')
    rows=[('First swing',Gm['first'] if PI else L['first']),('One piece left',Gm['lastMean'] if PI else L['lastMean']),(names[6][4:].capitalize(),Gm['cannon'] if PI else L['cannon'])]
    for j,(lab,v) in enumerate(rows):
        yy=y0+38+j*13; text(x+8,yy+7,lab,7.6); rect(x+78,yy,60,8,fill=PALE); rect(x+78,yy,60*v,8,fill=cl); text(x+142,yy+7,pc(v),7.6,True)
    text(x+8,y0+88,'A duel: %.1f swings'%Gm['swings'],8.8,True); text(x+bw-8,y0+88,'%d to %d'%(Gm['p10'],Gm['p90']),7.4,color=GREY,align='r')
    text(x+8,y0+98,('level sea: %.1f'%L['swings']) if PI else ('no rocks: %.1f · not looking: %.1f'%(L['swings'],L['rocks']['naive']['swings'])),7.2,color=GREY)
y1=y0+120; m=O['matchups']
text(36,y1,'Who gets there in fewer swings',10.5,True)
for i,(t,k,a,b) in enumerate([('Beginner v Tour','beginner v tour','Beginner','Tour'),('Amateur v Pro','amateur v pro','Amateur','Pro'),('Beginner v Amateur','beginner v amateur','Beginner','Amateur')]):
    w1,tt=m[k]; text(36,y1+15+i*13,t,8.4,True); text(150,y1+15+i*13,'%s %s · %s %s · level %s'%(a,pc(w1),b,pc(1-w1-tt),pc(tt)),8.4)
x2=420; text(x2,y1,'The computer',10.5,True); C=O['computer']
for i,(k,nm) in enumerate((('rookie','Rookie'),('regular','Regular'),('sharp','Sharp'))):
    q=C[k]; text(x2,y1+15+i*13,nm,8.4,True); text(x2+56,y1+15+i*13,'%s a swing · done in %.1f swings · an Amateur beats it %s'%(pc(q['p']),q['swings'],pc(q['vAmateur'][0])),8.4)
para(x2,y1+15+3*13+3,'It swings at your pace, as you picked. The scatter per level is my assumption, as before.',7.4,330,GREY)
c.show_page()

# ---------------- 5: the whole scene, the rules, questions ----------------
header('The whole scene, and what to decide','Over your shoulder: your ship, theirs, and '+('the bay at sunset.' if PI else 'the planet below.'))
IW=330; ih=image('out/%s-over.png'%K,36,80,IW)
y=80+ih+18; text(36,y,'As drawn',10.5,True); y+=14
RULES=(['Classic rules, unchanged: six pieces in any order, then the great gun.','Her ship rides the swell, %d m either way every %d s, and rolls: the sails sway about %.1f m.'%(O['swell']['A'],O['swell']['T'],2.5),'Your deck does not move.','The yardage by each piece is where it sits level.','Clubs: %s.'%', '.join(clubs),'Sunset: the sun low beyond her bow, lit sails, lanterns on both ships.'] if PI else
       ['Classic rules, unchanged: six pieces in any order, then the main gun.','Two asteroids drift across between the ships at about 1 m/s, one each way, and come round again.','A shot that meets one is stopped: no damage, no penalty but the swing.','The ball flies as on Earth.','Clubs: %s.'%', '.join(clubs),'No shield generator here; it is noted as a perk for Custom.'])
for b in RULES: text(36,y,'·',9,True); y=para(46,y,b,8.5,IW-12)+2
x=36+IW+22; y=92; text(x,y,'Questions for you',12,True); y+=18
if PI:
    Be=O['levels']['beginner']; bt=O['matchups']['beginner v tour']
    QS=[('1','How big a swell?','As drawn, %d m either way: plain to see, and it costs an Amateur about %.1f of a swing a duel. Options: as drawn; gentler (2 m, mostly for show); or heavier (6 m), where timing really matters.'%(O['swell']['A'],Am['swell']['swings']-Am['swings'])),
     ('2','The swell and the levels','It costs Tour %.1f swings and a Beginner %.1f, because Tour\'s pieces are half the size. As drawn a Beginner beats a Tour player %s of the time. Options: leave it (a leveller); or shrink the swell with the piece size so every level feels it alike.'%(To['swell']['swings']-To['swings'],Be['swell']['swings']-Be['swings'],pc(bt[0]))),
     ('3','Clubs','Her ship sits low, so it is a wedge, a 9 and a 7 iron; the fort went up to a 5 iron. Options: as drawn (each scene its own clubs); taller masts and a higher stern to bring the 5 iron back; or anchor her further out.'),
     ('4','Should your own deck move?','As drawn it stays still so the view is fixed. The other way: your ship rides too and the horizon tips gently. It would look alive, but everything in view would move.'),
     ('5','Seeing her level','Should the game help you time it? Options: nothing (read the hull against the horizon); a small tide gauge by the yardage; or the yardage itself counting up and down.'),
     ('6','The look','Sunset with the sun beyond her bow. Do the hull pieces read well enough against the light, or should the sun sit further round so her side is brighter?')]
else:
    R=Am['rocks']
    QS=[('1','How many asteroids?','As drawn, two: a rock is in the way of about %s of shots, and looking first costs about %.1f short waits a duel. Options: as drawn; one rock (rarely matters); or three (a real traffic problem).'%(pc(R['blocked']),R['smart']['waits'])),
     ('2','What happens to a rock you hit?','As drawn it shrugs the shot off. Options: as drawn; it breaks up and that lane is clear for a while; or it is knocked off course, which could also be done on purpose.'),
     ('3','Warning you','Should the game say a line is blocked? Options: the piece\'s mark turns amber while a rock is on its line (my pick); nothing, you judge it; or the corner map only.'),
     ('4','Clubs','As with the galleon the pieces sit low: a wedge, a 9 and a 7 iron. Options: as drawn; a taller bridge and mast to bring the 5 iron back; or the ship further out.'),
     ('5','The look',('Redrawn after your note: dark layered plating, lit decks and galleries, a stacked bridge tower, a long prow. Is this the direction, with the art pass taking it further? And is the gallery\'s frame (pillars, beam, force field) the right amount in view?' if BOOK>1 else 'Plain grey plating with red marks, the planet\'s edge low in the view, the sun on its rim. Does their ship read as a warship, and is the gallery\'s frame (pillars, beam, force field) the right amount in view?')),
     ('6','Earth flight','The bolt arcs as a golf ball does, falling toward the planet. Fine as it is, or should the tracer be drawn straighter while the result stays the same?')]
for n,t,b in QS:
    text(x,y,n,10.5,True,RED); text(x+16,y,t,9.2,True); y=para(x+16,y+12,b,8.1,W-36-x-16)+6
c.show_page(); surf.finish(); print(OUT)
