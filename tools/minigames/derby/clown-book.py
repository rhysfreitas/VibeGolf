# Carnival Derby, Clown scene grey-box book 1 (white landscape pages). Run after shoot.mjs (SCENE=clown.html) and clown-odds.mjs --json.
import json, cairocffi as cairo
W,H=792,612; OUT='out/Carnival-Derby-Clown-grey-box-book-3.pdf'; O=json.load(open('clown-odds.json'))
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
    text(36,H-22,'VibeGolf · Carnival Derby · the Clown scene · book 3 · 13 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def cols3(y,items,cw=228):
    for i,(t,b) in enumerate(items):
        x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,8.6,cw)
pc=lambda v:'%d%%'%round(v*100)
# 1
header('The Clown scene: the view from your bay','Round 3: the booth moved back, so it is about a 150 yd shot (book 2 was a 120 yd one). Still a mock-up. Nothing in the game has changed.')
h=image('out/clown-greybox-tee.png',36,80,720)
cols3(80+h+20,[('Into the clown\'s mouth','You hit from the booth\'s counter, between two water cannons, under its scalloped awning. Four giant clown heads sit on the back shelf 130 yd out, one per lane; you are bay 2 (blue). You hit a 150 yd shot and it flies into your clown\'s mouth on the way down, 14 m above your mat: hit in the air, not landed on.'),
 ('Hold the stream','Only the mouth counts. Hits in a row build like a held water gun: the first puffs your balloon +1, the second in a row +2, the third and every one after +3. A miss drops you back to +1. The lamps beside each head count the puffs.'),
 ('First balloon to pop','Each balloon swells on its clown\'s hat toward the hoop above it; 12 puffs and it pops. Each player\'s mouth is their own size (here Beginner, Amateur, Pro, Tour, left to right), so the hit rate is about the same for everyone.')])
c.show_page()
# 2
header('Over your shoulder, and from the side','The whole booth from above and behind bay 1 at dusk, prize walls down both sides, then the shot in profile.')
h=image('out/clown-greybox-over.png',36,78,470)
x0=530; y0=96; text(x0,y0,'The numbers',11,True)
rows=[('Heads','44 m wide, 49 m tall, 57 m apart'),('Mouth','130 yd out, centre 14 m up'),('The shot','150 yd (the game\'s 7 iron)'),('Mouths (w x h)','Beginner 28.6 x 19.5 m'),('','Amateur 19.5 x 13 m'),('','Pro 13 x 8.6 m'),('','Tour 8.3 x 5.6 m'),('Balloon','12 puffs to the hoop'),('Lens','56° (the Derby 46°), so the'),('','sign and balloons stay in frame'),('From the tee','everything is 1.3x further and'),('','1.3x bigger, so it looks the same'),('','size; the mouth sits a little lower')]
for i,(a,b) in enumerate(rows): text(x0,y0+18+i*13.5,a,8.4,True); text(x0+78,y0+18+i*13.5,b,8.4)
# side profile
py=78+h+34; text(36,py-10,'In profile: a 150 yd shot through the mouth (the Amateur\'s, 13 m tall)',10,True)
sx=4.6; gx=70; gy=py+140; sy=4.6
line(gx-20,gy,gx+155*sx*0.9144+10,gy,GREY,0.8)
for yd in (0,25,50,75,100,130,150):
    X=gx+yd*0.9144*sx; line(X,gy,X,gy+4,GREY,0.6); text(X,gy+14,'%d yd'%yd,7.4,color=GREY,align='c')
col(COLS[1]); c.set_line_width(1.4); first=True
for d,yv in O['path']:
    X=gx+d*sx; Y=gy-yv*sy
    c.move_to(X,Y) if first else c.line_to(X,Y); first=False
c.stroke()
mx=gx+130*0.9144*sx; my=gy-O['height']*sy
col((0.96,0.95,0.91)); c.arc(mx+11.7*sx,gy-19.5*sy,24.7*sy*0.52,0,6.2832); c.fill_preserve(); col(LIGHT); c.set_line_width(0.6); c.stroke()
col((0.76,0.16,0.13)); c.set_line_width(3); c.move_to(mx,my-6.5*sy); c.line_to(mx,my+6.5*sy); c.stroke()
text(mx+6,my-6.5*sy-4,'mouth: 14 m up',7.6,True); text(mx+11.7*sx,gy-33*sy,'head',7.4,color=GREY,align='c')
col(INK); c.arc(gx,gy,2,0,6.2832); c.fill(); text(gx,gy-8,'you',7.6,True,align='c')
text(gx+94*0.9144*sx,gy-24.5*sy,'peak 22 m at about 95 yd',7.4,color=GREY,align='c')
c.show_page()
# 3
header('Mouths and odds','Flown with the game\'s physics and its amateur miss (4,000 swings a case), counting where the ball crosses the mouth\'s plane. Each level is flown with that player\'s own scatter (Beginner 1.5x the game\'s amateur, Pro 0.65x, Tour 0.42x: my assumption until there is play data).')
y0=98; text(36,y0,'Each player\'s mouth at 130 yd, and how long a race is',11,True)
for i,k in enumerate(['beginner','amateur','pro','tour']):
    L=O['levels'][k]; cx=36+70+i*182; cy=y0+62; sc=3.3; cl=COLS[i]
    c.save(); c.translate(cx,cy); c.scale(L['w']/2*sc+5,L['h']/2*sc+5); col((0.76,0.16,0.13)); c.arc(0,0,1,0,6.2832); c.fill(); c.restore()
    c.save(); c.translate(cx,cy); c.scale(L['w']/2*sc,L['h']/2*sc); col((0.14,0.08,0.08)); c.arc(0,0,1,0,6.2832); c.fill(); c.restore()
    text(cx,cy+52,L['label'],10,True,align='c'); text(cx,cy+64,'%g x %g m'%(L['w'],L['h']),8.2,color=GREY,align='c')
    bx=cx-56; by=cy+76; text(bx,by+7,'in the mouth',7.6); col((0.94,0.94,0.95)); c.rectangle(bx+58,by,50,8); c.fill(); col(cl); c.rectangle(bx+58,by,50*L['p'],8); c.fill(); text(bx+112,by+7,pc(L['p']),7.6,True)
    text(cx,by+26,'12 puffs in %.1f swings'%L['swings'],8.6,True,align='c'); text(cx,by+38,'(8 races in 10: %d to %d)'%(L['p10'],L['p90']),7.6,color=GREY,align='c')
y=y0+212; line(36,y-12,W-36,y-12)
text(36,y,'What the streak does (Amateur, 54% in the mouth)',11,True)
G=O['goals']; rows=[('Balloon of 12, streak +1 / +2 / +3','%.1f swings (8 races in 10: %d to %d), about 4 1/2 minutes'%(G['12']['swings'],G['12']['p10'],G['12']['p90'])),
 ('Balloon of 10','%.1f swings (%d to %d), about 4 minutes'%(G['10']['swings'],G['10']['p10'],G['10']['p90'])),
 ('Balloon of 8','about 10 swings, 3 1/2 minutes: nearest the Derby\'s 8.5'),
 ('For comparison: no streak, +2 a hit','%.1f swings to 12'%O['flat'])]
for i,(a,b) in enumerate(rows): text(36,y+16+i*14,a,8.6,True); text(250,y+16+i*14,b,8.6)
para(36,y+78,'The streak makes races swing more than the Derby\'s rings do: three in a row is 6 puffs, half a balloon, and a cold spell is nothing at all. A race can be over in 7 swings or take 21. That is the water-gun feel; it also means luck decides more.',8.4,700,GREY)
y+=122; line(36,y-12,W-36,y-12); text(36,y,'Who wins',11,True); m=O['matchups']
rows=[('Beginner v Tour, mouths per player','Beginner %s · Tour %s · level on swings %s'%(pc(m['beginner v tour'][0]),pc(1-sum(m['beginner v tour'])),pc(m['beginner v tour'][1]))),
 ('Amateur v Pro, mouths per player','Amateur %s · Pro %s · level %s'%(pc(m['amateur v pro'][0]),pc(1-sum(m['amateur v pro'])),pc(m['amateur v pro'][1]))),
 ('Beginner v Tour, same 19.5 x 13 m mouth','Beginner %s (the Tour player needs about %d swings, the Beginner %d)'%(pc(m['same'][0]),round(O['sameSw'][1]),round(O['sameSw'][0])))]
for i,(a,b) in enumerate(rows): text(36,y+16+i*14,a,8.6,True); text(250,y+16+i*14,b,8.6)
para(36,y+64,'With per-player mouths this scene is close to a coin flip between any two players (the Derby still leans to the better one, about 2 races in 3).',8.4,700,GREY)
c.show_page()
# 4
header('The three scenes, and what to decide','One tile with a scene picker (your pick). Each scene is a race to fill something, online or against the computer, with its own twist.')
cols3(84,[('1 · The toy Derby','Land on your ring, 140 yd: dot +3, inner +2, outer +1. First horse past the post at 12. About 8-9 swings. Steady: almost every swing moves you. (Book 1.)'),
 ('2 · The Clown','Fly a 150 yd shot into the mouth. Hits in a row pay +1, +2, +3. First balloon to pop at 12. About 13 swings as drawn. Streaky: hot runs and cold spells.'),
 ('3 · The Rocket (next book)','Three stages, your pick: fill stage 1 on a near pad (about 100 yd), then stage 2 (140), then stage 3 (180), a club ladder; a full rocket blasts off. Not drawn or flown yet.')])
y=186; line(36,y-14,W-36,y-14); text(36,y,'Questions for you',12,True); y+=20
QS=[('1','How long should the balloon take?','As drawn it is about 13 swings, half as long again as the Derby. Options: a balloon of 8 (about 10 swings); a balloon of 10 (12 swings); keep 12 and let this be the long scene.'),
 ('2','Is the streak too swingy?','A race runs anywhere from 7 to 21 swings. Options: as drawn (+1, +2, +3); gentler (+2 for any hit, +3 from the second in a row); or a miss drops you one step instead of back to the start.'),
 ('3','Should the face count for anything?','You picked only the mouth. A ball that hits the face could still do something that isn\'t points: the clown honks, or your streak is kept (not grown). Or leave it as nothing.'),
 ('4','Does the booth read right?','Options: as drawn (dusk, lit by its own bulbs); full daylight; full night; (The distance is settled: about a 150 yd shot, your pick.)'),
 ('5','A name for the tile','It now holds a derby, clowns and a rocket. Options: keep Carnival Derby; Photo Finish; Race Day; or your own.')]
for n,t,b in QS:
    text(36,y,n,11,True,COLS[0]); text(54,y,t,9.6,True); y=para(54,y+13,b,8.6,W-100)+9
c.show_page(); surf.finish(); print(OUT)
