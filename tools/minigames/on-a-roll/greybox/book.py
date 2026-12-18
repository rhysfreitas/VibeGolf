import json, textwrap, numpy as np, matplotlib, glob
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.patches import Circle, Rectangle, FancyArrowPatch, Polygon, FancyBboxPatch
from PIL import Image
for f in glob.glob('/usr/share/fonts/truetype/liberation/LiberationSans-*.ttf'): fm.fontManager.addfont(f)
plt.rcParams.update({'font.family':'Liberation Sans','pdf.fonttype':42})
INK='#1b1f24'; MUTE='#5b6570'; LINE='#c9d0d6'; A='#1f6fb2'; B='#d9731a'; GOLD='#b8860b'; RED='#c0392b'; ICE='#dcebf8'; DEEP='#3f6f9f'
W,H=11,8.5; YD=0.9144; MID=140*YD; FAR=2*MID; BASE=-14
BUMPS=[[-36,104,3.2,34],[30,152,2.8,30],[46,100,-2.4,28],[-34,158,-2.6,30],[0,MID,1.0,42]]
RINGS=[(0,MID),(-46,100),(44,96),(-44,FAR-96),(46,FAR-100),(-2,FAR-90),(2,90)]
def field(x,d):
    y=0*x
    for bx,bd,a,r in BUMPS: y=y+a*np.exp(-((x-bx)**2+(d-bd)**2)/(2*r*r))
    return y
def sdf(x,d):
    qx=np.abs(x)-48; qd=np.abs(d-MID)-32
    return np.hypot(np.maximum(qx,0),np.maximum(qd,0))+np.minimum(np.maximum(qx,qd),0)-30
RA=json.load(open('runsA.json')) if False else None
runs=json.load(open('runsA_partial.json')); r4=json.load(open('runs4.json')); rI=json.load(open('runsI.json')); r25=json.load(open('runs25.json')); smp=json.load(open('sample.json'))
# the partial file may lack 'same side': fill from the log
import re
for line in open('runsA.log'):
    m=re.match(r'^(.*?) (\{.*\})$',line.strip())
    if m: runs[m.group(1)]=json.loads(m.group(2))
class Page:
    def __init__(s,pdf,n,title,sub):
        s.pdf=pdf; s.fig=plt.figure(figsize=(W,H)); s.fig.patch.set_facecolor('white')
        s.fig.text(0.04,0.935,title,size=21,weight='bold',color=INK,va='center'); s.fig.text(0.04,0.893,sub,size=11,color=MUTE,va='center')
        s.fig.add_artist(plt.Line2D([0.04,0.96],[0.868,0.868],color=LINE,lw=0.8))
        s.fig.text(0.04,0.03,'VibeGolf · Big Push, the snowball · grey-box book 1 · 18 December 2026',size=8,color=MUTE); s.fig.text(0.96,0.03,str(n),size=8,color=MUTE,ha='right')
        s.x=0.585; s.y=0.84; s.wch=66; s.right=0.96
    def lh(s,size): return size*1.36/72/H
    def head(s,t):
        s.y-=0.008; s.fig.text(s.x,s.y,t.upper(),size=8.5,weight='bold',color=MUTE,va='top'); s.y-=s.lh(8.5)+0.006
    def para(s,t,size=9.2,color=INK,bullet=None,weight='normal',wch=None):
        wch=wch or s.wch
        for i,l in enumerate(textwrap.wrap(t,wch-(3 if bullet else 0))):
            if bullet and i==0: s.fig.text(s.x,s.y,bullet,size=size,color=MUTE,va='top',weight='bold')
            s.fig.text(s.x+(0.018 if bullet else 0),s.y,l,size=size,color=color,va='top',weight=weight); s.y-=s.lh(size)
        s.y-=0.003
    def bullets(s,items,**k):
        for t in items: s.para(t,bullet='•',**k)
    def steps(s,items):
        for i,t in enumerate(items,1): s.para(t,bullet=str(i))
    def table(s,cols,rows,xs,size=8.8,bold0=False):
        for c,x in zip(cols,xs):
            for j,l in enumerate(c.split('\n')): s.fig.text(s.x+x,s.y-j*s.lh(7.6),l,size=7.6,weight='bold',color=MUTE,va='top')
        s.y-=s.lh(7.6)*max(len(c.split('\n')) for c in cols)+0.004; s.fig.add_artist(plt.Line2D([s.x,s.right],[s.y+0.004,s.y+0.004],color=LINE,lw=0.6))
        for r in rows:
            n=1
            for i,(c,x) in enumerate(zip(r,xs)):
                ls=c.split('\n'); n=max(n,len(ls))
                for j,l in enumerate(ls): s.fig.text(s.x+x,s.y-j*s.lh(size),l,size=size,color=INK,va='top',weight='bold' if (bold0 and i==0) else 'normal')
            s.y-=s.lh(size)*n+0.003+(0.004 if n>1 else 0)
        s.y-=0.006
    def img(s,path,rect,frame=True):
        im=Image.open(path).convert('RGB'); a=s.fig.add_axes(rect); a.imshow(im); a.set_xticks([]); a.set_yticks([])
        for sp in a.spines.values(): sp.set_color(INK if frame else 'none'); sp.set_linewidth(0.6)
        return a
    def cap(s,x,y,t,size=8.5,wch=110):
        for l in textwrap.wrap(t,wch): s.fig.text(x,y,l,size=size,color=MUTE,va='top'); y-=s.lh(size)
        return y
    def lines(s,y0,y1,x0=0.04,x1=0.96,gap=0.04):
        y=y0
        while y>y1: s.fig.add_artist(plt.Line2D([x0,x1],[y,y],color=LINE,lw=0.6)); y-=gap
    def done(s): s.pdf.savefig(s.fig,dpi=200); plt.close(s.fig)
def arrow(a,p,q,color=INK,lw=1.2,rad=0.0,style='-|>',ls='-'):
    a.add_patch(FancyArrowPatch(p,q,arrowstyle=style,mutation_scale=9,color=color,lw=lw,ls=ls,connectionstyle=f'arc3,rad={rad}',zorder=6))
def plan(a,contours=True,labels=True,pad=30):
    xs=np.linspace(-110,110,331); ds=np.linspace(MID-100,MID+100,301); X,D=np.meshgrid(xs,ds); E=sdf(X,D)
    a.contourf(X,D,E,levels=[-999,0,22,999],colors=['#f4f8fc',DEEP,'#e9eef4'],zorder=0)
    if contours:
        F=np.where(E<=0,field(X,D),np.nan); cs=a.contour(X,D,F,levels=np.arange(-2.5,3.6,0.5),colors=[MUTE],linewidths=0.5,zorder=1)
        a.clabel(cs,levels=[-2,-1,1,2,3],fmt=lambda v:f'{v:+.0f} m',fontsize=6,colors=MUTE)
    for i,(x,d) in enumerate(RINGS,1):
        a.add_patch(Circle((x,d),15,fc='none',ec=GOLD,lw=1.5,zorder=3))
        if labels: a.text(x,d,str(i),size=9,weight='bold',color=GOLD,ha='center',va='center',zorder=4)
    a.set_aspect('equal'); a.axis('off'); a.set_xlim(-110,110); a.set_ylim(MID-100-pad*0,MID+100)
pct=lambda v:f'{round(100*v)}%'
pdf=PdfPages('Big Push snowball grey-box book 1.pdf')
# ---------- 1 cover
p=Page(pdf,1,'Big Push: the snowball','Grey-box book 1. A 3D sketch of the scene with the numbers. Nothing is built in the game.')
hc=0.53*11/8.5*780/1688
p.img('g_over.jpg',(0.04,0.85-hc,0.53,hc))
yc=p.cap(0.04,0.85-hc-0.015,'Over your shoulder at tee A. Your shot (white) lands beside the snowball to shove it toward the lit ring; your partner’s (orange) comes from the far tee. The blue ring is the one after.',wch=92)
p.head('Your picks (17 December)')
p.bullets(['The giant snowball on Rimeholm’s glacier. It does not grow.','Endless: gates add time.','Gentle slopes on the field.','A hit in flight is a bigger shove.'])
p.head('What I drew from them')
p.bullets(['A snowfield 156 × 124 m on its own block of ice, a 22 m crevasse all the way round. Off the edge and a new snowball rolls out from the last ring.',
 'Two ice ledges facing each other, 280 yd apart, each 14 m above the field with the ball at the cliff’s lip. Two mats a ledge, so four can play two a side.',
 'Seven rune rings, 30 m across. One is lit at a time; the next one shows in blue so you can plan.',
 'Humps and hollows of 2.4 to 3.2 m; the steepest slope, between a hump and a hollow, is about 11%.',
 'Round it: seracs on the left, a basalt crag with a frozen fall and spruce on the right, the Aurora Hall behind the far tee, mountains and the aurora.'])
pa=runs['pair +30']
p.x=0.04; p.y=yc-0.02; p.right=0.57; p.wch=92
p.head('The headline numbers (Amateur pair)')
p.bullets([f"A ring about every {round(pa['perRing']*10)} seconds ({pa['perRing']:.1f} swings).",
 f"With 3:00 on the clock and +30 s a ring, a run lasts about {pa['min']:.1f} minutes and {pa['rings']:.1f} rings (usually {pa['r10']:.0f} to {pa['r90']:.0f}).",
 'One thing in the paper was wrong, and it matters: see page 6.'],weight='normal')
p.fig.text(0.04,p.y-0.02,'Numbers use the game’s own flight physics and its decent amateur, from the ledges as drawn, on the field’s slopes.',size=8.5,color=MUTE,va='top')
p.lines(p.y-0.08,0.07,x1=0.57)
p.done()
# ---------- 2 tee view
p=Page(pdf,2,'From your tee','The view at address on a phone held sideways (844 × 390). Lens 32°, tighter than the usual 46°, so the far rings read.')
h=0.92*11/8.5*780/1688
p.img('g_tee.jpg',(0.04,0.86-h-0.005,0.92,h))
y=0.86-h-0.03
p.fig.text(0.04,y,'WHAT YOU’RE SEEING',size=8.5,weight='bold',color=MUTE,va='top'); y-=0.028
for t in ['The snowball is 20 m across, here 6 m left of the middle and 146 yd out. It is the biggest thing in view from either tee.',
 'The lit ring (5, right, 178 yd) is where it has to go. The small white circle on the snow left of the ball is where the game suggests you land: 24 m from the ball, on the far side from the ring.',
 'The orange arc is your partner’s shot coming in from the far ledge. Their brazier is the light on the ice cliff behind the ball.',
 'Rings lie flat from here: at 14 m up you look down on the middle of the field at about 6°. Page 4 shows the same view from 25 m.',
 'The mat is at the cliff’s lip, as in Spot Claim, so nothing in front hides the field.']:
    for j,l in enumerate(textwrap.wrap(t,165)): p.fig.text(0.055,y,l,size=9.2,color=INK,va='top'); p.fig.text(0.04,y,'•' if j==0 else '',size=9.2,color=MUTE,va='top'); y-=p.lh(9.2)
    y-=0.004
p.lines(y-0.03,0.07)
p.done()
# ---------- 3 partner view + plan render
p=Page(pdf,3,'Your partner’s view, and from above','The far tee sees the mirror image: what is your long shot is their short one.')
h=0.56*11/8.5*780/1688
p.img('g_teeB.jpg',(0.04,0.86-h-0.005,0.56,h))
yy=p.cap(0.04,0.86-h-0.02,'From tee B. The same moment: the lit ring is now near and left (120 yd), the snowball 134 yd out. For a ring on B’s side of the ball, B lands beyond the ball or beside it and A does the driving.',wch=98)
p.img('g_aer.jpg',(0.62,0.44,0.34,0.34*11/8.5*1280/1400))
p.cap(0.62,0.425,'From above, numbered. A at the bottom, B at the top. Dark blue: the crevasse.',wch=58)
a=p.fig.add_axes((0.04,0.07,0.30,0.30)); plan(a)
a.text(0,MID-108,'Tee A is 72 yd below the near edge',size=7,color=MUTE,ha='center',va='top')
p.fig.text(0.04,0.385,'THE FIELD’S SLOPES',size=8.5,weight='bold',color=MUTE,va='top')
p.x=0.37; p.y=0.385; p.wch=44; p.right=0.60
p.head('Each ring from each tee')
rows=[]
for i,(x,d) in enumerate(RINGS,1): rows.append((str(i),f"{np.hypot(x,d)/YD:.0f} yd",f"{np.hypot(x,FAR-d)/YD:.0f} yd",f"{float(field(np.array(x),np.array(d))):+.1f} m"))
p.table(['Ring','From A','From B','Height'],rows,[0,0.045,0.105,0.165],size=8.6)
p.para('Contours every 0.5 m. Two humps (up to +3.2 m) and two hollows (to −2.6 m). Rings 2 and 5 sit on the sides of humps; 3 and 4 in the hollows, where a ball tends to settle.',size=8.6,wch=46)
p.done()
# ---------- 4 tee height
p=Page(pdf,4,'How high should the tees be?','Same moment, same lens. The only change is the ledge’s height.')
h=0.44*11/8.5*780/1688
p.img('g_tee.jpg',(0.04,0.86-h-0.01,0.44,h)); p.img('g_tee25.jpg',(0.52,0.86-h-0.01,0.44,h))
y=0.86-h-0.03
p.fig.text(0.04,y,'14 m (drawn in this book)',size=11,weight='bold',color=INK,va='top'); p.fig.text(0.52,y,'25 m (Spot Claim’s height)',size=11,weight='bold',color=INK,va='top')
p.x=0.04; p.y=y-0.04; p.right=0.96; p.wch=150
p.table(['','14 m','25 m'],[
 ('Angle you look down at the middle of the field','6°','11°'),
 ('How a 30 m ring reads from the tee','a thin sliver','an open ellipse'),
 ('How far behind the ball a shot can’t land (it hits the ball first)','22 to 26 m','20 m'),
 ('Rings in a run, pair facing / pair on one side',f"{runs['pair +30']['rings']:.1f} / {runs['same side +30']['rings']:.1f}",f"{r25['pair +30']['rings']:.1f} / {r25['same side +30']['rings']:.1f} (60 runs: no real difference)"),
 ('What the snowball hides','the far ledge’s foot','less; the far cliff stands above it')],[0,0.46,0.60],size=9.4)
p.para('My read: 25 m shows the board better, and it is what you already play in Spot Claim. But the higher the tee, the steeper the ball comes down and the less the snowball shields, which is the one thing that makes the two sides different (page 6). If the shove changes as page 6 suggests, the height stops mattering for that and 25 m is the better view.',size=9.6)
p.lines(p.y-0.035,0.07)
p.done()
# ---------- 5 shove + roll + sample
p=Page(pdf,5,'The shove and the roll','As you picked: a landing shoves it away from where you landed; a hit in flight is bigger.')
a=p.fig.add_axes((0.04,0.40,0.26,0.44)); a.set_aspect('equal'); a.axis('off')
C=np.array([0,0.0]); a.add_patch(Circle(C,50,fc='#fafbfc',ec=MUTE,lw=0.7,ls='--')); a.add_patch(Circle(C,34,fc='#f1f5f9',ec=MUTE,lw=0.7,ls=':')); a.add_patch(Circle(C,10,fc=ICE,ec=INK,lw=1.3,zorder=4)); a.text(0,0,'20 m',size=7,ha='center',va='center',zorder=5)
a.add_patch(Polygon([[-10,0],[10,0],[10,24],[-10,24]],fc=A,alpha=0.18,ec=A,lw=0.7,ls=':',zorder=3)); a.text(0,17,'shield\n22–26 m',size=6.5,color=A,ha='center',va='center',zorder=5)
a.plot(-17,-17,marker='x',ms=7,color=A,mew=1.8,zorder=6); arrow(a,(7.5,7.5),(17,17),color=A,lw=2)
a.text(-19,-22,'land here…',size=7,color=A,ha='center',va='top'); a.text(20,21,'…it goes\nthis way',size=7,color=A,ha='left',va='bottom')
a.text(0,-37,'full shove inside 34 m',size=6.5,color=MUTE,ha='center'); a.text(0,-53.5,'nothing beyond 50 m',size=6.5,color=MUTE,ha='center',va='top')
arrow(a,(0,-66),(0,-58),color=INK,lw=1); a.text(0,-68,'your tee',size=7,ha='center',va='top'); a.set_xlim(-56,56); a.set_ylim(-78,56)
a2=p.fig.add_axes((0.31,0.40,0.25,0.44)); plan(a2,contours=False)
cols={0:A,1:B}; pos=np.array([0,MID]); k=0
for e in smp['events']:
    if e['kind']=='miss': a2.plot(e['at'][0],e['at'][1],marker='x',ms=3,color=cols[e['tee']],mew=0.8,alpha=0.6); continue
    pth=np.array(e['path']); a2.plot(pth[:,0],pth[:,1],color=INK,lw=1.1,zorder=5); a2.plot(e['at'][0],e['at'][1],marker='o',ms=2.6,color=cols[e['tee']],zorder=6)
a2.set_title(f"One simulated run: {smp['rings']} rings in {smp['t']/60:.1f} min",size=8,color=MUTE)
p.fig.text(0.31,0.395,'Black: the snowball’s path. Blue dots: where A’s balls landed. Orange: B’s.',size=7.2,color=MUTE,va='top')
p.fig.text(0.04,0.395,'Top view of one shove.',size=7.2,color=MUTE,va='top')
p.x=0.04; p.y=0.35; p.right=0.56; p.wch=96
p.head('The roll (a rolling ball on snow, worked out step by step)')
gmax=0
xs=np.linspace(-78,78,157); ds=np.linspace(MID-62,MID+62,125); X,D=np.meshgrid(xs,ds); F=field(X,D); gy,gx=np.gradient(F,1.0,1.0); sl=np.hypot(gx,gy); sl=np.where(sdf(X,D)<=0,sl,0); gmax=float(sl.max())
mu=0.12; g=9.81; v15=np.sqrt(2*mu*g*15); v20=np.sqrt(2*mu*g*20)
p.bullets([f"A full shove sets it rolling at {v15:.1f} m/s; it runs 15 m on the flat and stops in {v15/(mu*g):.0f} seconds. A hit in flight: {v20:.1f} m/s, 20 m, {v20/(mu*g):.0f} seconds.",
 f"Rolling resistance 0.12 (deep snow). The steepest slope on the field is {100*gmax:.0f}%, so the ball always stops and never runs away on its own.",
 f"Down a 5% slope a full shove runs about {15*mu/(mu-5/7*0.05):.0f} m; up it, about {15*mu/(mu+5/7*0.05):.0f} m. That is the read.",
 'The ring counts when the ball’s middle passes inside it. It need not stop there.'],size=9.0)
p.x=0.60; p.y=0.84; p.right=0.96; p.wch=58
p.head('Swing by swing (Amateur pair, 200 runs)')
p.table(['','Share of swings'],[('Lands in reach and shoves it',pct(pa['shove'])),('Hits it in flight',pct(pa['hit'])),('Lands out of reach (wasted)',pct(pa['miss'])),('Sends it within 35° of the ring',pct(pa['good']))],[0,0.27],size=9.2)
p.bullets([f"The ball goes into the crevasse about once in {round(1/max(pa['fall'],0.01))} runs."],size=9.0)
p.head('The clock (3:00 to start, a ring adds time)')
p.table(['Each ring adds','Run lasts','Rings','Usual range'],[(k.split('+')[1]+' s',f"{runs[k]['min']:.1f} min",f"{runs[k]['rings']:.1f}",f"{runs[k]['r10']:.0f} to {runs[k]['r90']:.0f}") for k in ['pair +30','pair +25','pair +20']],[0,0.10,0.19,0.25],size=9.2)
p.bullets([f"A pair takes about {round(pa['perRing']*10)} s a ring, so any bonus under that ends the run in time; +30 s gives about six minutes.",
 f"Four players clear rings twice as fast. At +30 s their runs never ended (stopped at 25 minutes, {r4['four +30']['rings']:.0f} rings). At +15 s: {r4['four +15']['min']:.1f} min, {r4['four +15']['rings']:.0f} rings. So the bonus should be 60 s shared between the players: 30 for two, 20 for three, 15 for four.",
 'Proposed, not picked: nothing gets harder as the run goes on. The clock alone ends it.'],size=9.0)
p.done()
# ---------- 6 the finding
p=Page(pdf,6,'Does it need both of you? Not yet','The paper said facing tees were worth half as many gates again. With the real flights that is not true.')
p.x=0.04; p.y=0.84; p.right=0.96; p.wch=160
p.head('What I got wrong')
p.bullets(['The paper assumed the snowball shields the ground for 26 m behind it and shoved at full strength out to 34 m. I had not flown it. Flown from a 14 m ledge, a shot clears the ball and lands from 24 m behind it, so you can land 24 to 34 m past the ball and pull it toward yourself at full strength.',
 f"Result: two players on the same ledge do nearly as well as two facing each other ({runs['same side +30']['rings']:.1f} rings a run against {runs['pair +30']['rings']:.1f}). From 25 m ledges there is no difference at all. As drawn it is a shared job, not teamwork."],size=9.6)
p.head('Three ways to shove it, measured the same way (Amateur pair, +30 s a ring)')
p.table(['','A. Blast (drawn in this book)','B. Plough','C. Plough, and the far player lights the ring'],[
 ('The rule','It goes straight away from\nwhere your ball landed.','It goes the way your shot was\ntravelling, bent up to 90° by which\nside of it you land. Never back at you.','As B. A ring is dark until the player it is\nrolling toward lands a ball in it.'),
 ('Swings a ring, pair facing',f"{runs['pair +30']['perRing']:.1f}",f"{rI['pair +30']['perRing']:.1f}",'about the same as B'),
 ('Rings a run, facing / same side',f"{runs['pair +30']['rings']:.1f} / {runs['same side +30']['rings']:.1f}",f"{rI['pair +30']['rings']:.1f} / {rI['same side +30']['rings']:.1f}",'not simulated'),
 ('Swings with nothing useful to do','none',f"about {rI['pair +30']['wait']:.0f} a run (1 in 3)",'few: the idle player has a job'),
 ('Needs both of you','barely','yes','yes'),
 ('Feels like','everyone shoving at once','taking turns to drive','one lights, one drives; swap every ring')],[0,0.20,0.42,0.67],size=9.0,bold0=True)
# multi-line cells: redraw rule row properly
p.head('My read')
p.bullets(['B is what the pitch promised (“you can only push it away”) and the numbers show it: a same-side pair gets half a ring. But on its own, whoever the ball is rolling toward mostly waits, and runs are short because one player is doing the work.',
 'C gives the waiting player the other half of the job. It is Lock & Key’s idea, which you also picked, on a moving target. It is my recommendation, and it would need its own numbers before a build.',
 'A is the simplest and the busiest, and still a good game. If you would rather have that, the honest label is “shared”, like Trouble Shooters, and the tees could even be side by side.'],size=9.6)
p.lines(p.y-0.03,0.07)
p.done()
# ---------- 7 questions
p=Page(pdf,7,'Questions','I’ll put these in the picker. Notes on any page are welcome.')
p.x=0.04; p.y=0.83; p.right=0.96; p.wch=160
qs=[('The shove','A (blast), B (plough), or C (plough, and the far player lights the ring)? Page 6.'),
('Tee height','14 m or 25 m? Page 4.'),
('The scene','Does the over-the-shoulder view on the cover read as Rimeholm to you? What is missing: a longship, the mammoth, more ice towers close in, something tall behind the far tee?'),
('The rings','Rune stones with braziers, as drawn, or something else to roll a snowball into (ice arches it rolls under, a frozen pond it has to stop on)?'),
('The field','Are 3 m humps enough to matter, or would you like them bigger? Should anything stand on the field (a few ice blocks to steer round)?'),
('The clock','3:00 and 60 s a ring shared between the players. Should rings get further apart or the bonus shrink as a run goes on?'),
('The snowball','20 m and it never grows. Should it leave a track, pick up runestones, or break and re-form when it is hit in flight?')]
for i,(k,t) in enumerate(qs,1):
    p.fig.text(p.x,p.y,f'{i}  {k}',size=10.5,weight='bold',color=INK,va='top'); p.y-=p.lh(10.5)+0.002
    p.para(t,size=9.8); p.fig.add_artist(plt.Line2D([0.04,0.96],[p.y-0.022,p.y-0.022],color=LINE,lw=0.6)); p.y-=0.045
p.done()
pdf.close()
