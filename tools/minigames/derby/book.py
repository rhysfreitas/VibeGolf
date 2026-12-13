# Carnival Derby grey-box book 1 (white landscape pages). Run after shoot.mjs and odds.mjs --json > odds.json.
import json, cairocffi as cairo
W,H=792,612; OUT='out/Carnival-Derby-grey-box-book-1.pdf'; O=json.load(open('odds.json'))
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
    text(36,H-22,'VibeGolf · Carnival Derby · grey-box book 1 · 12 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def cols3(y,items,cw=228):
    for i,(t,b) in enumerate(items):
        x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,8.6,cw)
pc=lambda v:'%d%%'%round(v*100)
# 1
header('Carnival Derby: the view from your bay','A 3D grey-box of the idea, from where you hit. Shapes and layout only, no art. Nothing in the game has changed.')
h=image('out/derby-greybox-tee.png',36,80,720)
cols3(80+h+20,[('A giant tin derby toy','You are shrunk onto a tabletop wind-up derby game on a games table (about x250: the toy is 70 cm wide, you are under a centimetre tall). Four bays side by side; you are in bay 2. A beer bottle, poker chips and a tumbler stand round it; the dartboard and a window are on the far wall.'),
 ('Your target, in your lane','One ring target per lane, 140 yd out, each at its player\'s size (here Beginner, Amateur, Pro, Tour, left to right). Your bay is 8 m above the playfield and the playfield tips up at the back, as a roll-a-ball table does, so the rings face you.'),
 ('The race is on the board','The lit board stands behind the targets, always in view. Gold dot +3, inner ring +2, outer ring +1; your horse gallops that many spaces. First past the post at 12 wins.')])
c.show_page()
# 2
header('Over your shoulder','The toy from above and behind bay 1: the raised bays, four lanes with their rails, the tipped back of the playfield, the board, and the things on the table round it.')
h=image('out/derby-greybox-over.png',36,80,720)
text(W/2,80+h+18,'White lines across the lanes are every 25 yd (50, 100 and 150 numbered). The key on the right is the toy\'s wind-up key.',8.2,color=GREY,align='c')
c.show_page()
# 3
header('From above, and the room','Left: the toy from straight above. Right: the whole games table, to show how small the toy is in its world.')
h=image('out/derby-greybox-aerial.png',36,80,352); h2=image('out/derby-greybox-room.png',404,80,352)
y=80+h+22; text(36,y,'The numbers',11,True); y+=16
rows=[('Bays and lanes','4, each 44 m (48 yd) wide between rails'),('Target','140 yd from the ball, 8 m below the bay'),('Playfield','level to 104 yd, then tips up 14% to the board'),
 ('Board','176 m wide, 55 m tall, 195 yd out; four tracks of 12 spaces'),('Rings, outer (across)','Beginner 44 yd · Amateur 32 · Pro 22 · Tour 15'),('Inner ring / gold dot','60% / 25% of the outer ring\'s width'),
 ('Scale','about x250 (Golf Bowling x30, Smallhaven x60)')]
for i,(a,b) in enumerate(rows):
    x=36 if i<4 else 404; yy=y+(i if i<4 else i-4)*15; text(x,yy,a,8.6,True); text(x+118,yy,b,8.6)
c.show_page()
# 4
header('Rings and odds','Flown with the game\'s physics and its amateur miss (4,000 swings a case). Each level is flown with that player\'s own scatter (Beginner 1.5x the game\'s amateur, Pro 0.65x, Tour 0.42x: my assumption, to be replaced by real play data).')
y0=98; text(36,y0,'Each player\'s rings at 140 yd, and what a swing scores',11,True)
LV=['beginner','amateur','pro','tour']; SHADE=[(0.86,0.86,0.87),None,None,None]
for i,k in enumerate(LV):
    L=O['levels'][k]; cx=36+60+i*182; cy=y0+78; sc=2.3; R=L['R']*sc; cl=COLS[i]
    col(cl); c.arc(cx,cy,R,0,6.2832); c.fill(); col((0.97,0.95,0.89)); c.arc(cx,cy,R*0.955,0,6.2832); c.fill(); col(cl); c.arc(cx,cy,R*0.6,0,6.2832); c.fill(); col((0.96,0.79,0.23)); c.arc(cx,cy,R*0.25,0,6.2832); c.fill()
    text(cx,cy+62,L['label'],10,True,align='c'); text(cx,cy+74,'%d yd across'%(L['R']*2),8.2,color=GREY,align='c')
    bx=cx-52; by=cy+86
    for j,(lab,v,cc) in enumerate([('+3 dot',L['p'][3],(0.96,0.79,0.23)),('+2 inner',L['p'][2],cl),('+1 outer',L['p'][1],(0.75,0.72,0.66)),('miss',L['p'][0],(0.6,0.6,0.62))]):
        yy=by+j*13; text(bx,yy+7,lab,7.6); col((0.94,0.94,0.95)); c.rectangle(bx+42,yy,60,8); c.fill(); col(cc); c.rectangle(bx+42,yy,60*v/0.6,8); c.fill(); text(bx+106,yy+7,pc(v),7.6,True)
    yy=by+60; text(cx,yy,'%.1f spaces a swing'%L['ev'],8.6,True,align='c'); text(cx,yy+12,'12 spaces in %.1f swings'%L['swings'],8.6,align='c'); text(cx,yy+23,'(8 races in 10: %d to %d)'%(L['p10'],L['p90']),7.6,color=GREY,align='c')
y=y0+268; line(36,y-12,W-36,y-12)
text(36,y,'Who wins',11,True); m=O['matchups']
rows=[('Beginner v Tour, rings per player','Beginner %s · Tour %s · level on swings %s'%(pc(m['beginner v tour'][0]),pc(1-m['beginner v tour'][0]-m['beginner v tour'][1]),pc(m['beginner v tour'][1]))),
 ('Amateur v Pro, rings per player','Amateur %s · Pro %s · level %s'%(pc(m['amateur v pro'][0]),pc(1-m['amateur v pro'][0]-m['amateur v pro'][1]),pc(m['amateur v pro'][1]))),
 ('Beginner v Tour, same 32 yd ring','Beginner %s (the Tour player needs about 5 swings, the Beginner 14)'%pc(m['same'][0]))]
for i,(a,b) in enumerate(rows): text(36,y+16+i*14,a,8.6,True); text(232,y+16+i*14,b,8.6)
para(36,y+64,'So per-player rings make it a race, with the better player still ahead about 2 races in 3. "Level on swings" would be decided online by who swings first.',8.4,700,GREY)
y+=92; line(36,y-14,W-36,y-14)
x=36; text(x,y,'If the target were nearer or further (Amateur, 32 yd ring)',11,True)
for i,(yd,d) in enumerate(O['dists'].items()):
    yy=y+17+i*13; text(x,yy,'%s yd (%s)'%(yd,d['club']),8.6,yd=='140'); col((0.94,0.94,0.95)); c.rectangle(x+78,yy-7,150,8); c.fill(); col(COLS[1]); c.rectangle(x+78,yy-7,150*d['ev']/2.2,8); c.fill(); text(x+234,yy,'%.2f a swing · miss %s'%(d['ev'],pc(d['p'][0])),8.2,yd=='140')
c.show_page()
# 5
header('How a race plays, and what to decide','Online, or against the computer. No same-room turns.')
cols3(84,[('Online','Everyone swings on their own device at their own pace; each hit moves that horse on every screen. With about a swing every 20 s, 12 spaces takes an Amateur 8 or 9 swings: about 3 minutes. Needs the rooms from Online part B.'),
 ('Against the computer','One to three computer horses swing on a steady clock (every 20 s proposed) at the skill you pick. Proposed: Rookie 1.1 spaces a swing (finishes in about 3:40), Regular 1.4 (2:55), Sharp 1.6 (2:30). You see their balls land in their lanes.'),
 ('What each swing shows','Your ball lands, the ring it found flashes with +1, +2 or +3, and your horse gallops on the board. A near miss says how far ("4 yd long"). The finish: the winner\'s horse crosses the post, the bulbs chase, the toy\'s bell rings.')])
y=196; line(36,y-14,W-36,y-14); text(36,y,'Questions for you',12,True); y+=20
QS=[('1','Is 8 to 9 swings the right length?','The rings came out more generous than my first guess (1.5 spaces a swing, not 1). Options: keep 12 spaces (about 3 min); go to 16 (about 4 min); or tighten the rings by a quarter (Amateur 24 yd across: about 1.1 a swing, 12 swings, misses up from 16% to 34%).'),
 ('2','One distance, or does it change?','140 yd is a 9 iron for the game\'s amateur. Options: always 140; pick the distance on the start screen (100 / 140 / 180); or each player\'s distance set from their own bag, so everyone hits the same club.'),
 ('3','Does the look read as a giant toy?','From the bay you mostly see the toy and the wall. Options: as drawn; bigger things closer (a hand of cards leaning on the rail, a dice tower beside your bay); or a smaller scale (x100) so the room\'s furniture looms.'),
 ('4','The tipped playfield and raised bay','They make the rings readable from the tee (a flat target 140 yd away is a sliver). The cost: a ball that lands short runs back down. Options: as drawn; flatter (7%); or flat with rings stood up like dartboards.'),
 ('5','The computer racer','Is a 20 s clock right for how fast you swing with the R10? It could instead learn your own pace from play data.')]
for n,t,b in QS:
    text(36,y,n,11,True,COLS[0]); text(54,y,t,9.6,True); y=para(54,y+13,b,8.6,W-100)+9
c.show_page(); surf.finish(); print(OUT)
