import json, math, subprocess, cairocffi as cairo
W,H=792,612; OUT='Greenkeepers-Nightmare-grey-box-book.pdf'
O=json.load(open('odds.json'))
G=json.loads(subprocess.check_output(['node','-e',"require('./course.js');console.log(JSON.stringify({G:GK.G,L:GK.LINKS}))"]))
LINKS=G['L']; G=G['G']
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83); RED=(0.84,0.16,0.13); GRN=(0.25,0.55,0.3); BRN=(0.55,0.36,0.2)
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
    text(36,H-22,'VibeGolf · Greenkeeper’s Nightmare · grey-box book 1 · 12 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def notes(y0,x0=36,x1=W-36):
    text(x0,y0,'Notes',8,True,GREY); y=y0+18
    while y<H-40: line(x0,y,x1,y,LIGHT,0.5); y+=18
def bar(x,y,w,h,f,colr,label): col((0.94,0.94,0.95)); c.rectangle(x,y,w,h); c.fill(); col(colr); c.rectangle(x,y,w*f,h); c.fill(); text(x+w+5,y+h-1.5,label,7.5,True)
YD=0.9144
# 1
header('Greenkeeper’s Nightmare: the view from the barn','A 3D grey-box of the idea, from where you hit. Shapes and layout only: no art yet. Nothing in the game has changed.')
h=image('tee.png',36,80,720)
y=80+h+20; cw=228
for i,(t,b) in enumerate([('You hit from the greenkeeper’s barn','The open doorway frames the view: door posts, the header with tools hung from it, flag poles on one side and the mower on the other. The barn stands at the top of a long slope, so the whole course lies below you.'),
    ('A valley of greens, not a hillside','Twelve greens at different heights and depths: two on spurs just below the barn, an island in the pond, shelves cut into both side hills, and three climbing the far slope toward the clubhouse. Wooded hills wrap round both sides.'),
    ('Land it on the green','A gopher digs up a green; you land a ball on that green to chase it off. Hitting the gopher itself on the full is a bonus. Five greens are shown under attack here, with the dark trails where gophers are tunnelling to the next green.')]):
    x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,8.6,cw)
c.show_page()
# 2
header('Over your shoulder','The same scene from above and behind the barn, to show the depth: the slope falling away from the doors, the pond and island at the bottom, shelves on the side hills, the far greens and the clubhouse.')
h=image('over.png',36,80,720)
text(W/2,80+h+18,'Light ovals are the greens (paler ones are under attack). White patches are bunkers. Brown trails are gopher tunnels between neighbouring greens.',8.2,color=GREY,align='c')
c.show_page()
# 3
header('From above, and the numbers','Twelve greens from %d to %d yd, every one below the barn (between %d and %d m down), so you look onto each putting surface.'%(round(min(math.hypot(g['x'],g['d']) for g in G)/YD),round(max(math.hypot(g['x'],g['d']) for g in G)/YD),round(-max(g['y'] for g in G)),round(-min(g['y'] for g in G))))
h=image('aerial.png',36,80,400)
x=456; y=90
text(x,y,'The twelve greens',11,True); y+=16
cols=[('#',10,'r'),('Green',16,'l'),('yd',112,'r'),('Drop',142,'r'),('Size, m',190,'r'),('Club',222,'r'),('Amateur',262,'r'),('Beginner',300,'r')]
for lbl,dx,al in cols: text(x+dx,y,lbl,6.6,True,GREY,al)
line(x,y+4,x+300,y+4)
for g in G:
    o=O[str(g['n'])]; y+=13.2
    text(x+10,y,str(g['n']),7.6,True,align='r'); text(x+16,y,g['name'],7.6)
    text(x+112,y,'%d'%round(math.hypot(g['x'],g['d'])/YD),7.6,align='r'); text(x+142,y,'%d m'%round(-g['y']),7.6,align='r')
    text(x+190,y,'%d × %d'%(round(g['rx']*2),round(g['rd']*2)),7.6,align='r'); text(x+222,y,o['club'].replace('°','°'),7.6,align='r')
    text(x+262,y,'%d%%'%round(o['A']*100),7.6,True,align='r'); text(x+300,y,'%d%%'%round(o['B']*100),7.6,align='r'); line(x,y+4,x+300,y+4,LIGHT,0.3)
y+=12; para(x,y,'Club is the tour-stock club a simulated swing used. Amateur and Beginner are how often a decent amateur’s swing at that green lands on it (Beginner greens are 1.3 times the size).',7.2,300,GREY)
yy=80+h+24
text(36,yy,'Swings that do the job',11,True); yy+=8
text(36,yy+8,'Simulated decent amateur, game physics, aiming at each green in turn.',7.2,color=GREY); yy+=18
for lbl,f,cl in (('Tin Gallery today (hits a target)',0.15,GREY),('Shooting Gallery camp, Amateur',0.32,GREY),('This course, Amateur (lands on the green)',O['all']['A'],RED),('This course, Beginner',O['all']['B'],RED),('Hits the gopher itself on the full',O['all']['gopher'],BRN)):
    text(36,yy+8.5,lbl,7.6); bar(36+190,yy,150,10,f,cl,'%d%%'%round(f*100)); yy+=15
yy+=8
para(36,yy+8,'A fix has to be likelier here than a hit in the gallery, because a miss lets the gopher spread. The two greens by the barn are short pitches (about 50 and 60 yd); you found those hard in Golf Zombies, so watch them in your play data.',8.2,400)
y+=44
text(x,y,'Two things this grey-box bends',11,True)
y=para(x,y+15,'The greens tilt toward the barn by 3 to 7 degrees, more than a real green, so each one reads as a clear target. A ball would roll back off the steeper ones, so the fix is counted where the ball lands.',8.2,300)
para(x,y+4,'Gophers and flags are drawn bigger the further away they are, so they read at 200 yd. The gopher is a simple stand-in figure.',8.2,300)
c.show_page()
# 4
header('The greens, numbered, and the tunnel map','Same view with numbers. On the map, a line is a tunnel: the two greens it joins are neighbours, and a gopher left alone spreads along it.')
h=image('teenum.png',36,74,470)
# map
mx,my,mw,mh=530,74,226,300
col((0.97,0.98,0.96)); c.rectangle(mx,my,mw,mh); c.fill(); col(LIGHT); c.set_line_width(0.6); c.rectangle(mx,my,mw,mh); c.stroke()
sc=mh/250.0; X=lambda x: mx+mw/2+x*sc; Y=lambda d: my+mh-14-d*sc
col((0.62,0.8,0.92)); c.save(); c.translate(X(3),Y(101)); c.scale(24*sc,15*sc); c.arc(0,0,1,0,7); c.restore(); c.fill()
ACTIVE=[3,5,6,9,11]
for a,b in LINKS:
    A=G[a-1];B=G[b-1]; line(X(A['x']),Y(A['d']),X(B['x']),Y(B['d']),BRN,0.9)
for g in G:
    c.save(); c.translate(X(g['x']),Y(g['d'])); c.rotate(-g['rot']); c.scale(g['rx']*sc,g['rd']*sc); c.arc(0,0,1,0,7); c.restore()
    col((0.86,0.93,0.72) if g['n'] in ACTIVE else (0.72,0.9,0.6)); c.fill_preserve(); col(GRN); c.set_line_width(0.6); c.stroke()
    text(X(g['x']),Y(g['d'])+2.8,str(g['n']),7.5,True,align='c')
    if g['n'] in ACTIVE: col(RED); c.arc(X(g['x'])+g['rx']*sc*0.55,Y(g['d'])-g['rd']*sc*0.55,2.2,0,7); c.fill()
col((0.65,0.25,0.18)); c.rectangle(X(-10),Y(1),20*sc,9*sc); c.fill(); text(X(0),Y(-12)+2,'barn',6.5,color=GREY,align='c')
for d in (50,100,150,200):
    yy_=Y(d*YD); line(mx+3,yy_,mx+10,yy_,GREY,0.5); text(mx+12,yy_+2,'%d'%d,5.8,color=GREY)
text(mx+mw-4,my+10,'red dot = gopher on it',6.2,color=GREY,align='r')
para(mx,my+mh+12,'This map is also what the minimap (top right, as always) would show.',7,mw,GREY)
y0=74+h+22
text(36,y0,'What each set piece is doing',11,True)
bullets(36,y0+16,[
 '1 The Nursery and 2 Cart Barn: spurs on the slope just below the doors. Short pitches, and the closest things in view.',
 '3 The Island: the low point, in the pond, with a footbridge. 6 Creekside and 7 The Oak sit either side of it on the valley floor; the big oak is the landmark on the right.',
 '4 The Shelf and 5 The Knob: benches cut into the side hills. 8 High Terrace and 9 Crow’s Nest sit above them, the highest greens.',
 '10 The Saddle, 11 Home Green and 12 The Summit climb the far slope to the clubhouse and its clock tower on the skyline.'],8.4,470)
notes(470)
c.show_page()
# 5
header('How a run plays, and what to decide','Green dot = you picked it. Red dot = my proposal, with numbers to react to. None of it is built.')
cw=350; x=36; y=92
text(x,y,'The game',11,True)
y=bullets(x,y+16,[
 ('D','Co-op triage. Gophers dig up greens; you land a ball on the green to chase one off. Either counts: landing on the green, or hitting the gopher itself.'),
 ('D','Spread: a gopher left alone tunnels to a neighbouring green. You can land on the green it is heading for to cut it off.'),
 ('D','Claiming a target is optional, a way to tell your partner “mine”.'),
 ('D','Endless: it keeps escalating until you lose.'),
 ('D','You hit from the greenkeeper’s barn.'),
 ('P','Closeness: the gopher pops up at a random spot on the green. Land in the third of the green nearest it and it is gone. Elsewhere on the green knocks it back one stage. A direct hit removes it and scares the gophers on the neighbouring greens back a stage.'),
 ('P','Stages: a mound grows in three stages of 25 s. At 75 s the gopher tunnels on; the trail creeps along for the last 25 s, so you see where it is going.'),
 ('P','Losing: a green with a gopher on it for 2 minutes in all is ruined and closed. The run ends at the third ruined green. Score is gophers chased off, far greens worth more.'),
 ('P','Waves: wave 1 is two gophers, each wave adds one, with a 20 s calm between. From wave 6 the stages shorten, down to 15 s. With two players, each wave has half as many again.'),
 ('P','Alone it is the same game with solo wave sizes. Same room: you take turns, and the clock only runs while someone is over the ball.')],8.4,cw)
x=410; y=92
text(x,y,'Why those numbers',11,True)
y=para(x,y+16,'A swing takes about 20 s. At Amateur about %d%% of swings land on the green aimed at, so a player chases off a gopher roughly every 30 to 45 s. Two gophers with 75 s each is comfortable; by wave 5 (six gophers) one player cannot hold it alone and has to choose.'%round(O['all']['A']*100),8.4,346)
y+=10; text(x,y,'Questions for you',11,True)
y=bullets(x,y+16,[
 'Does the view from the barn feel like a place, the way the camp did? What is missing?',
 'Is hitting down into a valley right? Every green is 3 to 23 m below you, so shots carry a little further than on the flat.',
 'Tilted greens that count where the ball lands: fine for a mini game, or should greens hold a ball like real ones (they would read smaller from the barn)?',
 'Twelve greens: enough, or should there be more, smaller ones?',
 'The two short pitches by the barn: keep, or push everything past 80 yd?',
 'Gophers only, or other pests on other maps later (moles, geese, a runaway sprinkler)?',
 'Light: bright morning as drawn, or something else?'],8.4,346)
y+=6; text(x,y,'What comes next',11,True)
para(x,y+16,'Your notes on this book, then a second round if the layout needs it, then a build brief for a separate chat (blockout first, like the Shooting Gallery). Co-op online needs the same rooms the gallery race needs; solo and same-room can be built before them.',8.4,346)
notes(480)
c.show_page(); surf.finish(); print('ok')
