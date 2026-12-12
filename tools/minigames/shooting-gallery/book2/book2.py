import json, math, cairocffi as cairo
W,H=792,612; OUT='Shooting-Gallery-Backwoods-Camp-book-2.pdf'
C=json.load(open('camp.json'))['targets']; O=json.load(open('odds2.json'))
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83); RED=(0.84,0.16,0.13)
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
    text(36,H-22,'VibeGolf · Shooting Gallery · Backwoods Camp · concept book 2 · 12 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def bar(x,y,w,h,f,colr,label): col((0.94,0.94,0.95)); c.rectangle(x,y,w,h); c.fill(); col(colr); c.rectangle(x,y,w*f,h); c.fill(); text(x+w+5,y+h-1.5,label,7.5,True)
# 1
header('Round 2: a camp you stand inside','A 3D grey-box of the idea, from where you hit. Shapes and layout only: no art, no props on the targets yet. Nothing in the game has changed.')
h=image('../out/greybox-tee.png',36,80,720)
y=80+h+20; cw=228
for i,(t,b) in enumerate([('A booth round the tee','Posts, a beam and a tin roof frame the view, with lanterns and side counters, like the Bass Pro counter. You hit through the open front from a deck 6 m above the creek (book 1 had you 22 m up, looking at a hillside).'),
    ('Set pieces at different depths','A stacked-stone bluff close on the left, a windmill tower close on the right, a cabin on a rock shelf and a mesa behind them, and a creek that steps down the middle from a far pond. Canyon walls wrap round both sides.'),
    ('Just hit the target','Targets sit up the rocks and the tower at every height, so most are hit by the ball in flight, not by landing near them. The closest ones are hit on the way up; nothing needs a sensible lie.')]):
    x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,8.6,cw)
c.show_page()
# 2
header('Over your shoulder','The same scene from above and behind the booth, to show the depth: near bluff and tower, cabin and mesa behind, the creek stepping down from the far pond, the ridge and lookout at the back.')
h=image('../out/greybox-over-the-shoulder.png',36,80,720)
text(W/2,80+h+18,'Each translucent plate is a target’s hit area at its true size; the red dot is the bullseye. They all face the tee.',8.2,color=GREY,align='c')
c.show_page()
# 3
header('From above, and the numbers','Seven set pieces, 48 targets, from 33 m to 190 m out and from 5 m below the tee to 27 m above it.')
h=image('../out/greybox-from-above.png',36,80,430)
x=486; y=92
text(x,y,'Where the targets are',11,True); y+=6
groups={}
for t in C:
    k=t['where'].split(':')[0]; k={'Below the cabin':'Cabin','Foreground left':'Foreground','Foreground right':'Foreground','The camp':'Creek, camp and yard','The creek':'Creek, camp and yard','The yard':'Creek, camp and yard','The far pond':'Far pond and ridge','The ridge':'Far pond and ridge'}.get(k,k)
    groups.setdefault(k,[]).append(t)
for k in ['Bluff','Windmill','Foreground','Creek, camp and yard','Cabin','Mesa','Far pond and ridge']:
    g=groups[k]; y+=14; text(x,y,k,8.4,True); text(x+118,y,'%d targets'%len(g),8.4); text(x+270,y,'%d–%d yd, %+.0f to %+.0f m'%(min(t['d'] for t in g)/0.9144,max(t['d'] for t in g)/0.9144,min(t['y'] for t in g),max(t['y'] for t in g)),8.0,color=GREY,align='r'); line(x,y+5,x+270,y+5)
y+=30; text(x,y,'Swings that hit a target',11,True); y+=6
text(x,y+8,'Simulated decent amateur, game physics, aiming at each target in turn.',7.2,color=GREY); y+=18
for lbl,f,cl in (('Tin Gallery today',0.15,GREY),('Book 1 hillside, Amateur',0.36,(0.75,0.5,0.48)),('This layout, Amateur',O['s1']['any'],RED),('This layout, Beginner',O['s1.3']['any'],RED)):
    text(x,y+8.5,lbl,7.6); bar(x+118,y,110,10,f,cl,'%d%%'%round(f*100)); y+=15
y+=6
y=para(x,y+8,'About the same as book 1, because the targets are the same angular size. The layout changed for feel, not odds. The two ways to lift the hit rate from book 1 still apply: scenery that reacts to any ball, and letting targets grow and overlap.',8.2,270)
yy=80+h+22
text(36,yy,'What this grey-box does not show yet',11,True)
yy=para(36,yy+15,'Each target is a plain plate. In the game it is the thing itself (the bear on its ledge, the screen door, the windmill wheel) with a glowing dot, and it does its gag when hit. '
 'A few plates are half tucked behind rock here; that gets cleaned up in the real blockout. The rock is flat-shaded stacked slabs standing in for proper ledge stone, moss, falls and trees.',8.6,430)
yy+=8; text(36,yy,'One thing to know',11,True)
para(36,yy+15,'The low, close targets (creek, pool, pickup, mailbox: about a quarter of the 48) are part swings or shots caught low on the way up. Everything up the rocks and tower is a full swing with the club that passes through at that height.',8.6,430)
c.show_page()
# 4
header('The 48 targets, numbered','Same view with numbers. Star in the view = sets off a surprise. Sizes at Amateur, metres. Height is measured from the tee.')
h=image('../out/greybox-tee-numbered.png',116,74,560)
y0=74+h+16; colw=240
for i,t in enumerate(sorted(C,key=lambda q:q['n'])):
    cx=36+(i//16)*colw; y=y0+(i%16)*10.6
    if i%16==0:
        for lbl,dx,al in (('#',8,'r'),('Target',13,'l'),('Where',98,'l'),('yd',196,'r'),('Ht',214,'r'),('Pts',234,'r')): text(cx+dx,y-3,lbl,5.8,True,GREY,al)
    y+=6
    text(cx+8,y,str(t['n']),6.4,True,align='r'); text(cx+13,y,t['name']+(' ★' if t['sur'] and t['sur']!='Hidden target' else ''),6.4,color=RED if t['sur'] and t['sur']!='Hidden target' else INK)
    text(cx+98,y,t['where'].replace('Windmill: ','Windmill, ').replace('Bluff: ','Bluff, ').replace('Cabin: ','Cabin, ').replace('Mesa: ','Mesa, ').replace('The ridge: ','').replace('The yard: ','')[:26],6.0,color=GREY)
    text(cx+196,y,'%d'%round(t['d']/0.9144),6.4,align='r'); text(cx+214,y,'%+d'%round(t['y']),6.4,align='r'); text(cx+234,y,str(t['pts']),6.4,True,align='r')
c.show_page(); surf.finish(); print('ok')
