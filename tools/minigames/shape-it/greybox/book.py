import cairocffi as cairo
from PIL import Image
W,H=792,612; OUT='out/Shape-It-new-scenes-grey-box-book-2.pdf'
s=cairo.PDFSurface(OUT,W,H); c=cairo.Context(s); PAGE=[0]
INK=(0.1,0.1,0.12); GREY=(0.42,0.42,0.46); LIGHT=(0.8,0.8,0.83)
def col(k): c.set_source_rgb(*k)
def font(sz,bold=False): c.select_font_face('DejaVu Sans',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL); c.set_font_size(sz)
def text(x,y,t,sz=9,bold=False,color=INK,align='l'):
    font(sz,bold); col(color); w=c.text_extents(t)[4]; c.move_to(x-(w if align=='r' else w/2 if align=='c' else 0),y); c.show_text(t)
def wrap(t,sz,w,bold=False):
    font(sz,bold); out=[]; ln=''
    for wd in t.split():
        tr=(ln+' '+wd).strip()
        if c.text_extents(tr)[4]>w and ln: out.append(ln); ln=wd
        else: ln=tr
    if ln: out.append(ln)
    return out
def para(x,y,t,sz,w,color=INK,lead=1.32):
    for ln in wrap(t,sz,w): text(x,y,ln,sz,color=color); y+=sz*lead
    return y
def line(x1,y1,x2,y2,k=LIGHT,lw=.5): col(k); c.set_line_width(lw); c.move_to(x1,y1); c.line_to(x2,y2); c.stroke()
def image(path,x,y,w,crop=None):
    im=Image.open(path).convert('RGB')
    if crop: im=im.crop(crop)
    im.save('/tmp/_p.png'); cs=cairo.ImageSurface.create_from_png('/tmp/_p.png'); k=w/cs.get_width(); h=cs.get_height()*k
    c.save(); c.translate(x,y); c.scale(k,k); c.set_source_surface(cs,0,0); c.paint(); c.restore(); col(LIGHT); c.set_line_width(.6); c.rectangle(x,y,w,h); c.stroke(); return h
def header(t,sub):
    PAGE[0]+=1; text(36,40,t,17,True); y=56
    for ln in wrap(sub,9.2,W-72): text(36,y,ln,9.2,color=GREY); y+=12
    line(36,y-4,W-36,y-4,LIGHT,.8)
    text(36,H-22,'VibeGolf · Shape It · new scenes · grey-box book 2 · 15 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
    return y+6
def cols3(y,items,cw=228):
    for i,(t,b) in enumerate(items):
        x=36+i*(cw+18); text(x,y,t,10.5,True); para(x,y+14,b,8.6,cw)
def tick(x,y,t):
    col(INK); c.set_line_width(.9); c.rectangle(x,y-8,9,9); c.stroke(); text(x+14,y,t,9)
def rules(y0,y1,step=20):
    y=y0
    while y<y1: line(36,y,W-36,y,LIGHT,.5); y+=step


# 1 cover
y=header('Shape It: two new scenes (round 2)','A 3D grey-box of each idea, seen from where you hit. Shapes and layout only, no art pass. Nothing in the game has changed.')
h=image('out/c-tee-gate.jpg',36,y+4,354); image('out/f-tee-gate.jpg',402,y+4,354)
yy=y+4+h+16; text(36,yy,'Cloud Fiesta',12,True); text(402,yy,'The Fountains',12,True)
para(36,yy+15,'Balloons in their own cloudscape. You hit from a wooden deck slung under one giant balloon. Balloons carry the gates and rings, and a blimp in the top right carries the flight map.',8.8,340)
para(402,yy+15,'A resort lake at blue hour, seen from a lakeside terrace with the hotel as the backdrop. The gates and hoops are the fountain itself. Our own resort, not a copy of a real one.',8.8,340)
yy+=70; text(36,yy,'Changed this round (your picks, 15 December)',11,True); yy+=16
for a,b in [('Fountain gates','A gate is two vertical streams of water and nothing else. There is nothing across the top.'),
 ('Fountain hoops','All water: one jet climbs to the foot of the hoop and fans out into two streams that run round it and meet at the top.'),
 ('Shape on the lake','Dropped. No line of jets under the flight.'),
 ('Cloud Fiesta tee','A hanging deck under one giant balloon, with nothing but sky below. The peak is gone.'),
 ('Unchanged','Look only: the same game as the Launch Bay in every scene, so bests compare. The blimp is the map, top right. A plane flies your line in smoke on a full shape. The gates drawn are the game\'s own (a 7 iron draw at Amateur: 60, 117 and 140 yd).')]:
    text(36,yy,a,8.8,True); yy=para(130,yy,b,8.8,620)+4
c.show_page()
# 2
y=header('Cloud Fiesta: the view from the deck (gates)','Beginner and Amateur. The deck hangs on cables from a giant balloon overhead; the front is open. The picture is the size and shape of a phone held sideways.')
h=image('out/c-tee-gate.jpg',36,y,720)
cols3(y+h+20,[('Gates between pairs of balloons','Each gate is a rope of pennants between two balloons, with a weighted streamer hanging at each side. Fly between the streamers; height does not count. The gold pennants in the middle are the perfect band.'),
 ('The blimp is the map','It holds station up and to the right and rides with your view, so it is always in the same place. Top: the shape from above. Bottom: from the side. It names the shape and the club. Tap it to aim.'),
 ('The deck','Planks under your feet, a rail down each side, and the cables running up out of view. Cloud towers step back on both sides of a clear lane, with about 75 balloons at every depth.')])
c.show_page()
# 3
y=header('Cloud Fiesta: rings (Pro and Tour), and where you are','Left: rings hang under single balloons, one behind the next along the flight (a 7 iron fade). Right: your balloon and deck from the side, with the ring balloons and the blimp ahead of it.')
h=image('out/c-tee-ring.jpg',36,y,430); h2=image('out/c-side.jpg',478,y,278)
yy=y+max(h,h2)+18
cols3(yy,[('A hoop under one balloon','The hoop hangs square to the flight with a weight below it to keep it steady. The gold inner hoop is the perfect centre. Height counts here, as it does now with rings.'),
 ('Nothing under the ball','There is no ground at all, the same as space past the flight deck. A miss drops into the cloud and is gone.'),
 ('Things that drift','Balloons rise and sink slowly, the deck and the blimp sway a little. The gate and ring balloons hold still while you hit. A plane or a second blimp can cross far off now and then, as scenery.')])
c.show_page()
# 4
y=header('Cloud Fiesta: from the side, and a full shape','Left: from off your left side, your balloon and deck on the right and the three gates stepping away. Right: threading all three sends a biplane along your line trailing smoke, and the gate balloons fire their burners and climb away.')
h=image('out/c-over.jpg',36,y,354); image('out/c-full.jpg',402,y,354)
yy=y+h+20; text(36,yy,'The numbers',11,True); yy+=16
rows=[('Deck','20 m wide, 15 m deep, 100 m above the cloud'),('Your balloon','62 m across, its crown 105 m above the deck'),('Gates (7i draw)','60, 117, 140 yd out; ball 17, 28, 24 m up'),('Gate balloons','about 10 to 22 m across, bigger further out'),
 ('Blimp','72 m long, about 120 yd away, up and right'),('Cloud towers','70 to 700 m tall, none within 200 yd of your line'),('Far balloons','about 75, from 150 yd to over a mile'),('Light','bright late morning, sun over your left shoulder')]
for i,(a,b) in enumerate(rows):
    x=36 if i<4 else 402; ry=yy+(i if i<4 else i-4)*15; text(x,ry,a,8.6,True); text(x+96,ry,b,8.6)
c.show_page()
# 5
y=header('The Fountains: the view from the tee (gates)','Beginner and Amateur. You hit from a terrace 4 m above the lake. Each gate is two vertical streams of water; fly between them.')
h=image('out/f-tee-gate.jpg',36,y,720)
cols3(y+h+20,[('Two streams make a gate','Nothing across the top, so the streams can stand as tall as they like: here 38 to 52 m. Near gates are narrow and far ones wide, as now. A low row of small jets runs across the water between them, with the middle few lit gold for the perfect band.'),
 ('The show board is the map','A lit marquee hangs in the top right, in the same place as the Launch Bay screen: the shape from above, and from the side.'),
 ('The lake','The hotel is the backdrop across the water, with the town round the shore. The show jets idle low in a long arc and three rings across the lake until you hit.')])
c.show_page()
# 6
y=header('The Fountains: hoops of water (Pro and Tour)','Left: the three hoops for a 7 iron fade. Middle: closer. Right: the gates, closer, for comparison.')
h=image('out/f-tee-ring.jpg',36,y,400); cg=(640,20,1050,620); w2=152; image('out/f-tee-ring.jpg',448,y-0,w2,(640,150,1050,750)); image('out/f-tee-gate.jpg',448+w2+6,y,w2,cg)
yy=y+max(h,w2*600/410)+18
cols3(yy,[('How a hoop is made','One jet climbs from the lake to the foot of the hoop and splits into two streams that run round it and meet at the top, with spray falling off. Not something water really does, but it reads at once.'),
 ('The perfect centre','A small inner hoop of water lit gold. Height counts here, as it does now with rings.'),
 ('Reading it','White water against lit hotel windows is the hardest case, and it is the far hoop that sits there. In the art pass the hoops would be lit from below in a colour the hotel is not.')])
c.show_page()
# 7
y=header('The Fountains: a full shape, and the lake from above','Left: threading all three gates sets off the whole lake. Right: the same with hoops. Below: the lake from behind your left shoulder.')
h=image('out/f-full.jpg',36,y,354); image('out/f-full-ring.jpg',402,y,354)
y2=y+h+10; h2=image('out/f-over.jpg',36,y2,300)
x=354; yy=y2+12; text(x,yy,'The numbers',11,True); yy+=16
for a,b in [('Lake','560 m long, 600 m wide; terrace 4 m above it'),('Hotel','150 m tall, 750 yd away, lit arcade at the water'),('Gate streams','38 to 52 m tall, 5 to 12 m apart (Amateur)'),('Hoops','5 to 12 m across (Pro), on jets 18 to 27 m tall'),('Show jets','a 390 m arc of 57, three rings of 22 to 26'),('Idle','jets play 7 to 17 m high, clear of your line'),
 ('As you pass a gate','jets fire up beside its streams'),('Full shape','the arc goes to 60 to 95 m, the centre jet to 128 m'),('A miss','a splash where the ball lands'),('Light','blue hour: afterglow, lit windows and lamps')]:
    text(x,yy,a,8.6,True); text(x+104,yy,b,8.6); yy+=14
c.show_page()
# 8
y=header('To decide, and your notes','Tick or write on this page. The same questions are in the picker in the chat.')
qs=[('1. The Fountains','Good to brief','Changes (note them below)','Another round'),('2. Cloud Fiesta','Good to brief','Changes (note them below)','Another round'),
 ('3. The fountain hoop\'s gold centre','Small gold hoop, as drawn','A gold jet up through the middle','No centre marker'),('4. Which first','Both in one build','Fountains first','Cloud Fiesta first')]
for q,a,b,d in qs:
    text(36,y+12,q,10,True); tick(60,y+30,a); tick(280,y+30,b); tick(520,y+30,d); y+=50
text(36,y+12,'Notes',10,True); rules(y+34,H-40)
c.show_page(); s.finish(); print(OUT, PAGE[0])
