import json, math, subprocess, cairocffi as cairo
W,H=792,612; OUT='Trouble-Shooters-The-Dam-grey-box-book-3.pdf'
O=json.load(open('odds.json')); YD=0.9144; yd=lambda g: round(math.hypot(g['x'],g['d'])/YD)
D=json.loads(subprocess.check_output(['node','--input-type=commonjs','-e',"const fs=require('fs');(0,eval)(fs.readFileSync('course.js','utf8'));const d=DM.DAM;console.log(JSON.stringify({Z:DM.Z,L:DM.LINKS,B:DM.BARGE,KS:d.KS,COLS:d.COLS,LEN:d.LEN,TAN:d.TAN,GF:d.GOAL_FROM,EN:d.ENTRY,KEY:d.KEY,L2:d.LEDGE2}))"]))
LINKS=D['L']; Z=D['Z']; B=D['B']; KS=D['KS']; COLS=D['COLS']
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83); RED=(0.84,0.16,0.13); GRN=(0.25,0.55,0.3); ORG=(0.93,0.45,0.1); BLU=(0.2,0.5,0.75)
surf=cairo.PDFSurface(OUT,W,H); c=cairo.Context(surf); PAGE=[0]
def col(r): c.set_source_rgb(*r)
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
    for ln in wrap(s,sz,mw,b): text(x,y,ln,sz,b,color); y+=sz*1.42
    return y
def bullets(x,y,items,sz=8.6,mw=300):
    for it in items:
        tag=None
        if isinstance(it,tuple): tag,it=it
        col(RED if tag=='P' else GRN if tag=='D' else INK); c.arc(x+2.5,y-3,1.7,0,7); c.fill()
        y=para(x+10,y,it,sz,mw-10)+2.5
    return y
def line(x1,y1,x2,y2,color=LIGHT,lw=0.5): col(color); c.set_line_width(lw); c.move_to(x1,y1); c.line_to(x2,y2); c.stroke()
def image(path,x,y,w):
    im=cairo.ImageSurface.create_from_png(path); s=w/im.get_width(); h=im.get_height()*s
    c.save(); c.translate(x,y); c.scale(s,s); c.set_source_surface(im,0,0); c.paint(); c.restore()
    col(LIGHT); c.set_line_width(0.6); c.rectangle(x,y,w,h); c.stroke(); return h
def header(t,sub):
    PAGE[0]+=1; text(36,40,t,17,True); y=56
    for ln in wrap(sub,9.2,W-72): text(36,y,ln,9.2,color=GREY); y+=12
    line(36,y-4,W-36,y-4,LIGHT,0.8)
    text(36,H-22,'VibeGolf · Trouble Shooters · The Dam scene · grey-box book 3 · 13 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def notes(y0,x0=36,x1=W-36):
    text(x0,y0,'Notes',8,True,GREY); y=y0+18
    while y<H-40: line(x0,y,x1,y,LIGHT,0.5); y+=18
def bar(x,y,w,h,f,colr,label): col((0.94,0.94,0.95)); c.rectangle(x,y,w,h); c.fill(); col(colr); c.rectangle(x,y,w*f,h); c.fill(); text(x+w+5,y+h-1.5,label,7.5,True)
bg=next(b for b in O['barge'] if abs(b['r']-4.5)<0.01)
BA={round(b['r']*2,1):round(b['A']*100) for b in O['barge']}
SLOPE=2*Z[0]['rd']*math.hypot(1,D['TAN'])
bay=lambda c,t: next(z['n'] for z in Z if z['col']==c and z['tier']==t)
ACTIVE={bay(0,1):2,bay(1,0):1,bay(5,0):3,bay(5,1):2,bay(4,1):1}
nearA=sum(O[str(z['n'])]['A'] for z in Z if z['col']<3)/6; farA=sum(O[str(z['n'])]['A'] for z in Z if z['col']>2)/6
APART=round(math.hypot(D['L2']['x'],D['L2']['d'])/YD)
# 1
header('The Dam, mirrored, at book 1’s range. The view from ledge 1','Round 3 of the grey-box: the mirrored canyon, with the ledges back out beyond the dam’s ends so the shots run from %d to %d yd. Shapes only: no art yet. Nothing in the game has changed.'%(min(yd(z) for z in Z),max(yd(z) for z in Z)))
h=image('tee.png',36,80,720)
y=80+h+20; cw=228
for i,(t,b) in enumerate([('A ledge on each side of the canyon','You hit from a survey ledge on the canyon wall, just beyond your end of the dam and level with the middle of its face. The other ledge is its mirror image, %d yd across the pool to your right, out of this view.'%APART),
    ('The keystone is dead centre','Six bays each side of it, in two tiers. Your own wing is close (%d to %d yd); the far wing is your partner’s close one (%d to %d yd for you). A low powerhouse sits at the dam’s foot under the keystone, a spillway runs down the rock at each end.'%(min(yd(z) for z in Z if z['col']<3),max(yd(z) for z in Z if z['col']<3),min(yd(z) for z in Z if z['col']>2),max(yd(z) for z in Z if z['col']>2))),
    ('The barge is moored mid-stream','On the centre line, %d yd from either ledge, down to your right: the same shot for both sides, and now a full wedge, not a pitch. Its hopper is 9 m across to suit. Five bays leak here; black cracks are creeping toward the next bay inward.'%yd(B))]):
    x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,8.6,cw)
c.show_page()
# 2
header('The view from ledge 2, and over your shoulder','The same moment from the other side: everything is mirrored, so the barge is down to the left and the big leak that was far away is now the near one.')
h=image('tee2.png',36,80,720)
y=80+h+16
h2=image('over.png',36,y,300)
para(352,y+12,'From ledge 2 the gusher at the south end is a wedge away; from ledge 1 it is a long iron. That is the co-op in this scene: each player owns the wing in front of them and helps on the other when they can.',9,400)
para(352,y+66,'Left: over ledge 1’s shoulder, to show the slope falling to the pool. The lake behind the dam can’t be seen from either ledge: you are below the crest.',8.4,400,GREY)
c.show_page()
# 3
header('From above, and the numbers','Numbers are as ledge 1 (P1) sees them: twelve bays from %d to %d yd, the keystone (K), the barge (B) at %d yd. Ledge 2 (P2) sees the mirror image.'%(min(yd(z) for z in Z),max(yd(z) for z in Z),yd(B)))
h=image('aerial.png',36,80,400)
x=456; y=90
text(x,y,'The twelve bays, and the barge',11,True); y+=16
cols=[('#',10,'r'),('Bay',16,'l'),('yd',118,'r'),('Height',156,'r'),('From P2',204,'r'),('Club',228,'r'),('Amateur',264,'r'),('Beginner',300,'r')]
for lbl,dx,al in cols: text(x+dx,y,lbl,6.6,True,GREY,al)
line(x,y+4,x+300,y+4)
byn0={z['n']:z for z in Z}
for g in Z:
    o=O[str(g['n'])]; y+=13.0
    text(x+10,y,str(g['n']),7.6,True,align='r'); text(x+16,y,g['name'],7.6)
    text(x+118,y,'%d'%yd(g),7.6,align='r'); text(x+156,y,'%+d m'%round(g['y']),7.6,align='r')
    text(x+204,y,'%d yd'%yd(byn0[g['twin']]),7.6,align='r'); text(x+228,y,o['club'],7.6,align='r')
    text(x+264,y,'%d%%'%round(o['A']*100),7.6,True,align='r'); text(x+300,y,'%d%%'%round(o['B']*100),7.6,align='r'); line(x,y+4,x+300,y+4,LIGHT,0.3)
y+=13.0; text(x+10,y,'B',7.6,True,RED,align='r'); text(x+16,y,'Barge hopper',7.6,True); text(x+118,y,'%d'%yd(B),7.6,align='r'); text(x+156,y,'−13 m',7.6,align='r'); text(x+204,y,'%d yd'%yd(B),7.6,align='r'); text(x+228,y,bg['club'],7.6,align='r')
text(x+264,y,'%d%%'%round(bg['A']*100),7.6,True,align='r'); text(x+300,y,'%d%%'%round(bg['B']*100),7.6,align='r'); line(x,y+4,x+300,y+4,LIGHT,0.3)
y+=12; y=para(x,y,'Height is the bay’s middle against the ledge. From P2 is the same bay’s distance from ledge 2. Every bay is %d m along the dam and %d m up the slope; the hopper is 9 m across. Club'%(round(Z[0]['rx']*2),round(SLOPE))+' is the tour-stock club a simulated swing used. Amateur and Beginner are how often a decent amateur’s swing lands in that bay (Beginner sizes are 1.3 times).',7.2,300,GREY)
yy=80+h+24
text(36,yy,'Swings that do the job',11,True); yy+=8
text(36,yy+8,'Simulated decent amateur, game physics, 300 swings at each bay in turn.',7.2,color=GREY); yy+=18
for lbl,f,cl in (('Greenkeeper’s Nightmare, Amateur',0.64,GREY),('Wildfire, Amateur',0.70,GREY),('The Dam, all bays, Amateur',O['all']['A'],BLU),('  your own wing',nearA,BLU),('  the far wing',farA,BLU),('The Dam, all bays, Beginner',O['all']['B'],BLU),('The barge’s hopper, Amateur',bg['A'],ORG),('The barge’s hopper, Beginner',bg['B'],ORG)):
    text(36,yy+8.5,lbl,7.6); bar(36+190,yy,150,10,f,cl,'%d%%'%round(f*100)); yy+=15
yy+=4
para(36,yy+8,'Where an Amateur swing ends up: %d%% in a bay, %d%% on bare face between bays, %d%% on the keystone block, the rest in the pool, over the top or on rock.'%tuple(round(O['why'][k]*100) for k in ('bay','face','key')),8.2,400)
y+=8
text(x,y,'The three books side by side',11,True)
y=para(x,y+15,'Book 1 (one ledge): 92 to 196 yd, barge 72 yd. Book 2 (mirrored, ledges on spurs): 86 to 164 yd, barge 80 yd. This one (mirrored, ledges at the ends): %d to %d yd, barge %d yd. The bays fill the face again, all one size.'%(min(yd(z) for z in Z),max(yd(z) for z in Z),yd(B)),8.2,300)
c.show_page()
# 4
header('The bays, numbered, and the crack map','Same view with numbers. On the map the dam’s face is laid out flat: an arrow is the way a crack runs, always toward the keystone.')
h=image('teenum.png',36,74,470)
mx,my,mw,mh=524,74,232,150
col((0.97,0.97,0.96)); c.rectangle(mx,my,mw,mh); c.fill(); col(LIGHT); c.set_line_width(0.6); c.rectangle(mx,my,mw,mh); c.stroke()
fx0,fx1,fy0,fy1=mx+10,mx+mw-10,my+26,my+mh-22
SX=lambda s: fx0+(fx1-fx0)*s; TY=lambda t: fy0+(fy1-fy0)*(0.27 if t==0 else 0.75)
col((0.86,0.85,0.82)); c.rectangle(fx0,fy0,fx1-fx0,fy1-fy0); c.fill()
col((0.95,0.93,0.86)); c.rectangle(SX(KS[0]),fy0,SX(KS[1])-SX(KS[0]),fy1-fy0); c.fill(); col(RED); c.set_line_width(1.2); c.rectangle(SX(KS[0]),fy0,SX(KS[1])-SX(KS[0]),fy1-fy0); c.stroke()
text((SX(KS[0])+SX(KS[1]))/2,(fy0+fy1)/2+3,'K',9,True,RED,'c')
col((0.6,0.78,0.9)); c.rectangle(fx0,fy1,fx1-fx0,6); c.fill()
byn={z['n']:z for z in Z}
P=lambda z:(SX(z['s']),TY(z['tier']))
hops={}
for z in Z: hops[z['n']]=2-z['col'] if z['col']<3 else z['col']-3
for a,b in LINKS:
    A,Bz=byn[a],byn[b]
    if hops[A['n']]<hops[Bz['n']]: A,Bz=Bz,A
    x1,y1=P(A); x2,y2=P(Bz); l=math.hypot(x2-x1,y2-y1); ux,uy=(x2-x1)/l,(y2-y1)/l; x1+=ux*10; y1+=uy*10; x2-=ux*10; y2-=uy*10
    same=hops[A['n']]==hops[Bz['n']]; line(x1,y1,x2,y2,GREY if same else ORG,0.9)
    if not same: col(ORG); c.move_to(x2,y2); c.line_to(x2-ux*5-uy*2.4,y2-uy*5+ux*2.4); c.line_to(x2-ux*5+uy*2.4,y2-uy*5-ux*2.4); c.close_path(); c.fill()
for n in D['GF']:
    z=byn[n]; x1,y1=P(z); x2=SX(KS[0]) if z['col']<3 else SX(KS[1]); sg=1 if x2>x1 else -1
    line(x1+sg*10,y1,x2,y1,RED,1.1); col(RED); c.move_to(x2,y1); c.line_to(x2-sg*5,y1-2.4); c.line_to(x2-sg*5,y1+2.4); c.close_path(); c.fill()
for z in Z:
    x_,y_=P(z); st=ACTIVE.get(z['n']); col((0.25,0.45,0.65) if st else (0.98,0.94,0.72)); c.arc(x_,y_,9,0,7); c.fill_preserve(); col((0.55,0.47,0.2)); c.set_line_width(0.6); c.stroke()
    text(x_,y_+2.8,str(z['n']),7.5,True,color=(1,1,1) if st else INK,align='c')
text(fx0,my+12,'ledge 1’s end',6.4,color=GREY); text(fx1,my+12,'ledge 2’s end',6.4,color=GREY,align='r')
text(fx0,my+mh-6,'pool',6.2,color=GREY); text(fx1,my+mh-6,'blue = leaking',6.2,color=GREY,align='r'); text(fx0-1,my+22,'crest',6.2,color=GREY)
yb=para(mx,my+mh+13,'Orange arrows: a crack runs one bay inward. Grey lines: between tiers in the same column, either way. Red arrows: from the four inner bays, the next crack reaches the keystone and the dam goes.',7.2,mw,GREY)
yb=para(mx,yb+4,'Leaks start in the outer columns (bays %s). The minimap (top right, as always) would show the plan view from page 3.'%', '.join(str(n) for n in sorted(D['EN'])),7.2,mw,GREY)
y0=74+h+22
text(36,y0,'What each part is doing',11,True)
bullets(36,y0+16,[
 'Your wing (bays 1 to 6 from ledge 1): %d to %d yd, wedges and a 9 iron. About %d%% of Amateur swings land in the bay aimed at.'%(min(yd(z) for z in Z if z['col']<3),max(yd(z) for z in Z if z['col']<3),round(nearA*100)),
 'K, the keystone: the pale block under the control tower. It is not a target. It is what you are both protecting.',
 'The far wing (bays 7 to 12): %d to %d yd, an 8 iron to a 4 iron, about %d%%. From ledge 2 these are the easy ones.'%(min(yd(z) for z in Z if z['col']>2),max(yd(z) for z in Z if z['col']>2),round(farA*100)),
 'Upper tier lands 8 m above you; lower tier 8 m below, with the pool under it for anything short.',
 'B, the cement barge: mid-stream at %d yd from either ledge. You land the ball in its open hopper.'%yd(B)],8.4,470)
notes(yb+16,mx,W-36)
c.show_page()
# 5
header('How this scene plays, and what to decide','Green dot = you picked it. Red dot = my proposal, with numbers to react to. None of it is built.')
cw=350; x=36; y=92
text(x,y,'What you have picked',11,True)
y=bullets(x,y+16,[
 ('D','A mirrored canyon with a ledge on each side: with two players one on each; a third joins player 1’s side, a fourth player 2’s.'),
 ('D','The barge directly in the middle, and a longer shot is fine.'),
 ('D','The hitting range back to about 90 to 200 yd, as book 1.'),
 ('D','Co-op with other people is online only, for all of these games. Playing locally, the option to add one or more computer partners.'),
 ('D','From before: the run ends when a crack reaches the keystone; the barge’s effect is at the tanker’s level.')],8.4,cw)
y+=6; text(x,y,'My proposals',11,True)
y=bullets(x,y+16,[
 ('P','The barge at %d yd with a hopper 9 m across: %d%% of Amateur swings, %d%% Beginner (the tanker’s beacon is 33%%). A 52° wedge at about nine tenths of a swing. Other hopper sizes flown: 6 m %d%%, 8 m %d%%, 10 m %d%%.'%(yd(B),round(bg['A']*100),round(bg['B']*100),BA[6.0],BA[8.0],BA[10.0])),
 ('P','Grout: leaks at stages 1 and 2 are sealed, stage 3 leaks drop to stage 1, then 3 minutes to mix the next batch. One barge and one reload shared by both sides.'),
 ('P','Leaks, cracks and stages as book 1: weep, jet, gusher at 25 s each; a crack then takes 25 s to reach the next bay inward. An outer leak left alone brings the dam down in about 3¾ minutes.'),
 ('P','Playing alone you stand on ledge 1 and the far wing is the hard one (%d%% against %d%% on your own). A computer partner stands on ledge 2 and works its own wing first.'%(round(farA*100),round(nearA*100))),
 ('P','Computer partners for all three scenes: up to three, each at a level you pick, swinging about as often as a person would at the most urgent trouble. In the gophers and the fire they stand beside you.')],8.4,cw)
x=410; y=92
text(x,y,'What getting the range back cost',11,True)
y=para(x,y+16,'The range of book 1 comes from standing beyond the end of the dam and looking along it. Mirrored, that puts the two ledges %d yd apart, so a barge in the middle can’t be nearer than about 104 yd. I put it a little up the pool at %d yd so it sits in the same view as the dam, low to your right.'%(APART,yd(B)),8.4,346)
y=para(x,y+6,'At that distance a 6 m hopper is hit by only %d%% of Amateur swings, so I drew it 9 m across (%d%%) on a bigger barge. It is no longer a short shot: about as far as your own outer bays, but far below them and on its own.'%(BA[6.0],round(bg['A']*100)),8.4,346)
y=para(x,y+6,'The bays: all one size, %d m along the dam, and %d%% Amateur and %d%% Beginner over the whole dam. You can’t see the other ledge without turning; you would see your partner’s ball arcing in from that side.'%(round(Z[0]['rx']*2),round(O['all']['A']*100),round(O['all']['B']*100)),8.4,346)
y+=10; text(x,y,'Questions for you',11,True)
y=bullets(x,y+16,[
 'Yesterday’s build lets two to four people in the room take a swing each. If co-op with people is online only, should that come out, leaving local play as you plus computer partners?',
 'Alone with no computer partner: stay on ledge 1, or let you walk between the ledges?',
 'The barge: %d yd and a 9 m hopper, about 1 swing in 3. Right, or would you rather it stayed small and rare (6 m, about 1 in 7)?'%yd(B),
 'Should a ball that lands on the keystone block do anything?',
 'A clear mountain morning as drawn, or something moodier?'],8.4,346)
y+=6; text(x,y,'What comes next',11,True)
para(x,y+16,'Your notes, then the dam is built into Trouble Shooters as a third scene, ported from this grey-box. Online co-op and computer partners are their own pieces of work after that.',8.4,346)
c.show_page(); surf.finish(); print('ok')
