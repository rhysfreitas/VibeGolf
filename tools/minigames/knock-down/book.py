# Knock-down game, the Cliffside mine: grey-box book 1 (white landscape pages).
# Run after odds.mjs (both halves, then merge), geom.mjs, tumble.mjs and shoot.mjs (see README). Needs cairocffi and Pillow.
import json, math, os, cairocffi as cairo
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W,H=792,612; OUT='out/Knock-down-Cliffside-mine-grey-box-book-1.pdf'
O=json.load(open('odds.json')); G=json.load(open('geom.json'))
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83); PALE=(0.94,0.94,0.95)
RED=(0.75,0.22,0.16); BLUE=(0.17,0.39,0.69); GOLD=(0.80,0.62,0.15); ROCK=(0.62,0.60,0.57); GRASS=(0.55,0.72,0.45); WOOD=(0.60,0.42,0.25); ORANGE=(0.85,0.45,0.12)
LV=['beginner','amateur','pro','tour']; LCOL=[(0.25,0.56,0.33),BLUE,GOLD,RED]
PADS=G['pads']; A=O['levels']['amateur']
FOOT='VibeGolf · knock-down game (no name yet) · the Cliffside mine · grey-box book 1 · 17 December 2026'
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
    c.new_path()
def image(path,x,y,w,crop=None):
    if crop:
        im=Image.open(path).crop(crop); path=path.replace('.png','-crop.png'); im.save(path)
    im=cairo.ImageSurface.create_from_png(path); s=w/im.get_width(); h=im.get_height()*s
    c.save(); c.translate(x,y); c.scale(s,s); c.set_source_surface(im,0,0); c.paint(); c.restore()
    rect(x,y,w,h,stroke=LIGHT); return h
def header(t,sub):
    PAGE[0]+=1; text(36,40,t,17,True); y=56
    for ln in wrap(sub,9.2,W-72): text(36,y,ln,9.2,color=GREY); y+=12
    line(36,y-4,W-36,y-4,LIGHT,0.8)
    text(36,H-22,FOOT,7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def cols(y,items,n=3,sz=8.6):
    cw=(W-72-18*(n-1))/n; yy=y
    for i,(t,b) in enumerate(items):
        x=36+i*(cw+18); text(x,y,t,10.5,True); yy=max(yy,para(x,y+14,b,sz,cw))
    return yy
def badge(x,y,n,r=7.5,fill=INK):
    col((1,1,1)); c.arc(x,y,r+1.2,0,7); c.fill(); col(fill); c.arc(x,y,r,0,7); c.fill(); text(x,y+r*0.42,str(n),r*1.15,True,(1,1,1),'c')
pc=lambda v:'%d%%'%round(v*100)
def lab(name): return json.load(open('out/%s.json'%name))

# ---------------- 1: the view ----------------
header('The Cliffside mine: the view from your adit','A mock-up of the knock-down game\'s first scene. Nothing in the game has changed. The shapes are plain on purpose: this book is about the layout, the rules and the numbers, not the art.')
h=image('out/tee.png',36,80,720)
L=lab('tee')
for p in L['pads']: badge(36+p['top'][0]*720,80+p['top'][1]*h+10,p['n'],6.5,RED if p['id']=='ledge' else INK)
cols(80+h+22,[('One structure at a time','You hit from the mouth of your own adit, across a gorge, at a crag with five timber pads built out of it, %d to %d yd away. One pad holds a structure (here the Lookout on pad 4). The others are building sites, and one of them is next.'%(PADS[0]['yd'],PADS[-1]['yd'])),
 ('Your ball brings it down','The ball flies as your real shot. Where it meets the structure it hits like a wrecking ball, and the structure tumbles as real rigid bodies: timber topples and slides, rock barely moves, crates break. The knockers (the little miners) are what you are after.'),
 ('Clear it and the next goes up','A structure is cleared when every knocker is out, or when it is flattened and the ones left run. Then a new structure goes up on a different pad, at a different distance and height, so the club changes. Solo, you play until your ball bank is empty.')])
c.show_page()

# ---------------- 2: the pads ----------------
header('Five pads, a wedge to a 5 iron','Where the structures stand. The pads are fixed; which structure goes on which pad changes. Sizes and clubs are an Amateur\'s.')
IW=400; ih=image('out/over.png',36,80,IW); L=lab('over')
for p in L['pads']: badge(36+p['front'][0]*IW,80+p['front'][1]*ih+4,p['n'],7,RED)
text(36,80+ih+12,'The crag from above your right shoulder, a sample structure on every pad (in play only one stands at a time).',7.4,color=GREY)
x0=456; y=92; text(x0,y,'The pads',10.5,True); y+=15
heads=[('',0),('Pad',16),('Yards',92),('Height',126),('Club',170),('Ball arrives',200)]
for t,dx in heads: text(x0+dx,y,t,7.4,True,GREY)
y+=4; line(x0,y,W-36,y); y+=12
for p in PADS:
    a=A['pads'][p['id']]; badge(x0+6,y-3,p['n'],5.6,RED)
    text(x0+16,y,p['name'],8.4,True); text(x0+92,y,'%d'%p['yd'],8.4); text(x0+126,y,('%+.0f m'%p['y']) if p['y'] else 'level',8.4)
    text(x0+170,y,a['club'],8.4); text(x0+200,y,'%.0f mph, %d° down'%(a['arr']['speed']*2.237,a['arr']['down']),8.4); y+=15
y+=2; y=para(x0,y,'Height: the pad against your mat. Club: what the game\'s amateur needs to fly the ball into the middle of a structure there. Ball arrives: its speed and how steeply it is falling when it gets there.',7.4,W-36-x0,GREY)
y+=10; text(x0,y,'Why it is laid out this way',10.5,True); y+=14
y=para(x0,y,'The near pads are low and the far pads high, so every structure shows over the one in front, and the short shots come down steeply while the long ones arrive flatter and faster.',8.4,W-36-x0); y+=4
y=para(x0,y,'The front of every pad is a sheer drop. Anything shoved off it is gone, knockers included.',8.4,W-36-x0); y+=4
y=para(x0,y,'The crag stands free, with sky and far peaks either side of it and two rock spires framing it, so it does not read as hitting at a hillside.',8.4,W-36-x0)
# the side view
py=80+ih+34; ph=H-52-py; px=36; pw=720; text(px,py-4,'From the side: the stock shot to each pad',10.5,True)
D0,D1,Y0,Y1=-8,200,-46,36; sx=pw/(D1-D0); sy=min(sx,ph/(Y1-Y0)); base=py+ph-8-(0-Y0)*sy*0
X=lambda d:px+(d-D0)*sx; Yv=lambda v:py+12+(Y1-v)*sy
bench=[p for p in PADS if p['id']=='bench'][0]; pr=bench['prof']
c.move_to(X(0-8),Yv(0));
for d in range(0,200): c.line_to(X(d),Yv(min(Y1-6,max(Y0,pr[d]))))
c.line_to(X(199),Yv(Y0)); c.line_to(X(-8),Yv(Y0)); c.close_path(); col(ROCK,0.45); c.fill()
for p in PADS:
    xx=X(p['d']); rect(X(p['d']-p['hd']),Yv(p['y']),2*p['hd']*sx,5,fill=WOOD); rect(xx-2.5*sx,Yv(p['y']+p['hgt']),5*sx,p['hgt']*sy,fill=(0.85,0.7,0.5),stroke=WOOD)
    c.move_to(X(0),Yv(0));
    for r,yv in p['path']: c.line_to(X(r),Yv(yv))
    col(BLUE,0.8); c.set_line_width(0.9); c.stroke(); badge(xx,Yv(p['y'])+13,p['n'],5.5,RED)
    text(xx,Yv(p['y'])+29,'%d yd'%p['yd'],7,True,INK,'c'); text(xx,Yv(p['y'])+38,A['pads'][p['id']]['club'],7,False,GREY,'c')
text(X(0),Yv(0)+11,'your mat',7,False,GREY,'c'); text(X(44),Yv(-40)-3,'the gorge',7,False,GREY,'c')
c.show_page()

# ---------------- 3: the structures ----------------
header('Five sample structures','Each is a small puzzle with one obvious weak point (W). They are built from three materials and one cart. In the game there would be many more, made from the same parts.')
IW=228; gap=18; order=['winch','stack','crates','lookout','trestle']; byS={p['on']:p for p in PADS}
for i,sid in enumerate(order):
    p=byS[sid]; x=36+(i%3)*(IW+gap); y=80+(i//3)*250; ih=image('out/p-%s.png'%sid,x,y,IW); L=lab('p-%s'%sid)
    badge(x+L['weak'][0]*IW,y+L['weak'][1]*ih,'W',7,RED)
    text(x,y+ih+13,p['sname'],10,True); text(x+IW,y+ih+13,'%.0f m wide, %.0f m tall · %d knockers'%(p['wid'],p['hgt'],p['knockers']),7.2,False,GREY,'r')
    yy=para(x,y+ih+25,p['note'],7.8,IW); text(x,yy+1,'W: '+p['weak']['label']+'.',7.8,True,RED)
x=36+2*(IW+gap); y=80+262; text(x,y+8,'The materials',10.5,True); y+=24
for nm,cl,tx in [('Timber',WOOD,'Bents and decks. Any solid hit topples a bent; what stood on it comes down.'),('Rock',ROCK,'Blocks and pillars. The ball barely shifts it. It shields what is behind it, and it crushes what it falls on.'),('Crates',(0.85,0.7,0.36),'The ball breaks any crate it meets and flies on at three quarters of its speed. A heavy fall breaks them too.'),('Ore cart',(0.3,0.32,0.36),'Rolls. On a tilting deck it runs off the end and takes its rider with it.'),('Knockers',ORANGE,'The little miners. Out when the ball passes within about 2 m, when something strikes them, or when they fall.')]:
    rect(x,y-8,10,10,fill=cl,stroke=INK,lw=0.4); text(x+16,y,nm,8.6,True); y=para(x+16,y+11,tx,7.8,IW-16)+5
c.show_page()

# ---------------- 4: a tumble ----------------
header('A tumble, frame by frame','These frames are not drawn by hand. They come from a working prototype of the tumble (rigid-body physics that runs in a browser), hit by the game\'s own ball flight.')
FW=171; g=12; y=96
caps=['The ball meets the left bent (7 iron, 153 yd, 45 mph, falling at 30°).','0.4 s: the bent is going; the deck starts to tip.','2 s: the deck and the hut come down on the knocker underneath.','Settled. All three knockers out with one ball: cleared.']
for i,f in enumerate([1,2,4,5]):
    x=36+i*(FW+g); ih=image('out/s-look%d.png'%f,x,y,FW); para(x,y+ih+11,caps[i],7.6,FW,GREY if i<3 else INK,b=(i==3))
text(36,y-4,'The Lookout, hit on its weak point',9.5,True)
y=96+ih+48; text(36,y-4,'The Crate Wall, same idea, not quite',9.5,True)
caps=['The ball goes through the two lower crates under the boulder (9 iron, 137 yd).','1 s: the plank tips, and the boulder and both knockers on top go with it.','Settled. Two out, but the crates still stand and one knocker is safe behind them: one left.']
for i,f in enumerate([1,3,5]):
    x=36+i*(FW+g); ih=image('out/s-crat%d.png'%f,x,y,FW); para(x,y+ih+11,caps[i],7.6,FW,GREY if i<2 else INK,b=(i==2))
x=36+3*(FW+g); ih2=image('out/tee-fall.png',x,y,FW,crop=(700,200,1010,408)); para(x,y+ih2+11,'The Lookout\'s fall as you would see it from your mat (the camera stays put; a closer replay is a question on the last page).',7.6,FW,GREY)
y=y+ih+52
cols(y,[('What I learned building it','The ball comes in falling at 20 to 40 degrees, so a structure is attacked from in front and above. Its front faces and its tops are open. Anything under a deeper overhang is shielded, which is a ready-made way to make harder structures.'),
 ('Loaded timber does not budge','A prop under a heavy rock lintel stayed put however it was hit, which is also how it would be in life. So the weak points are bents that carry timber, not rock, and they face you broadside: a target 4 to 5 m wide, not a post.'),
 ('Flattened counts as cleared','The first rules left too many single knockers standing in the rubble, needing a direct hit from 150 yd. So: when four fifths of the timber and crates are down, the knockers left give up and run. Either way of clearing it works.')])
c.show_page()

# ---------------- 5: the numbers ----------------
header('The numbers','%d structures played to the end per pad for the Amateur (%d for the other levels), each ball flown with the game\'s physics and its amateur scatter, then tumbled. First-pass figures to tune from.'%(A['pads']['bench']['n'],O['levels']['pro']['pads']['bench']['n']))
y=92; x0=36; text(x0,y,'An Amateur, pad by pad',10.5,True); y+=15
heads=[('',0),('Pad and its structure',16),('Club',170),('1st ball touches it',206),('1st ball gets a knocker',292),('Cleared in 1',396),('in 2',452),('in 3',492),('Balls to clear',532),('Not in 8',612)]
for t,dx in heads: text(x0+dx,y,t,7.4,True,GREY)
y+=4; line(x0,y,W-36,y); y+=12
for p in PADS:
    a=A['pads'][p['id']]; badge(x0+6,y-3,p['n'],5.6,RED); text(x0+16,y,'%s: %s'%(p['name'],p['sname'][4:]),8.4,True); text(x0+170,y,a['club'],8.4)
    for v,dx in [(a['touch'],206),(a['any'],292),(a['one'],396),(a['two'],452),(a['three'],492)]: text(x0+dx,y,pc(v),8.4)
    text(x0+532,y,'%.1f'%a['mean'],8.4,True); text(x0+612,y,pc(a['fail']),8.4); y+=15
allm=lambda lv:sum(O['levels'][lv]['pads'][p['id']]['mean'] for p in PADS)/5
y+=2; y=para(x0,y,'Balls to clear: the average over the structures that were cleared within 8 balls. Not in 8: the share that were not (mostly one knocker left behind something that still stands). Aim: the weak point while it stands, then the highest piece still standing.',7.4,W-72,GREY)
y+=12; text(x0,y,'Level by level',10.5,True); y+=15
heads=[('Level',0),('Structure size',70),('Scatter',150),('1st ball touches',206),('Cleared in 1',300),('within 3',372),('Balls to clear',432),('Not in 8',512),('A run: structures cleared',572)]
for t,dx in heads: text(x0+dx,y,t,7.4,True,GREY)
y+=4; line(x0,y,W-36,y); y+=12
BK='6 / +2 / +3'
for i,lv in enumerate(LV):
    Lv=O['levels'][lv]; ps=[Lv['pads'][p['id']] for p in PADS]; av=lambda k:sum(q[k] for q in ps)/5; b=O['bank'][lv][BK]
    text(x0,y,Lv['label'],8.4,True,LCOL[i]); text(x0+70,y,'x%.2f'%Lv['s'],8.4); text(x0+150,y,'x%.2f'%Lv['k'],8.4)
    for v,dx in [(av('touch'),206),(av('one'),300),(av('three'),372)]: text(x0+dx,y,pc(v),8.4)
    text(x0+432,y,'%.1f'%av('mean'),8.4,True); text(x0+512,y,pc(av('fail')),8.4); text(x0+572,y,'%d typical (%d to %d)'%(b['p50'],b['p10'],b['p90']),8.4,True); y+=15
y+=2; y=para(x0,y,'Structure size and scatter are assumptions carried over from Cannon Duel: each level sees the structure at its own size on the same pad, and is that much more or less scattered than the game\'s amateur. A run: the ball bank you picked (start with 6, a clear returns 2, a one-ball clear returns 3), middle run and the range from the worst tenth to the best tenth.',7.4,W-72,GREY)
y+=12; text(x0,y,'The ball bank: what the rule does to a run (Amateur)',10.5,True); text(x0+396,y,'The race: first to clear 3 structures',10.5,True); y+=15
for t,dx in [('Start / a clear / a one-ball clear',0),('Typical run',170),('Worst tenth',240),('Best tenth',304)]: text(x0+dx,y,t,7.4,True,GREY)
for t,dx in [('Level',396),('Swings for 3',456),('Range',530)]: text(x0+dx,y,t,7.4,True,GREY)
y+=4; line(x0,y,x0+360,y); line(x0+396,y,W-36,y); y+=12; yb=y
for nm,b in O['bank']['amateur'].items():
    text(x0,y,nm+('   (your pick)' if nm==BK else ''),8.4,nm==BK); text(x0+170,y,'%d structures'%b['p50'],8.4,nm==BK); text(x0+240,y,'%d'%b['p10'],8.4); text(x0+304,y,'%d'%b['p90'],8.4); y+=14
yy=yb
for i,lv in enumerate(LV):
    r=O['race'][lv]; text(x0+396,yy,O['levels'][lv]['label'],8.4,True,LCOL[i]); text(x0+456,yy,'%.0f'%r['mean'],8.4,True); text(x0+530,yy,'%d to %d'%(r['p10'],r['p90']),8.4); yy+=14
m=O['matchups']; yy+=2
for k_,nm in [('amateur v amateur','Amateur v Amateur'),('amateur v pro','Amateur v Pro'),('beginner v tour','Beginner v Tour')]:
    if k_ in m: a,b=k_.split(' v '); text(x0+396,yy,'%s: fewer swings %s / %s, level %s'%(nm,pc(m[k_][0]),pc(1-m[k_][0]-m[k_][1]),pc(m[k_][1])),7.8,color=GREY); yy+=11
y=max(y,yy)+6
am=O['bank']['amateur'][BK]
para(x0,y,'What I take from it: an Amateur needs about %.1f balls a structure, so a bank that returns 2 slowly runs down, which is the idea. But about one run in ten ends with %s. The rule\'s size matters a great deal: returning one more ball makes runs several times longer. The narrow structures are the hard ones from a distance (the first ball touches the Crate Wall under half the time), so narrow ones belong on the near pads and wide ones on the far pads. And Beginner is not yet easier than Amateur: the bigger structures only cancel the wider scatter, so it needs a bigger step.'%(allm('amateur'),'no structure cleared at all' if am['p10']==0 else 'only %d cleared'%am['p10']),8.6,W-72)
c.show_page()

# ---------------- 6: the cast and the questions ----------------
header('The knockers, the corner map, and what I need from you','Three first sketches for the cast, the one piece of screen furniture, and the questions for the picker.')
IW=350; ih=image('out/cast.png',36,80,IW)
for i,(nm,tx) in enumerate([('A: ore golem','A little heap of rock with crystal on its back.'),('B: goblin miner','Wiry, long ears, a pick.'),('C: knocker','A stout mine spirit from miners\' tales: beard, lamp helmet, lantern. Drawn in this book.')]):
    x=36+i*IW/3; text(x+IW/6,80+ih+12,nm,8.4,True,INK,'c');
    yy=80+ih+23
    for ln in wrap(tx,7.2,IW/3-8): text(x+IW/6,yy,ln,7.2,False,GREY,'c'); yy+=9.5
# the corner map
mx=36; my=80+ih+72; text(mx,my-6,'The corner map (top right, as in every game)',9.5,True)
mw=150; mh=130; rect(mx,my,mw,mh,fill=(0.16,0.18,0.2),stroke=INK)
for p in PADS:
    px_=mx+mw/2+p['x']*1.25; py_=my+mh-30-(p['d']-80)*1.05; live=p['id']=='ledge'; nxt=p['id']=='bench'
    c.rectangle(px_-13,py_-7,26,14); col(GOLD if live else (0.45,0.47,0.5),1 if live else 0.6);
    if nxt: c.set_dash([2,2]); c.set_line_width(1); col((1,1,1)); c.stroke(); c.set_dash([])
    else: c.fill()
    text(px_,py_+3,'%d'%p['yd'],7,True,(0.1,0.1,0.1) if not nxt else (1,1,1),'c')
    if live:
        for j in range(3): col(ORANGE if j<2 else (0.3,0.3,0.3)); c.arc(px_-8+j*8,py_-12,2.6,0,7); c.fill()
for j in range(6): col((1,1,1) if j<4 else (0.4,0.4,0.42)); c.arc(mx+14+j*11,my+mh-11,3.6,0,7); c.fill()
text(mx+14+6*11+2,my+mh-8.5,'ball bank',7,color=(0.8,0.8,0.82))
para(mx+mw+12,my+10,'The five pads from above with their yardages. The live pad is lit, with a dot for each knocker still on it. The pad where the next structure is going up is outlined. Under it, the balls left in the bank.',7.8,IW-mw-12)
# questions
x0=420; y=92; text(x0,y,'Questions (I will put these in the picker)',10.5,True); y+=16
QS=[('The scene','Does the crag read as a place, with enough depth and height? More cliff, more mine (rails, trestles, a waterfall), or good as a base for the art pass?'),
 ('The pads','Five fixed pads at %d to %d yd, low to high: as drawn, a shallower spread, or more height on the far ones?'%(PADS[0]['yd'],PADS[-1]['yd'])),
 ('Clearing','Every knocker out, or flattened and the rest run: keep both, or knockers only?'),
 ('Difficulty','An Amateur clears a structure in about %.1f balls and a run is typically %d structures. Right, easier, or harder?'%(allm('amateur'),am['p50'])),
 ('The ball bank','Start 6, +2, +3 as you picked, or a gentler rule so fewer runs end on the first structure?'),
 ('The camera','Stay at the mat for the fall, or cut to a closer view of the pad for the tumble and back (as Golf Bowling does)?'),
 ('The next pad','Show the next structure going up while you work on this one, or keep it a surprise?'),
 ('The cast','A, B or C as the starting point, or something else?'),
 ('One more material','A powder keg that goes off when hit and throws what is near it: in, or keep to three materials?')]
for i,(t,b) in enumerate(QS):
    badge(x0+7,y-3,i+1,6,INK); text(x0+20,y,t,8.8,True); y=para(x0+20,y+11,b,7.8,W-36-x0-20)+6
c.show_page()
surf.finish(); print('wrote',OUT)
