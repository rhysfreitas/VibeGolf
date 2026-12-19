# Tumble Tower: grey-box book 7, the Ice citadel and the Demolition yard. White landscape pages.
# Run after: THEME=ice|yard node gen.mjs 14; gen.mjs pick 0 / 1 / merge; odds.mjs (both halves, then merge); tumble.mjs and shoot.mjs (see README).
import json, os, cairocffi as cairo
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
W,H=792,612; OUT='out/Tumble-Tower-new-scenes-grey-box-book-7.pdf'
OD={'mine':json.load(open('odds.json')),'ice':json.load(open('odds-ice.json')),'yard':json.load(open('odds-yard.json'))}
GS={t:json.load(open('out/gen-%s-summary.json'%t)) for t in ('ice','yard')}
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83)
LV=['beginner','amateur','pro','tour']; LAB=dict(beginner='Beginner',amateur='Amateur',pro='Pro',tour='Tour')
FOOT='VibeGolf · Tumble Tower · the Ice citadel and the Demolition yard · grey-box book 7 · 18 December 2026'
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
_g=json.load(open('out/gen-summary.json')); MINE_PASS=_g['passed']/_g['tried']

# ---------- page 1: both scenes from the tee ----------
y=header('Two new scenes, from the tee','Book 7. The Ice citadel and the Demolition yard, grey-boxed in the prototype with their own materials and builds, as you picked. Phone size (844 x 390). Nothing in the game has changed yet.')
iw=(W-72-16)/2
text(36,y+6,'Ice citadel',11,True); text(36+iw+16,y+6,'Demolition yard',11,True)
h1=image('out/b7-ice-tee.png',36,y+14,iw); image('out/b7-yard-tee.png',36+iw+16,y+14,iw)
y+=h1+30
ya=bullets(36,y,['You stand on a lookout across a frozen moat. The four pads are shelves of cut ice blocks climbing the glacier (102, 121, 144 and 166 yd), with the citadel\'s wall and towers behind.',
 'Goblins wear red bobble hats. Frost bombs (cyan crystals) take the place of the kegs, and giant icicles hang where the buckets were. The boulder chute is stone.'],8.4,iw)
yb=bullets(36+iw+16,y,['You stand up a scaffold tower at the edge of the site. The pads are the tops of what is left standing: a basement slab, a loading dock, a podium and a car park deck (100, 118, 141 and 163 yd), 14 m above the yard at most.',
 'Goblins wear hard hats. Gas bottles replace the kegs, skips hang on hooks, and steel is blue. A crane with a wrecking ball, an excavator and the half-demolished block are scenery.'],8.4,iw)
y=max(ya,yb)+4; w2=iw*0.72; image('out/b7-ice-tee-667.png',36,y,w2); image('out/b7-yard-tee-667.png',36+iw+16,y,w2)
for x in (36+w2+8,36+iw+16+w2+8): text(x,y+14,'667 x 375,',7.6,color=GREY); text(x,y+25,'other builds',7.6,color=GREY)
c.show_page()

def scenepage(title,sub,frames,fcap,close,rules,found):
    y=header(title,sub); fw=(W-72-16)/3
    for i,f in enumerate(frames): h=image(f,36+i*(fw+8),y,fw); text(36+i*(fw+8),y+h+11,fcap[i],7.8,color=GREY)
    y+=h+22; cw=250; hc=image(close,36,y,cw); text(36,y+hc+11,'Another build, standing.',7.8,color=GREY)
    x=36+cw+18; mw=W-36-x; text(x,y+8,'How it plays',10.5,True); y2=y+20
    for role,what in rules: text(x,y2,role,8.2,True); y2=para(x+98,y2,what,8.2,mw-98)+3
    y2+=4; text(x,y2+8,'What the checks found',10.5,True); bullets(x,y2+22,found,8.2,mw)
    c.show_page()

mA=OD['mine']['levels']['amateur']
g=GS['ice']; o=OD['ice']['levels']
scenepage('The Ice citadel','Ice breaks easily and the ball carries on through it; packed snow swallows the ball; everything is slippery. A ball on the best way in of a seven-storey build on the Inner ward:',
 ['out/b7-ice-s3-2-f0.png','out/b7-ice-s3-2-f2.png','out/b7-ice-s3-2-f4.png'],['Standing.','1 s after the ball.','6 s after: all 7 goblins out, 97% down.'],'out/b7-ice-close.png',
 [('Ice','Columns and beams. The ball breaks it at 4 m/s (the mine\'s timber: 12) and keeps 85% of its speed (the mine: 65%). Ice that falls breaks at 6 m/s (10). Pale ice breaks at any touch; dark blue ice takes two hits.'),
  ('Packed snow','Where the mine has stone. The ball buries itself: that block crumbles and the ball stops dead.'),
  ('Ice lanterns','Where the mine has crates. The ball keeps 92% of its speed through one (the mine: 75%).'),
  ('Frost bomb','The keg: it shatters the ice round it but kicks less than a keg.'),
  ('Friction','0.2 everywhere (the mine: 0.6), so there are no leaning braces, A-frames or ramps: they slid.')],
 ['%d of %d generated builds passed the checks (the mine: about %s). 17 were kept: 3 of each size, 2 set pieces, 3 arms.'%(g['passed'],g['tried'],pc(MINE_PASS)),
  'It is the easiest scene: %.1f balls a build for an Amateur (the mine: %.1f), and %s of builds cleared by one ball (the mine: %s).'%(o['amateur']['mean'],mA['mean'],pc(o['amateur']['one']),pc(mA['one'])),
  'One build (s3-1 on the Inner ward) is a misfit: the first ball touches it only 1 time in 6. It would be dropped or moved.',
  'Ice on snow was hard to read at first. I deepened the ice to mid-blue and darkened the pads; an art pass would go further.'])
g=GS['yard']; o=OD['yard']['levels']
scenepage('The Demolition yard','Concrete takes two hits unless it is marked cracked; the ball goes through glass almost freely; steel never breaks. The ground floor of every tower is cracked (the red X). A ball on a five-storey build on the Podium:',
 ['out/b7-yard-s3-3-f0.png','out/b7-yard-s3-3-f2.png','out/b7-yard-s3-3-f4.png'],['Standing.','1 s after: the gas bottles go up.','6 s after: all 7 goblins out, 77% down.'],'out/b7-yard-close.png',
 [('Concrete','Columns and slabs. A plain piece takes two hits from the ball, a banded one three, a cracked one (red X) one. The ball keeps 46% of its speed through it (the mine: 65%). It breaks if it falls at 9 m/s.'),
  ('Steel','The blue pieces, where the mine has stone: heavy, and the ball never breaks them.'),
  ('Glazing','Where the mine has crates. The ball keeps 95% of its speed through glass.'),
  ('Gas bottles','The keg, with the same blast. A skip hangs on a hook where the bucket was.'),
  ('Friction','0.7, a little grippier than the mine.')],
 ['Only %d of %d generated builds passed. 12 were kept, with just one of the biggest size and one set piece. Most failures were too strong: one ball on the best way in didn\'t bring down 60%%.'%(g['passed'],g['tried']),
  'Per build it costs about what the mine costs: %.1f balls for an Amateur (the mine: %.1f), %s cleared by one ball.'%(o['amateur']['mean'],mA['mean'],pc(o['amateur']['one'])),
  'One arm build (arm-2 on the Podium) is a misfit at Beginner: its first ball never touches it.',
  'Cracking the whole ground floor is what made it work. With one cracked leg a tower, only 15 builds passed.'])

# ---------- page 4: numbers ----------
y=header('The numbers, against the mine','Every kept build played to the end, 12 times at each level, with the game\'s flight and the same simulated player as the mine\'s books. A run is the endless run with your bank (8 balls, a clear +2, a one-ball clear +3, one fewer from the 6th build).')
cols=['Scene','Level','Balls a build','Cleared by one ball','First ball touches','Run: builds (median)','Run: reaches build 10','Race to 3']
xs=[36,130,200,280,380,474,584,690]
for x,s in zip(xs,cols): text(x,y+6,s,8,True)
y+=14; line(36,y,W-36,y)
for t,name in (('mine','Cliffside mine'),('ice','Ice citadel'),('yard','Demolition yard')):
    j=OD[t]
    for k,l in enumerate(LV):
        y+=13; L=j['levels'][l]; b=j['bank'][l][6]
        if k==0: text(xs[0],y,name,8.4,True)
        for x,s in zip(xs[1:],[LAB[l],'%.1f'%L['mean'],pc(L['one']),pc(L['touch']),str(b['p50']),pc(b['reach10']),str(j['race']['3'][l]['p50'])]): text(x,y,s,8.4)
    y+=5; line(36,y,W-36,y)
y+=18; mw=(W-72-24)/2; y0=y
text(36,y,'What I found',10.5,True)
ya=bullets(36,y+15,['The Ice citadel is clearly the easiest: fewer balls a build, about half cleared by one ball, and most runs reach build 10. It could be the gentle scene, or be made harder (ice that needs 6 m/s to break, say).',
 'The Demolition yard costs about what the mine does per build, but its runs go further, partly because it has only one big build and one set piece to draw from.',
 'Both scenes run on the mine\'s rules engine with each material\'s numbers swapped. The mine\'s builds and odds are unchanged.'],8.4,mw)
text(36+mw+24,y0,'Still open',10.5,True)
bullets(36+mw+24,y0+15,['Should the Ice citadel stay easy, as the starting scene, or be tightened to match the mine?',
 'The yard needs more builds of the biggest size and more set pieces. Mark more pieces as cracked, or hand-make some?',
 'Which scene goes into the game first? The start screen would pick the scene, as in Cannon Duel and Photo Finish.',
 'All the numbers here are my proposals and simulations, not tuned from play.'],8.4,mw)
c.show_page(); surf.finish(); print('wrote',OUT)
