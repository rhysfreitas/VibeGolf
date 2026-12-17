# Knock-down game, the Cliffside mine: grey-box book 2 (bigger builds that fall from the bottom). White landscape pages.
# Run after odds.mjs (both halves, then merge), legs.mjs, geom.mjs, tumble.mjs and shoot.mjs (see README).
import json, math, os, cairocffi as cairo
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W,H=792,612; OUT='out/Knock-down-Cliffside-mine-grey-box-book-2.pdf'
O=json.load(open('odds.json')); G=json.load(open('geom.json')); LG=json.load(open('legs.json'))
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83)
RED=(0.75,0.22,0.16); BLUE=(0.17,0.39,0.69); GOLD=(0.80,0.62,0.15); ROCK=(0.62,0.60,0.57); WOOD=(0.60,0.42,0.25); ORANGE=(0.85,0.45,0.12)
LV=['beginner','amateur','pro','tour']; LCOL=[(0.25,0.56,0.33),BLUE,GOLD,RED]
PADS=G['pads']; A=O['levels']['amateur']; R_=O['rules']
FOOT='VibeGolf · knock-down game (no name yet) · the Cliffside mine · grey-box book 2 · 17 December 2026'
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
lab=lambda name: json.load(open('out/%s.json'%name))
mph=lambda v: v*2.237
share=lambda p: p['hgt']/(2*math.hypot(p['d'],p['x'])*math.tan(math.radians(23)))       # of the screen's height, from the mat
pieces=lambda p: LG[p['on']]['pieces']
allm=lambda lv:sum(O['levels'][lv]['pads'][p['id']]['mean'] for p in PADS)/len(PADS)
live=[p for p in PADS if p['id']=='landing'][0]

# ---------------- 1 ----------------
y0=header('Book 2: bigger builds that come down from the bottom','From your notes on book 1: more pieces, not bigger pieces, and a hit at the bottom of a tower should be able to bring it down. Nothing in the game has changed.')
h=image('out/b2-tee.png',36,y0,720); L=lab('b2-tee')
for p in L['pads']: badge(36+p['front'][0]*720,y0+p['front'][1]*h+6,p['n'],6.5,RED if p['id']=='landing' else INK)
cols(y0+h+20,[('More to each build','A build is now %d to %d pieces (10 to 14 in book 1), made of the same size of piece. That makes it %d to %d m wide and %d to %d m tall: the Three Stacks here is about %s of the screen\'s height from your mat, where book 1\'s Lookout was 18%%.'%(min(pieces(p) for p in PADS),max(pieces(p) for p in PADS),min(p['wid'] for p in PADS),max(p['wid'] for p in PADS),min(p['hgt'] for p in PADS),max(p['hgt'] for p in PADS),pc(share(live)))),
 ('Timber breaks','The ball now breaks the timber it strikes, as the original game\'s blocks break. Take a leg from under a tower and the tower has nothing to stand on. Timber that lands hard breaks too, so a falling tower smashes what it lands on.'),
 ('Four bigger pads','The pads are 72 m wide to hold the builds, so there are four of them (five in book 1): %s yd. One build stands at a time, as before, and each new one goes up on a different pad.'%', '.join(str(p['yd']) for p in PADS))])
c.show_page()

# ---------------- 2 ----------------
y0=header('Four builds, each a cluster of towers','Every tower is one bay wide and stands on two legs, so either leg is a weak point. W marks the best one. The figures under each are from the prototype: 8 balls at that leg at real arrival speeds.')
IW=171; gap=12; ybot=y0
for i,p in enumerate(PADS):
    x=36+i*(IW+gap); y=y0; ih=image('out/b2-p-%s.png'%p['on'],x,y,IW); L=lab('b2-p-%s'%p['on'])
    badge(x+L['weak'][0]*IW,y+L['weak'][1]*ih,'W',6.5,RED); g=LG[p['on']]; k=[l for l in g['legs'] if l['key']][0]
    text(x,y+ih+13,p['sname'],10,True); text(x,y+ih+24,'%d pieces · %.0f x %.0f m · %d knockers · pad %d'%(g['pieces'],p['wid'],p['hgt'],p['knockers'],p['n']),7,False,GREY)
    yy=para(x,y+ih+37,p['note'],7.6,IW)
    yy=para(x,yy+2,'A ball on W: %.1f of %d knockers out, %s of the build down, cleared outright %d times in %d.'%(k['out'],g['knockers'],pc(k['flat']),k['all'],k['n']),7.6,IW,RED,True)
    others=[l for l in g['legs'] if not l['key']]; lo=min(l['flat'] for l in others); hi=max(l['flat'] for l in others)
    yy=para(x,yy+2,'Its other legs: %s to %s of the build down.'%(pc(lo),pc(hi)),7.4,IW,GREY); ybot=max(ybot,yy)
y=ybot+10; text(36,y,'The rules of the tumble now',10.5,True); y+=16; cw=(W-72-24)/2; yl=[y,y]
RULES=[('Timber',WOOD,'The ball breaks any timber it strikes at %d mph or more, and flies on with %s of its speed. It arrives at 41 to 49 mph, so a full shot breaks one piece and often a second; a soft chip only nudges. Timber that lands or is struck at %d mph or more breaks as well.'%(round(mph(R_['snap'])),pc(R_['keep']),round(mph(R_['crush'])))),
 ('Rock',ROCK,'Never breaks and barely moves. It shields what is behind it and crushes what it lands on. Under the Stamp Mill it puts the weak points one storey up.'),
 ('Crates',(0.85,0.7,0.36),'Break to anything; the ball flies on at three quarters of its speed.'),
 ('Knockers',ORANGE,'Out when the ball passes within about 2 m, when something strikes them, or when they fall. When four fifths of a build is down, the ones left run.'),
 ('The fall',(0.3,0.32,0.36),'The pieces fall at twice real gravity. They are the size of buildings: at real gravity a 40 m tower took seven seconds to come down and felt like slow motion. Your ball still flies as it really does.'),
 ('The Row',(0.75,0.22,0.16),'The weak one of the four: its towers stand apart, so a ball takes one tower and no more. It is here because the far pad wants a wide target; it wants bridges, or towers that fall into each other.')]
for j,(nm,cl,tx) in enumerate(RULES):
    k=0 if j<3 else 1; x=36+k*(cw+24); yy=yl[k]
    rect(x,yy-8,10,10,fill=cl,stroke=INK,lw=0.4); text(x+16,yy,nm,8.6,True); yl[k]=para(x+16,yy+11,tx,7.8,cw-16)+6
c.show_page()

# ---------------- 3 ----------------
y0=header('A hit at the bottom, frame by frame','The Three Stacks on the Landing, 125 yd: a pitching wedge that arrives at 43 mph, falling at 39°, into a ground-floor leg of the middle tower. Frames from the prototype, not drawn by hand.')
FW=228; g=18
caps=[('The ball meets the leg.',1),('0.5 s: the leg is gone. Nothing holds that side up.',2),('1.1 s: the tower starts over, onto the bridge.',3),('1.9 s: it takes the bridge and its knocker, and leans into the short tower.',4),('Settled: all seven knockers out with one ball. The pieces that broke are not drawn (the game would show splinters).',6)]
for i,(t,f) in enumerate(caps):
    x=36+(i%3)*(FW+g); y=y0+(i//3)*222; ih=image('out/b2-s%d.png'%f,x,y,FW); para(x,y+ih+11,t,7.8,FW,INK if i==4 else GREY,b=(i==4))
x=36+2*(FW+g); y=y0+222; text(x,y+8,'What I got wrong, and what fixed it',10.5,True)
yy=para(x,y+22,'I told you builds would come apart from the top down. That was wrong for towers and I should have tested it first. What the tests showed:',7.8,FW)+3
for t in ['A heavier ball is the wrong fix. Even at five and a half times the weight, a loaded support gave way only two times in three, and a ball that heavy would throw rock about.',
 'Breaking is the fix: with timber that breaks, the same support gave way every time at the ball\'s present weight.',
 'A wide frame of bays has support to spare: a bottom hit brought down only 8 to 19% of one. So the builds are clusters of slender towers.',
 'A real fault in my prototype: it let a slowly tipping tower "fall asleep" and stand on one leg. Fixed.']:
    text(x,yy,'•',8); yy=para(x+9,yy,t,7.6,FW-9)+2
c.show_page()

# ---------------- 4 ----------------
n_am=A['pads'][PADS[0]['id']]['n']; n_ot=O['levels']['pro']['pads'][PADS[0]['id']]['n']
y0=header('The numbers','%d builds played to the end per pad for the Amateur (%d for the other levels), each ball flown with the game\'s physics and its amateur scatter, then tumbled. Smaller samples than book 1, since each tumble is heavier to run: read them to about one in ten.'%(n_am,n_ot))
y=y0+6; x0=36; text(x0,y,'An Amateur, pad by pad',10.5,True); y+=15
heads=[('',0),('Pad and its build',16),('Club',166),('1st ball touches it',200),('1st ball: knockers out',290),('build down',392),('Cleared in 1',446),('in 2',506),('in 3',544),('Balls to clear',584),('Not in %d'%O['cap'],662)]
for t,dx in heads: text(x0+dx,y,t,7.2,True,GREY)
y+=4; line(x0,y,W-36,y); y+=12
for p in PADS:
    a=A['pads'][p['id']]; badge(x0+6,y-3,p['n'],5.6,RED); text(x0+16,y,'%s: %s'%(p['name'],p['sname'][4:]),8.4,True); text(x0+166,y,a['club'],8.4)
    text(x0+200,y,pc(a['touch']),8.4); text(x0+290,y,'%.1f of %d'%(a['outs'],a['knockers']),8.4); text(x0+392,y,pc(a['flat']),8.4)
    for v,dx in [(a['one'],446),(a['two'],506),(a['three'],544)]: text(x0+dx,y,pc(v),8.4)
    text(x0+584,y,'%.1f'%a['mean'],8.4,True); text(x0+662,y,pc(a['fail']),8.4); y+=15
y+=2; y=para(x0,y,'Aim: a ground-floor leg of the tower with the most still standing (W first), then whatever stands highest, then a knocker that is left. Balls to clear: the average over the builds cleared within %d balls.'%O['cap'],7.4,W-72,GREY)
y+=10; text(x0,y,'Level by level',10.5,True); y+=15
heads=[('Level',0),('Piece size',70),('Scatter',140),('1st ball touches',196),('1st ball: build down',290),('Cleared in 1',396),('within 3',466),('Balls to clear',526),('Not in %d'%O['cap'],612)]
for t,dx in heads: text(x0+dx,y,t,7.2,True,GREY)
y+=4; line(x0,y,W-36,y); y+=12
for i,lv in enumerate(LV):
    Lv=O['levels'][lv]; ps=[Lv['pads'][p['id']] for p in PADS]; av=lambda k:sum(q[k] for q in ps)/len(ps)
    text(x0,y,Lv['label'],8.4,True,LCOL[i]); text(x0+70,y,'x%.2f'%Lv['s'],8.4); text(x0+140,y,'x%.2f'%Lv['k'],8.4)
    for v,dx in [(av('touch'),196),(av('flat'),290),(av('one'),396),(av('three'),466)]: text(x0+dx,y,pc(v),8.4)
    text(x0+526,y,'%.1f'%av('mean'),8.4,True); text(x0+612,y,pc(av('fail')),8.4); y+=15
y+=2; y=para(x0,y,'Piece size is your idea of scaling the pieces to the player, at Cannon Duel\'s steps; scatter is how much wider or tighter than the game\'s amateur that player is assumed to be. Beginner is still harder than Amateur (%.1f balls a build against %.1f): bigger pieces do not make up for the wider scatter, so Beginner needs a further step of its own.'%(allm('beginner'),allm('amateur')),7.4,W-72,GREY)
y+=10; text(x0,y,'The ball bank: builds cleared in a run (typical, then the worst tenth to the best tenth, and how often a run clears none)',10.5,True); y+=15
text(x0,y,'The rule',7.2,True,GREY)
for i,lv in enumerate(LV): text(x0+262+i*118,y,O['levels'][lv]['label'],7.2,True,LCOL[i])
y+=4; line(x0,y,W-36,y); y+=12
for j,(nm,_) in enumerate(O['bankRules']):
    text(x0,y,'Start '+nm,8.2,j==0)
    for i,lv in enumerate(LV):
        b=O['bank'][lv][j]; f=lambda v:'300+' if v>=300 else str(v); text(x0+262+i*118,y,'%s (%s to %s), none %s'%(f(b['p50']),f(b['p10']),f(b['p90']),pc(b['zero'])),8.0)
    y+=13.5
y+=6; text(x0,y,'The race, first to clear 3 builds:',8.6,True)
text(x0+170,y,'   '.join('%s %.0f swings (%d to %d)'%(O['levels'][lv]['label'],O['race'][lv]['mean'],O['race'][lv]['p10'],O['race'][lv]['p90']) for lv in LV),8.2); y+=12
m=O['matchups']; text(x0+170,y,'Who needs fewer swings:   '+'   '.join('%s %s, %s %s'%(k_.split(' v ')[0].capitalize(),pc(v[0]),k_.split(' v ')[1].capitalize(),pc(1-v[0]-v[1])) for k_,v in m.items() if k_!='amateur v amateur'),7.6,color=GREY)
c.show_page()

# ---------------- 5 ----------------
y0=header('The pads from above, and what I need from you','The crag with a build on every pad (in play only one stands at a time), and the questions for the picker.')
IW=400; ih=image('out/b2-over.png',36,y0,IW); L=lab('b2-over')
for p in L['pads']: badge(36+p['front'][0]*IW,y0+p['front'][1]*ih+4,p['n'],7,RED)
y=y0+ih+22; x0=36; text(x0,y,'The pads',10.5,True); y+=15
for t,dx in [('',0),('Pad',16),('Yards',96),('Height',136),('Club',186),('Ball arrives',222),('The build here',318)]: text(x0+dx,y,t,7.2,True,GREY)
y+=4; line(x0,y,x0+IW,y); y+=12
for p in PADS:
    a=A['pads'][p['id']]; badge(x0+6,y-3,p['n'],5.6,RED); text(x0+16,y,p['name'],8.4,True); text(x0+96,y,'%d'%p['yd'],8.4); text(x0+136,y,('%+.0f m'%p['y']) if p['y'] else 'level',8.4)
    text(x0+186,y,a['club'],8.4); text(x0+222,y,'%.0f mph, %d° down'%(mph(a['arr']['speed']),a['arr']['down']),8.4); text(x0+318,y,p['sname'][4:],8.4); y+=15
am=O['bank']['amateur']
xq=456; y=y0+8; text(xq,y,'Questions (I will put these in the picker)',10.5,True); y+=16
QS=[('The size','Is this the size and the amount of build you had in mind, or bigger still?'),
 ('How it falls','A leg at the bottom brings its tower down, and often its neighbour. Right, or should one ball do more (or less)?'),
 ('The speed of the fall','Twice real gravity, as here, or slower and heavier, or faster and more toy-like?'),
 ('The ball bank','An Amateur now needs about %.1f balls a build. With book 1\'s rule a typical run clears %d. Pick a rule from the table on page 4, or a run length to aim for and I will fit one.'%(allm('amateur'),am[0]['p50'])),
 ('The camera','Stay at the mat for the fall, or glide in to the pad and back (as Golf Bowling does)?'),
 ('The next pad','Show the next build going up while you work on this one?'),
 ('The cast','The knocker drawn here, a goblin miner, an ore golem, or something else (book 1, page 6)?'),
 ('A powder keg','One more material that goes off when hit: in or out?')]
for i,(t,b) in enumerate(QS):
    badge(xq+7,y-3,i+1,6,INK); text(xq+20,y,t,8.8,True); y=para(xq+20,y+11,b,7.8,W-36-xq-20)+6
c.show_page()
surf.finish(); print('wrote',OUT)
