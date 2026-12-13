# Carnival Derby, Clown scene grey-box book 1 (white landscape pages). Run after shoot.mjs (SCENE=clown.html) and clown-odds.mjs --json.
import json, cairocffi as cairo
W,H=792,612; OUT='out/Carnival-Derby-Rocket-book-1.pdf'; O=json.load(open('rocket-odds.json'))
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83)
COLS=[(0.78,0.22,0.18),(0.18,0.44,0.71),(0.88,0.66,0.16),(0.25,0.56,0.33)]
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
    for ln in wrap(s,sz,mw,b): text(x,y,ln,sz,b,color); y+=sz*1.4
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
    text(36,H-22,'VibeGolf · Carnival Derby · the Rocket scene · book 1 · 13 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def cols3(y,items,cw=228):
    for i,(t,b) in enumerate(items):
        x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,8.6,cw)
pc=lambda v:'%d%%'%round(v*100)

LV=['beginner','amateur','pro','tour']; NAME={'beginner':'Beginner','amateur':'Amateur','pro':'Pro','tour':'Tour'}
# 1
header('The Rocket scene: the view from your bay','The third scene for the race game: a launch site at dawn, from where you hit. A dressed mock-up, not final art. Nothing in the game has changed.')
h=image('out/rocket-mockup-tee.png',36,80,720)
cols3(80+h+20,[('Fuel your rocket','Four rockets stand on the launch ridge with their service towers, one per lane; you are lane 2 (blue), hitting from the roof of the launch control blockhouse. Three fuel pads run up your lane, each with a fuel sphere beside it.'),
 ('Three stages, in order','Land on the lit pad to pump fuel: anywhere on it is one pump, the coloured centre two. Four pumps fill a stage; then the next pad lights, further out. Here you have filled stage 1 (the tick) and are on stage 2; lane 4 is already on stage 3.'),
 ('Lift-off','A filled stage frosts over and vents, and its four lamps light on the tower. Fill all three and your rocket launches: first off the pad wins. The ground steps up toward the ridge so the three pads sit one above the other in your view.')])
c.show_page()
# 2
header('Over your shoulder, and the ladder','The launch site from above and behind lane 1, then the distances each player would get.')
h=image('out/rocket-mockup-over.png',36,78,440)
x0=500; y0=92; text(x0,y0,'The numbers (as drawn and flown)',11,True)
rows=[('Pads','100, 140 and 180 yd out'),('Clubs','a wedge, a 9 iron, a 5 iron'),('','(the game\'s amateur)'),('Pad size','22, 28 and 34 yd across'),('','for the Amateur'),('Centre','the middle 40%: two pumps'),('A stage','4 pumps'),('Your bay','14 m above the first pad'),('The ground','steps up 3 m, then 6 m more,'),('','then the ridge 16 m up'),('Pads','tipped 12, 17 and 22% to you'),('Rockets','232 yd out, 105 m tall')]
for i,(a,b) in enumerate(rows): text(x0,y0+18+i*13,a,8.4,True); text(x0+64,y0+18+i*13,b,8.4)
py=78+h+30; text(36,py,'Scaled per player (your pick): the same three clubs for everyone',11,True)
para(36,py+15,'Proposed: stage 1 is a wedge, stage 2 an 8 iron, stage 3 a 5 iron, at each player\'s own distances (from their bag once they have 8 shots with a club, else from their level). By level it would start as:',8.6,700,GREY)
tx=[36,150,250,350,450]; ty=py+50
for j,hd in enumerate(['Level (driver carry)','Stage 1','Stage 2','Stage 3','Last pad is their']): text(tx[j],ty,hd,8.6,True)
line(36,ty+5,560,ty+5)
for i,(nm,a,b,d,cl) in enumerate([('Junior (120 yd)',60,70,85,'5 iron'),('Short (170)',85,100,120,'5 iron'),('Average (215)',105,125,150,'5 iron'),('Long (255)',125,150,180,'5 iron'),('Tour (285)',140,165,200,'5 iron')]):
    yy=ty+19+i*13.5
    for j,v in enumerate([nm,'%d yd'%a,'%d yd'%b,'%d yd'%d,cl]): text(tx[j],yy,v,8.6)
para(580,ty,'The odds on the next page are flown at 100 / 140 / 180 yd, close to the Long row. Pads grow with distance, so the hit rate holds.',8.2,170,GREY)
c.show_page()
# 3
header('Pads and odds','Flown with the game\'s physics and its amateur miss (4,000 swings a case), by where the ball lands. Each level is flown with that player\'s own scatter (Beginner 1.5x the game\'s amateur, Pro 0.65x, Tour 0.42x: my assumption until there is play data).')
y0=98; text(36,y0,'Each player\'s three pads, and what a swing does',11,True)
for i,k in enumerate(LV):
    L=O['levels'][k]; cx=36+70+i*182; cl=COLS[i]; yy=y0+26
    for s in range(3):
        r=L['R'][s]*1.15; cxs=cx-48+s*48; cy=yy+34
        col((0.15,0.15,0.16)); c.arc(cxs,cy,r,0,6.2832); c.fill(); col((0.84,0.83,0.79)); c.arc(cxs,cy,r*0.88,0,6.2832); c.fill(); col(cl); c.arc(cxs,cy,r*0.4,0,6.2832); c.fill()
        text(cxs,cy+3,str(s+1),7.5,True,(1,1,1),'c')
    text(cx,yy+78,NAME[k],10,True,align='c'); text(cx,yy+90,'%d / %d / %d yd across'%tuple(round(v*2) for v in L['R']),8,color=GREY,align='c')
    by=yy+100
    for s in range(3):
        p=L['ps'][s]; y2=by+s*13; text(cx-62,y2+7,'stage %d'%(s+1),7.6); col((0.94,0.94,0.95)); c.rectangle(cx-22,y2,60,8); c.fill(); col((0.75,0.72,0.66)); c.rectangle(cx-22,y2,60*(1-p[0]),8); c.fill(); col(cl); c.rectangle(cx-22,y2,60*p[2],8); c.fill(); text(cx+42,y2+7,pc(1-p[0]),7.6,True)
    text(cx,by+52,'swings a stage %.1f / %.1f / %.1f'%tuple(L['per']),8,align='c'); text(cx,by+65,'lift-off in %.1f swings'%L['swings'],8.8,True,align='c'); text(cx,by+77,'(8 races in 10: %d to %d)'%(L['p10'],L['p90']),7.6,color=GREY,align='c')
text(36,y0+222,'Bars: on the pad (the coloured part is the centre, two pumps).',7.8,color=GREY)
y=y0+250; line(36,y-12,W-36,y-12)
text(36,y,'How big a stage should be (Amateur)',11,True)
for i,(a,b) in enumerate([('2 pumps a stage','6.7 swings to lift-off, about 2 1/4 minutes'),('3 pumps','9.8 swings, about 3 1/4 minutes: nearest the Derby\'s 8.5'),('4 pumps (as drawn)','12.8 swings, about 4 1/4 minutes: nearest the Clown\'s 13'),('5 pumps','15.8 swings, about 5 1/4 minutes')]): text(36,y+16+i*14,a,8.6,True); text(190,y+16+i*14,b,8.6)
y+=88; line(36,y-12,W-36,y-12); text(36,y,'Who wins',11,True); m=O['matchups']
rows=[('Beginner v Tour, pads per player','Beginner %s · Tour %s · level on swings %s'%(pc(m['beginner v tour'][0]),pc(1-sum(m['beginner v tour'])),pc(m['beginner v tour'][1]))),
 ('Amateur v Pro, pads per player','Amateur %s · Pro %s · level %s'%(pc(m['amateur v pro'][0]),pc(1-sum(m['amateur v pro'])),pc(m['amateur v pro'][1]))),
 ('Beginner v Tour, same pads','Beginner %s (the Tour player needs about %d swings, the Beginner %d)'%(pc(m['same'][0]),round(O['sameSw'][1]),round(O['sameSw'][0])))]
for i,(a,b) in enumerate(rows): text(36,y+16+i*14,a,8.6,True); text(250,y+16+i*14,b,8.6)
para(36,y+64,'The steadiest of the three scenes: nearly every swing pumps something, so the better player wins about as often as in the Derby (2 races in 3) and races finish within a few swings of each other.',8.4,700,GREY)
c.show_page()
# 4
header('The three scenes side by side, and what to decide','One tile with a scene picker. Each is a race to fill something, online or against the computer.')
cols3(84,[('1 · The toy Derby','Land on your ring, 140 yd: dot +3, inner +2, outer +1. First horse past the post at 12. About 8-9 swings. One club all race.'),
 ('2 · The Clown','Fly a 150 yd shot into the mouth. Hits in a row pay +1, +2, +3. First balloon to pop at 12. About 13 swings. Streaky; one club all race.'),
 ('3 · The Rocket','Land on three pads in order, a wedge, a mid iron, a long iron. Four pumps a stage. About 13 swings. Steady, and you change club twice.')])
y=178; line(36,y-14,W-36,y-14); text(36,y,'Questions for you',12,True); y+=20
QS=[('1','How big is a stage?','Four pumps is about 13 swings, like the Clown. Options: 4 as drawn; 3 (about 10 swings, like the Derby); or fewer pumps on the far pad (4, 3, 2) so the last stage isn\'t a slog.'),
 ('2','Is a 5 iron the right last club?','The far pad is the hardest shot in the three scenes. Options: wedge / 8 iron / 5 iron as proposed; a shorter ladder (wedge / 9 iron / 7 iron); or a longer one that ends on a hybrid or wood.'),
 ('3','The stepped ground and tipped pads','A real launch site is flat, but flat pads at 100-180 yd are slivers that hide each other. I stepped the ground up 16 m to the ridge and tipped each pad toward you. Options: as drawn; flatter and less readable; or stack the pads up the towers instead.'),
 ('4','Does the launch site read right?','Options: as drawn (dawn, the sea behind, the assembly building, a countdown clock); night under floodlights; or bright midday. And should the other three rockets be this close, or spread wider apart?'),
 ('5','What happens to the losers\' rockets?','Options: they stay on the pad; they launch late in finishing order; or the countdown clock runs down and they scrub.')]
for n,t,b in QS:
    text(36,y,n,11,True,COLS[0]); text(54,y,t,9.6,True); y=para(54,y+13,b,8.6,W-100)+9
c.show_page(); surf.finish(); print(OUT)
