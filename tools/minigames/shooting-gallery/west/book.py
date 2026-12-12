# Old West town concept book 1 (white pages). Run after west.cjs, shoot.mjs (renders copied to ../out/west-greybox-*.png) and odds.mjs.
import json, cairocffi as cairo
W,H=792,612; OUT='../out/Shooting-Gallery-Old-West-book-2.pdf'
C=json.load(open('west.json'))['targets']; O=json.load(open('odds.json'))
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
    text(36,H-22,'VibeGolf · Shooting Gallery · Old West town · concept book 2 · 12 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def bar(x,y,w,h,f,colr,label): col((0.94,0.94,0.95)); c.rectangle(x,y,w,h); c.fill(); col(colr); c.rectangle(x,y,w*f,h); c.fill(); text(x+w+5,y+h-1.5,label,7.5,True)
header('Old West town, round 2: a mining town under a cliff','A 3D grey-box from where you hit. Shapes and layout only: no art, and each target is a plain plate. Nothing in the game has changed.')
h=image('../out/west-greybox-tee.png',36,80,720)
y=80+h+20; cw=228
for i,(t,b) in enumerate([('High and close on the left only','The mine is built up a cliff that starts about 55 yd out and climbs in five ledges to about 30 m above you: ore bin, adit, assay shack, hoist, and the headframe wheel on top. Nineteen targets sit on it. Nothing tall stands on the right.'),
    ('The right side opens out','Past the corral the desert runs away to the right: a ranch gate and a wagon on a low bench, the water tower way back at about 185 yd, and the church on its hill at about 213 yd.'),
    ('The trestle, running away from you','It leaves the mine tunnel high on the cliff at 77 yd and runs diagonally to the bank\u2019s mesa at 129 yd, so the four ore carts on it get smaller as they go. The saloon and the street sit under it.')]):
    x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,8.6,cw)
c.show_page()
header('Over your right shoulder','The cliff and its mine on the left, the trestle leaving the tunnel for the mesa, the saloon under it, and the open desert to the right with the water tower and the church far back. The booth has four bays; you are on the second mat.')
h=image('../out/west-greybox-over-the-shoulder.png',36,80,720)
text(W/2,80+h+18,'Translucent plate = a target’s hit area at true size, facing the tee. Yellow plates with an arrow = the moving ore carts.',8.2,color=GREY,align='c')
c.show_page()
header('From above, and the numbers','50 targets (the camp has 48), from 36 to 213 yd and from 5 m below the tee to 27 m above it.')
h=image('../out/west-greybox-from-above.png',36,80,430)
x=486; y=92; text(x,y,'Where the targets are',11,True); y+=6
G={}
for t in C:
    k=t['where'].split(':')[0]
    k={'Foreground':'Foreground and corral','The corral':'Foreground and corral','The open range':'Foreground and corral','The street':'Street and saloon','Saloon':'Street and saloon','The trestle (moving)':'Ore train','Far right':'The open right side','Cliff':'The cliff and mine','Mesa':'Jail and bank mesa'}.get(k,k)
    G.setdefault(k,[]).append(t)
for k in ['The cliff and mine','Ore train','Foreground and corral','Street and saloon','Jail and bank mesa','The open right side']:
    g=G[k]; y+=14; text(x,y,k,8.4,True); text(x+118,y,'%d targets'%len(g),8.4); text(x+270,y,'%d–%d yd, %+.0f to %+.0f m'%(min(t['d'] for t in g)/0.9144,max(t['d'] for t in g)/0.9144,min(t['y'] for t in g),max(t['y'] for t in g)),8.0,color=GREY,align='r'); line(x,y+5,x+270,y+5)
y+=28; text(x,y,'Swings that hit a target',11,True); y+=6
text(x,y+8,'Simulated decent amateur, game physics, aiming at each target in turn.',7.2,color=GREY); y+=18
for lbl,f,cl in (('Tin Gallery today',0.15,GREY),('Backwoods camp, Amateur',0.32,(0.75,0.5,0.48)),('Old West, Amateur',O['s1']['any'],RED),('Old West, Beginner',O['s1.3']['any'],RED)):
    text(x,y+8.5,lbl,7.6); bar(x+118,y,110,10,f,cl,'%d%%'%round(f*100)); y+=15
y=para(x,y+14,'The ore carts are counted standing still; in play you lead them, which will cost a little. Rock and the trestle getting in the way are not counted.',8.2,270)
yy=80+h+22
text(36,yy,'Surprises',11,True); yy+=4
for t in [t for t in C if t['sur'] and t['sur']!='Hidden target']:
    yy+=13; text(36,yy,'%d  %s'%(t['n'],t['name']),8.4,True); 
    for j,ln in enumerate(wrap(t['sur'],8.2,300)): text(166,yy+j*11,ln,8.2)
    yy+=11*(len(wrap(t['sur'],8.2,300))-1)
yy+=15; para(36,yy,'The shy one (43) is back: no dot, two eyes in a cave at the mesa’s foot. One hidden character in every scene.',8.4,430)
c.show_page()
header('The 50 targets, numbered','Same view with numbers. Star = sets off a surprise. Arrow = moving. Sizes at Amateur. Height is measured from the tee, in metres.')
h=image('../out/west-greybox-tee-numbered.png',126,74,540)
y0=74+h+14; colw=240
for i,t in enumerate(sorted(C,key=lambda q:q['n'])):
    cx=36+(i//17)*colw; y=y0+(i%17)*10.4
    if i%17==0:
        for lbl,dx,al in (('#',8,'r'),('Target',13,'l'),('Where',104,'l'),('yd',196,'r'),('Ht',214,'r'),('Pts',234,'r')): text(cx+dx,y-3,lbl,5.8,True,GREY,al)
    y+=6; star=t['sur'] and t['sur']!='Hidden target'
    text(cx+8,y,str(t['n']),6.3,True,align='r'); text(cx+13,y,t['name']+(' ★' if star else ''),6.3,color=RED if star else INK)
    text(cx+104,y,t['where'].replace('Cliff: ','Cliff, ').replace('Saloon: ','Saloon, ').replace('Mesa: ','Mesa, ').replace('Far right: ','').replace(' (moving)','')[:24],5.9,color=GREY)
    text(cx+196,y,'%d'%round(t['d']/0.9144),6.3,align='r'); text(cx+214,y,'%+d'%round(t['y']),6.3,align='r'); text(cx+234,y,str(t['pts']),6.3,True,align='r')
c.show_page(); surf.finish(); print('ok')
