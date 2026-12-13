import json, math, subprocess, cairocffi as cairo
W,H=792,612; OUT='Team-Triage-Wildfire-grey-box-book.pdf'
O=json.load(open('odds.json'))
D=json.loads(subprocess.check_output(['node','-e',"require('./course.js');console.log(JSON.stringify({Z:WF.Z,L:WF.LINKS,B:WF.BEACON}))"]))
LINKS=D['L']; Z=D['Z']; B=D['B']
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83); RED=(0.84,0.16,0.13); GRN=(0.25,0.55,0.3); ORG=(0.93,0.45,0.1)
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
    text(36,H-22,'VibeGolf · Team Triage · Wildfire scene · grey-box book 1 · 12 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def notes(y0,x0=36,x1=W-36):
    text(x0,y0,'Notes',8,True,GREY); y=y0+18
    while y<H-40: line(x0,y,x1,y,LIGHT,0.5); y+=18
def bar(x,y,w,h,f,colr,label): col((0.94,0.94,0.95)); c.rectangle(x,y,w,h); c.fill(); col(colr); c.rectangle(x,y,w*f,h); c.fill(); text(x+w+5,y+h-1.5,label,7.5,True)
YD=0.9144; yd=lambda g: round(math.hypot(g['x'],g['d'])/YD)
ob=O['0']
# 1
header('Team Triage, scene 2: Wildfire. The view from the helipad','A 3D grey-box of the idea, from where you hit. Shapes and layout only: no art yet. Nothing in the game has changed.')
h=image('tee.png',36,80,720)
y=80+h+20; cw=228
for i,(t,b) in enumerate([('You hit from a helipad on the ridge','Open sky, no roof. The helicopter is parked on your left with a rotor blade across the top of the view, its water bucket beside it; the windsock on your right shows the wind. The pad sits at the top of a long slope above the canyon.'),
    ('A canyon town with fire on every side','The town, its church and water tower lie in the canyon bottom by a small lake. Twelve sectors ring it: two shelves below the pad, the mine and the ranch on the near spurs, the powerline and the quarry on the far spurs, and four up the mountain face. Five are alight here.'),
    ('Your ball is the water','Land a ball in a burning sector to knock the fire down. The scorched trails show fire creeping to the next sector uphill. High on the right is the red and white bullseye: the air-attack beacon, with the tanker parked beside it.')]):
    x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,8.6,cw)
c.show_page()
# 2
header('Over your shoulder','The same scene from above and behind the helipad, to show the depth: the slope falling away from the pad, the town and lake in the bottom, spurs on both sides and the mountain face beyond.')
h=image('over.png',36,80,720)
text(W/2,80+h+18,'Pale patches are quiet sectors. Black ground with flames is a sector alight (three sizes: the fire’s stage). Smoke leans with the wind.',8.2,color=GREY,align='c')
c.show_page()
# 3
header('From above, and the numbers','Twelve sectors from %d to %d yd, and the air-attack beacon (A) at %d yd.'%(min(yd(z) for z in Z),max(yd(z) for z in Z),yd(B)))
h=image('aerial.png',36,80,400)
x=456; y=90
text(x,y,'The twelve sectors, and the beacon',11,True); y+=16
cols=[('#',10,'r'),('Sector',16,'l'),('yd',118,'r'),('Height',156,'r'),('Size, m',204,'r'),('Club',228,'r'),('Amateur',264,'r'),('Beginner',300,'r')]
for lbl,dx,al in cols: text(x+dx,y,lbl,6.6,True,GREY,al)
line(x,y+4,x+300,y+4)
for g in Z+[B]:
    o=O[str(g['n'])]; y+=13.0; bold=g['n']==0
    text(x+10,y,'A' if bold else str(g['n']),7.6,True,RED if bold else INK,align='r'); text(x+16,y,g['name'],7.6,bold)
    text(x+118,y,'%d'%yd(g),7.6,align='r'); text(x+156,y,'%+d m'%round(g['y']),7.6,align='r')
    text(x+204,y,'%d × %d'%(round(g['rx']*2),round(g['rd']*2)),7.6,align='r'); text(x+228,y,o['club'],7.6,align='r')
    text(x+264,y,'%d%%'%round(o['A']*100),7.6,True,align='r'); text(x+300,y,'%d%%'%round(o['B']*100),7.6,align='r'); line(x,y+4,x+300,y+4,LIGHT,0.3)
y+=12; y=para(x,y,'Height is against the helipad. Club is the tour-stock club a simulated swing used. Amateur and Beginner are how often a decent amateur’s swing lands in that sector (Beginner sizes are 1.3 times).',7.2,300,GREY)
yy=80+h+24
text(36,yy,'Swings that do the job',11,True); yy+=8
text(36,yy+8,'Simulated decent amateur, game physics, aiming at each sector in turn.',7.2,color=GREY); yy+=18
for lbl,f,cl in (('Greenkeeper’s Nightmare, Amateur',0.64,GREY),('Wildfire sectors, Amateur',O['all']['A'],RED),('Wildfire sectors, Beginner',O['all']['B'],RED),('The beacon, Amateur',ob['A'],ORG),('The beacon, Beginner',ob['B'],ORG)):
    text(36,yy+8.5,lbl,7.6); bar(36+190,yy,150,10,f,cl,'%d%%'%round(f*100)); yy+=15
yy+=8
para(36,yy+8,'The beacon is a driver to a 12 m pad, 10 m above you: about one swing in %d at Amateur. That is the hard shot you asked for. The far sectors run longer than the gophers’ greens (up to %d yd).'%(round(1/ob['A']),max(yd(z) for z in Z)),8.2,400)
y+=10
text(x,y,'What differs from the gophers’ course',11,True)
y=para(x,y+15,'Fire sectors are ordinary ground, not flattened greens: most sit on slopes that face you, so they read without any tilting. Only the two shelves below the pad are levelled.',8.2,300)
para(x,y+4,'Flames, the bullseye and the tanker are drawn bigger the further away they are. The fix is counted where the ball lands.',8.2,300)
c.show_page()
# 4
header('The sectors, numbered, and the spread map','Same view with numbers. On the map, an arrow is the way fire spreads first: uphill. The wind adds a push on top of that each wave.')
h=image('teenum.png',36,74,470)
mx,my,mw,mh=530,74,226,300
col((0.99,0.97,0.93)); c.rectangle(mx,my,mw,mh); c.fill(); col(LIGHT); c.set_line_width(0.6); c.rectangle(mx,my,mw,mh); c.stroke()
sc=mh/262.0; X=lambda x: mx+mw/2+x*sc; Y=lambda d: my+mh-14-d*sc
col((0.62,0.8,0.92)); c.save(); c.translate(X(36),Y(112)); c.scale(15*sc,10*sc); c.arc(0,0,1,0,7); c.restore(); c.fill()
col((0.8,0.76,0.7)); c.save(); c.translate(X(1),Y(129)); c.scale(15*sc,12*sc); c.arc(0,0,1,0,7); c.restore(); c.fill(); text(X(1),Y(129)+2.5,'town',6.2,color=(0.35,0.33,0.3),align='c')
ACTIVE={2:1,3:3,6:2,8:2,10:1}
for a,b in LINKS:
    A=Z[a-1];Bz=Z[b-1]
    if A['y']>Bz['y']: A,Bz=Bz,A
    x1,y1,x2,y2=X(A['x']),Y(A['d']),X(Bz['x']),Y(Bz['d']); l=math.hypot(x2-x1,y2-y1); ux,uy=(x2-x1)/l,(y2-y1)/l
    ra=A['rx']*sc; rb=Bz['rx']*sc+1; x1+=ux*ra; y1+=uy*ra; x2-=ux*rb; y2-=uy*rb
    line(x1,y1,x2,y2,ORG,0.9); col(ORG); c.move_to(x2,y2); c.line_to(x2-ux*5-uy*2.4,y2-uy*5+ux*2.4); c.line_to(x2-ux*5+uy*2.4,y2-uy*5-ux*2.4); c.close_path(); c.fill()
for g in Z:
    c.save(); c.translate(X(g['x']),Y(g['d'])); c.rotate(-g['rot']); c.scale(g['rx']*sc,g['rd']*sc); c.arc(0,0,1,0,7); c.restore()
    st=ACTIVE.get(g['n']); col((0.25,0.2,0.18) if st else (0.96,0.9,0.66)); c.fill_preserve(); col((0.6,0.5,0.25)); c.set_line_width(0.6); c.stroke()
    text(X(g['x']),Y(g['d'])+2.8,str(g['n']),7.5,True,color=(1,0.75,0.3) if st else INK,align='c')
col(RED); c.arc(X(B['x']),Y(B['d']),5,0,7); c.fill(); col((1,1,1)); c.arc(X(B['x']),Y(B['d']),3.1,0,7); c.fill(); col(RED); c.arc(X(B['x']),Y(B['d']),1.4,0,7); c.fill(); text(X(B['x'])+8,Y(B['d'])+2.5,'A',7.5,True,RED)
col((0.55,0.55,0.55)); c.rectangle(X(-12),Y(1),24*sc,10*sc); c.fill(); text(X(0),Y(-13)+2,'helipad',6.5,color=GREY,align='c')
for d in (50,100,150,200,250):
    yy_=Y(d*YD); line(mx+3,yy_,mx+10,yy_,GREY,0.5); text(mx+12,yy_+2,'%d'%d,5.8,color=GREY)
text(mx+mw-4,my+10,'dark = alight',6.2,color=GREY,align='r')
para(mx,my+mh+12,'This map is also what the minimap (top right, as always) would show.',7,mw,GREY)
y0=74+h+22
text(36,y0,'What each set piece is doing',11,True)
bullets(36,y0+16,[
 '1 Trailhead and 2 Picnic Ground: shelves on the slope below the pad. Short pitches, the closest things in view.',
 '3 Miner’s Spur (the headframe) and 5 The Ranch: the near spurs, left and right, higher than the town.',
 '4 The Orchard, 6 Mill Road and 9 Church Hill: the town’s edges. The lake and its dam sit below the ranch.',
 '7 Powerline Cut (pylons marching up the ridge) and 8 The Quarry: the far spurs, about level with you.',
 '10 Deer Saddle, 11 High Meadow and 12 Summit Trail: the mountain face behind the town. A, the beacon, is on a shelf above them to the right.'],8.4,470)
notes(488)
c.show_page()
# 5
header('How this scene plays, and what to decide','Green dot = you picked it. Red dot = my proposal, with numbers to react to. None of it is built.')
cw=350; x=36; y=92
text(x,y,'One game, two scenes',11,True)
y=bullets(x,y+16,[
 ('D','One Team Triage tile, with scenes to pick inside it: Greenkeeper’s Nightmare and this one.'),
 ('D','Shared rules: co-op, problems spread to neighbours, claiming is an optional signal, endless.'),
 ('D','This scene’s one special mechanic: a far, hard target that calls in an aircraft to drop water on most or all of the fire.'),
 ('P','Fire spreads uphill first, and downwind. The windsock on the pad shows the wind, which changes each wave.'),
 ('P','Stages, as the gophers: three stages of 25 s, the fire covering more of the sector each time. At 75 s it spreads on, a scorched trail creeping to the next sector for the last 25 s.'),
 ('P','Water: a ball in the burning part knocks the fire down one stage (a stage 1 fire goes out). A ball in its heart, the middle third, puts it out whatever the stage.'),
 ('P','The air drop: land on the beacon’s pad and the tanker takes off, flies down the canyon and drops. Fires at stages 1 and 2 go out; stage 3 fires drop to stage 1. The beacon then goes dark for 3 minutes while it reloads.'),
 ('P','Losing, as the gophers: a sector alight for 2 minutes in all is burnt out; the run ends at the third. Waves as the gophers: two fires, one more each wave, a 20 s calm between.')],8.4,cw)
x=410; y=92
text(x,y,'Why those numbers',11,True)
y=para(x,y+16,'At Amateur about %d%% of swings land in the sector aimed at, a little easier than the greens. The beacon is about %d%%: spending a swing on it is a gamble that costs a fire 20 s of growth, so it is a real choice, and with two players one can try it while the other holds the line.'%(round(O['all']['A']*100),round(ob['A']*100)),8.4,346)
y+=10; text(x,y,'Questions for you',11,True)
y=bullets(x,y+16,[
 'Does the view from the helipad feel like a place, and different enough from the barn and the camp?',
 'The beacon: %d yd and about 1 swing in %d. Right, or easier? Should a shorter hitter’s beacon sit closer (from their profile)?'%(yd(B),round(1/ob['A'])),
 'The drop: everything out, or most (as proposed)? Is a 3 minute reload right?',
 'A tanker plane as drawn, or the helicopter beside you lifting off to dip its bucket in the lake?',
 'Should fire reaching the town end the run, instead of the third burnt-out sector?',
 'Smoky late-afternoon light as drawn, or something else?',
 'Names: “Team Triage” for the tile and “Wildfire” for this scene are working names.'],8.4,346)
y+=6; text(x,y,'What comes next',11,True)
para(x,y+16,'Your notes on both books, then one build brief for Team Triage covering both scenes (shared rules, a scene picker, blockouts first).',8.4,346)
notes(500)
c.show_page(); surf.finish(); print('ok')
