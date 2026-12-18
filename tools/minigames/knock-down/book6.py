# Knock-down game, the Cliffside mine: grey-box book 6 (counterweighted arms: a catapult, a see-saw, a swinging log). White landscape pages.
# Run after: ONLY=arm node gen.mjs; node gen.mjs pick 0 / pick 1 / pick merge (or rearm.mjs); odds.mjs for the arm builds and merge; meta.mjs; tumble.mjs and shoot.mjs (see README).
import json, os, cairocffi as cairo
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W,H=792,612; OUT='out/Knock-down-Cliffside-mine-grey-box-book-6.pdf'
O=json.load(open('odds.json')); B=json.load(open('builds.json')); GEN=json.load(open('out/gen-arm.json'))
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83)
RED=(0.75,0.22,0.16); BLUE=(0.17,0.39,0.69); GOLD=(0.80,0.62,0.15); GREEN=(0.25,0.56,0.33)
LV=['beginner','amateur','pro','tour']; LCOL=[GREEN,BLUE,GOLD,RED]; LAB=dict(beginner='Beginner',amateur='Amateur',pro='Pro',tour='Tour')
FOOT='VibeGolf · knock-down game (no name yet) · the Cliffside mine · grey-box book 6 · 18 December 2026'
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
def image(path,x,y,w,crop=None):
    if crop: p2='out/_c_'+os.path.basename(path); Image.open(path).crop(crop).save(p2); path=p2
    im=cairo.ImageSurface.create_from_png(path); s=w/im.get_width(); h=im.get_height()*s
    c.save(); c.translate(x,y); c.scale(s,s); c.set_source_surface(im,0,0); c.paint(); c.restore()
    rect(x,y,w,h,stroke=LIGHT); return h
def header(t,sub):
    PAGE[0]+=1; text(36,40,t,17,True); y=56
    for ln in wrap(sub,9.2,W-72): text(36,y,ln,9.2,color=GREY); y+=12
    line(36,y-4,W-36,y-4,LIGHT,0.8)
    text(36,H-22,FOOT,7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r'); return y+8
def badge(x,y,n,r=7,fill=INK):
    col((1,1,1)); c.arc(x,y,r+1.2,0,7); c.fill(); col(fill); c.arc(x,y,r,0,7); c.fill(); text(x,y+r*0.42,str(n),r*1.15,True,(1,1,1),'c')
def bullets(x,y,items,sz=8.6,mw=330):
    for it in items:
        text(x,y,'•',sz); y=para(x+9,y,it,sz,mw-9)+2.5
    return y
pc=lambda v:'%d%%'%round(v*100)
BL={b['id']:b for b in B['builds']}
def way(b,pred):
    w=[q for q in BL[b]['ways'] if pred(q)][0]; return '%.1f of %d goblins out, %s of the build down, cleared outright %d times in 6'%(w['out'],BL[b]['goblins'],pc(w['flat']),w['all'])
isarm=lambda q:q['m']=='arm'; isprop=lambda q:(q.get('tag') or '').startswith('prop')

# ---------- page 1: the three arms ----------
y=header('Counterweighted arms','Book 6. All three arms you picked are built in the prototype, and all three ways of setting them off. Each row is one ball in a build the generator made. Nothing in the game has changed.')
ROWS=[('The catapult','arm-1','q1',[0,3,4,5],
  'A boulder in a cup on the long end, a basket of ore on the short end, the long end tied down by a rope. Set off, the basket drops to the ground and the boulder is lobbed about 16 m toward the build (at the Amateur\'s size; the lob scales with the build).',
  ['Held by its rope','1.5 s after the hit: the boulder leaves the cup','2.3 s: it comes down on the tower','After'],'One ball on the arm: '+way('arm-1',isarm)+'.'),
 ('The see-saw','arm-5','q5',[0,2,3,5],
  'Goblins on the light end, a basket of ore on the other, held up by a prop with a keg beside it. Set off, the goblins are thrown and the basket comes down on the keg, next to the rest of the build.',
  ['Held on its prop','0.3 s: the ball hits the basket, the prop is kicked out','0.7 s: the goblins are thrown, the keg goes up','After'],'One ball on the arm: '+way('arm-5',isarm)+'. On the prop: '+way('arm-5',isprop).split(',')[0]+'.'),
 ('The swinging log','arm-6','q6',[0,3,4,5],
  'A heavy log on a gallows that stands behind the build, drawn back and held on a prop. Set off, it swings through whatever stands beside it and goes through timber as the ball does.',
  ['Held on its prop','1.5 s after the prop goes: the bottom of the swing','2.1 s: through the tower\'s legs','After'],'One ball on the prop: '+way('arm-6',isprop)+'. On the log: '+way('arm-6',isarm).split(',')[1].strip()+'.')]
FW=130; TX=36; TWD=170; FX=TX+TWD+10
for r,(name,bid,q,fr,what,caps,res) in enumerate(ROWS):
    badge(TX+7,y+4,r+1); text(TX+20,y+8,name,11.5,True); yy=para(TX,y+24,what,8,TWD); yy=para(TX,yy+3,res,8,TWD,color=BLUE)
    for i,f in enumerate(fr):
        x=FX+i*(FW+6); h=image('out/b6-%s-%d.png'%(q,f),x,y-4,FW,crop=(60,40,660,400))
        for k,ln in enumerate(wrap(caps[i],7,FW)): text(x,y-4+h+9+k*8.6,ln,7,color=GREY)
    y=max(yy,y+h+24)+7
line(36,y-8,W-36,y-8)
text(36,y+4,'What sets an arm off',10.5,True); text(200,y+4,'your three picks, all in',8,color=GREY)
cw=(W-72-36)/3
for i,(t,b) in enumerate([('Cut its rope','A rope ties the arm down. A ball through it, or within about a ball\'s width, cuts it, as with the hung buckets.'),
  ('Knock out its prop','A timber prop holds the arm up. Break it or shove it aside and the arm goes. A keg blast does the same.'),
  ('Hit the arm','A ball on the basket, the beam or the log sets it off. I made this any part of the arm, not only the basket: the beam was blocking the bigger Beginner ball.')]):
    x=36+i*(cw+18); text(x,y+20,t,9.2,True); para(x,y+32,b,8,cw)
c.show_page()

# ---------- page 2: in the generator, the numbers, what is simplified ----------
y=header('Arms in the generator','An arm stands at one end of a small mix-and-match build and works on what is beside it. Eighteen were made, nine passed the same checks as every other build, and one of each kind was kept.')
text(36,y+4,'The three builds kept',10.5,True); y+=18
xs=[36,190,262,356,548,604,660,712]
for x,t in zip(xs,['Build','Held by','Pieces, goblins','Best way in (six balls)','','','','']): text(x,y,t,7.6,color=GREY)
text(548,y-10,'Balls a build (share cleared with one ball)',7.6,color=GREY)
for i,l in enumerate(LV): text(xs[4+i],y,LAB[l],7.6,True,LCOL[i])
y+=4; line(36,y,W-36,y); y+=13
HOLD={'rope':'a rope','prop':'a prop'}
for bid in ['arm-1','arm-5','arm-6']:
    b=BL[bid]; w=b['ways'][0]; text(xs[0],y,b['name'],8.6,True); text(xs[1],y,HOLD[b['has']['arm'][0].split(':')[1]],8.6); text(xs[2],y,'%d, %d'%(b['count'],b['goblins']),8.6)
    text(xs[3],y,'%s: %s down, %d of 6'%(b['weak']['kind'],pc(w['flat']),w['all']),8.2)
    for i,l in enumerate(LV): o=O['levels'][l]['builds'][bid]; text(xs[4+i],y,'%.1f  (%s)'%(o['mean'],pc(o['one'])),8.6)
    y+=15
T2=dict(beginner=2.7,amateur=2.6,pro=2.7,tour=2.5)
text(xs[0],y,'For comparison: book 5\'s second-size builds without arms',8,color=GREY)
for i,l in enumerate(LV): text(xs[4+i],y,'%.1f'%T2[l],8.6,color=GREY)
y+=8; line(36,y,W-36,y); y+=14
mw=(W-72-24)/2; y0=y
text(36,y,'What I found',10.5,True)
ya=bullets(36,y+15,[
 'All three arms work at every size. The catapult\'s boulder lands the same distance out, in build lengths, at the Beginner\'s size and the Tour\'s.',
 'The see-saw and the log are sure things: set off, they cleared their builds 6 times in 6. The catapult is the least sure: its lob took out 2 of 3 goblins on average and never cleared the build alone. Its build\'s best way in is still the keg.',
 'The arm builds cost about what other second-size builds cost: 2.7 balls for an Amateur on average (2.8, 2.9, 2.5) against 2.6.',
 'An arm alone at the end of a build is a small target. The log\'s prop was first touched by 3 Amateur balls in 10; counting a hit on the log itself and widening the prop took that to 6 in 10.',
 'Of the nine that failed: four had a level skyline, three would not stand because of the build beside them, two were too weak (the arm did little to what stood next to it).'],8.4,mw)
text(36+mw+24,y0,'What is simplified, or different from what you picked',10.5,True)
yb=bullets(36+mw+24,y0+15,[
 'The swinging log is a pendulum on its own gallows, with no counterweight. A dropping weight lifts the far end of a beam; it doesn\'t swing a log sideways. The result is the one you picked: a log through a tower.',
 'An arm is held rigid until it is set off (as the hung buckets are), then turns on a real hinge under the same physics as everything else. Its beam can\'t be broken.',
 'The log swings freely once, then settles quickly, so a build is judged in a few seconds.',
 'The boulder is slippery in the prototype. With normal friction the physics engine kept it stuck to the arm.',
 'The log is never put beside a rock step: it stopped dead against one.',
 'Arms are only at an end of a build, one a build, and only in second-size builds so far. They are not yet mixed into the four sizes or the set pieces.'],8.4,mw)
y=max(ya,yb)+6; line(36,y,W-36,y); y+=14
text(36,y,'Still open',10.5,True)
bullets(36,y+15,['Book 5\'s result stands: the smallest builds are not yet the easy ones, and too few runs reach the big builds. Arms did not change that.',
 'Should the catapult be stronger (a bigger boulder, or two), since it is the weakest of the three?',
 'Should a hit anywhere on the arm set it off, or only the basket, as you first picked?'],8.4,W-72)
c.show_page(); surf.finish(); print('wrote',OUT)
