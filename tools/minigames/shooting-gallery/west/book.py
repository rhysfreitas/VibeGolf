# Old West town concept book 1 (white pages). Run after west.cjs, shoot.mjs (renders copied to ../out/west-greybox-*.png) and odds.mjs.
import json, cairocffi as cairo
W,H=792,612; OUT='../out/Shooting-Gallery-Old-West-book-1.pdf'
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
    text(36,H-22,'VibeGolf · Shooting Gallery · Old West town · concept book 1 · 12 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
def bar(x,y,w,h,f,colr,label): col((0.94,0.94,0.95)); c.rectangle(x,y,w,h); c.fill(); col(colr); c.rectangle(x,y,w*f,h); c.fill(); text(x+w+5,y+h-1.5,label,7.5,True)
header('Old West town: a mining town up a gulch','A 3D grey-box from where you hit. Shapes and layout only: no art, and each target is a plain plate. Nothing in the game has changed.')
h=image('../out/west-greybox-tee.png',36,80,720)
y=80+h+20; cw=228
for i,(t,b) in enumerate([('Not a flat street','The town climbs a red-rock gulch. The street steps up in four levels and bends left then right, from the corral below you to the church on the hill at about 200 yd.'),
    ('The twist: the ore train','A timber trestle crosses the whole gulch at 87 yd, 20 m up, and three ore carts glide slowly along it. They are the only moving targets: lead them a little. Everything else is seen under or beside the trestle.'),
    ('Four bays','The booth is about 17 m wide with four mats. You are on the second; the other three golfers stand at theirs (drawn see-through here, so they never hide a target).')]):
    x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,8.6,cw)
c.show_page()
header('Over your shoulder','Near left the water tower, near right the mine headframe, the trestle between their buttes; behind it the saloon on its bench and the jail and bank on the mesa; the street stepping up the middle to the far bench and the church.')
h=image('../out/west-greybox-over-the-shoulder.png',36,80,720)
text(W/2,80+h+18,'Translucent plate = a target’s hit area at true size, facing the tee. Yellow plates with an arrow = the moving ore carts.',8.2,color=GREY,align='c')
c.show_page()
header('From above, and the numbers','52 targets (the camp has 48): seven set pieces plus the ore train, from 36 to 208 yd and from 5 m below the tee to 26 m above it.')
h=image('../out/west-greybox-from-above.png',36,80,430)
x=486; y=92; text(x,y,'Where the targets are',11,True); y+=6
G={}
for t in C:
    k=t['where'].split(':')[0]
    k={'Below the saloon':'Saloon','Foreground left':'Foreground','Foreground right':'Foreground','The corral':'The street','Lower street':'The street','Upper street':'The street','The trestle (moving)':'Ore train','Far bench':'Far bench and church','The hill':'Far bench and church'}.get(k,k)
    G.setdefault(k,[]).append(t)
for k in ['Water tower','Mine','Foreground','The street','Ore train','Saloon','Mesa','Far bench and church']:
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
yy+=15; para(36,yy,'The shy one (38) is back: no dot, two eyes in a cave at the mesa’s foot. One hidden character in every scene.',8.4,430)
c.show_page()
header('The 52 targets, numbered','Same view with numbers. Star = sets off a surprise. Arrow = moving. Sizes at Amateur. Height is measured from the tee, in metres.')
h=image('../out/west-greybox-tee-numbered.png',126,74,540)
y0=74+h+14; colw=240
for i,t in enumerate(sorted(C,key=lambda q:q['n'])):
    cx=36+(i//18)*colw; y=y0+(i%18)*10.2
    if i%18==0:
        for lbl,dx,al in (('#',8,'r'),('Target',13,'l'),('Where',104,'l'),('yd',196,'r'),('Ht',214,'r'),('Pts',234,'r')): text(cx+dx,y-3,lbl,5.8,True,GREY,al)
    y+=6; star=t['sur'] and t['sur']!='Hidden target'
    text(cx+8,y,str(t['n']),6.3,True,align='r'); text(cx+13,y,t['name']+(' ★' if star else ''),6.3,color=RED if star else INK)
    text(cx+104,y,t['where'].replace('Water tower: ','Tower, ').replace('Saloon: ','Saloon, ').replace('Mesa: ','Mesa, ').replace('Mine: ','Mine, ').replace('The hill: ','').replace('Far bench: ','').replace(' (moving)','')[:24],5.9,color=GREY)
    text(cx+196,y,'%d'%round(t['d']/0.9144),6.3,align='r'); text(cx+214,y,'%+d'%round(t['y']),6.3,align='r'); text(cx+234,y,str(t['pts']),6.3,True,align='r')
c.show_page(); surf.finish(); print('ok')
