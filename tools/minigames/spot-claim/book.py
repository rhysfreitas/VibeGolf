# Spot Claim grey-box book 1 (white landscape pages). Run after shoot.mjs and odds.mjs.
import json, cairocffi as cairo
W,H=792,612; OUT='out/Spot-Claim-grey-box-book-1.pdf'; O=json.load(open('odds.json'))
INK=(0.13,0.14,0.16); GREY=(0.45,0.47,0.5); LIGHT=(0.8,0.81,0.83); BLUE=(0.18,0.44,0.71); RED=(0.78,0.22,0.18)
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
def bullets(x,y,items,sz=8.8,mw=300,gap=4):
    for it in items:
        text(x,y,'•',sz); y=para(x+10,y,it,sz,mw-10)+gap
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
    text(36,H-22,'VibeGolf · Spot Claim · grey-box book 1 · 15 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
    return y+8
def notes(y0,x0=36,x1=W-36):
    text(x0,y0,'Notes',8,True,GREY); y=y0+18
    while y<H-36: line(x0,y,x1,y,LIGHT,0.5); y+=18
pc=lambda v:'%d%%'%round(v*100)
LV=O['levels']; G=O['games']
# ---- 1: the game
y=header('Spot Claim: the game and the board','A grey-box of the idea: shapes, layout and numbers, no art. Nothing in the game has changed. One board, the same in all three scenes; only the look differs.')
text(36,y+8,'Your picks',11,True)
yy=bullets(36,y+26,['A 3x3 board of nine spots, three distances by three lines.','Land in a spot and it turns your colour. Any hit on a rival\'s spot steals it. Nothing ever locks.',
 'Three in a row wins at once. If nobody has a line when the clock runs out, most spots wins.','Real time against the computer or online, plus turns in the same room.',
 'Three scenes, look only: the Game Table, the Tournament Grounds, and your lost chessboard (black and white first, more colours for more players).'],8.8,330)
text(36,yy+8,'What I have added (proposals)',11,True)
bullets(36,yy+26,['Spots 30 yd apart, rows at 115, 145 and 175 yd. Three clubs cover the board: a wedge, a short iron and a mid iron.',
 'Spot size by player, same centres: Beginner 20 yd across, Amateur 14, Pro 10, Tour 7. Each device draws the spots at its own player\'s size; in turns they resize for whoever is up.',
 'You hit from 16 m above the near edge and the board tips up 20% toward the back, so all three rows read from the mat. Without that the far rows fold into a thin strip.',
 'The spot you most need is ringed in gold (here: the far middle, to finish your line). Tap any spot to aim at it.'],8.8,330)
# plan
px,py,sc=440,y+18,2.55   # yd -> pt
def P(xyd,dyd): return px+150+xyd*sc, py+255-(dyd-100)*sc
col((0.955,0.95,0.93)); x0,y0=P(-45,190); x1,y1=P(45,100); c.rectangle(x0,y0,x1-x0,y1-y0); c.fill()
own=[-1,0,-1,1,0,-1,-1,-1,1]
for i in range(9):
    cx,cy=P((i%3-1)*30,115+(i//3)*30)
    for S,dash,lw in [(20,[2,2],0.5),(14,[],1.1),(10,[1,1.5],0.5),(7,[],0.5)]:
        if i!=5 and S!=14: continue
        c.set_dash(dash); c.set_line_width(lw); col(INK); c.rectangle(cx-S*sc/2,cy-S*sc/2,S*sc,S*sc)
        if S==14 and own[i]>=0: col(BLUE if own[i]==0 else RED); c.fill_preserve(); col(INK)
        c.stroke(); c.set_dash([])
    if i==7: col((0.85,0.65,0.1)); c.set_line_width(1.6); c.arc(cx,cy,14*sc*0.8,0,6.283); c.stroke()
for d in (115,145,175): xx,yy2=P(-45,d); text(xx-6,yy2+3,'%d yd'%d,8,True,align='r')
for xo in (-30,0,30): xx,yy2=P(xo,100); text(xx,yy2+12,('%d yd left'%-xo if xo<0 else 'centre' if xo==0 else '%d yd right'%xo),7.5,color=GREY,align='c')
xx,yy2=P(30,145); text(xx+30,yy2-8,'Beginner 20',7,color=GREY); text(xx+30,yy2+1,'Amateur 14',7,True); text(xx+30,yy2+10,'Pro 10 · Tour 7',7,color=GREY)
xx,yy2=P(0,88); text(xx,yy2+14,'you (16 m up)',8,True,align='c'); c.set_line_width(0.6); col(GREY); c.move_to(xx,yy2+2); c.line_to(*P(0,100)); c.stroke()
text(px+150,py+312,'The board from above, to scale. Blue: yours. Red: your rival\'s. Gold ring: the spot to aim at.',7.5,color=GREY,align='c')
c.show_page()
# ---- 2-4: the scenes
def scene(key,title,sub,cols):
    y=header(title,sub); h=image('out/%s-tee.png'%key,36,y,452); image('out/%s-over.png'%key,500,y,256)
    text(36,y+h+12,'From the mat (phone landscape shape)',7.5,color=GREY); text(500,y+256*800/1400+12,'Over your shoulder',7.5,color=GREY)
    yy=y+256*800/1400+30
    for t,b in cols[:1]: text(500,yy,t,10,True); para(500,yy+13,b,8.4,256)
    yy=y+h+34
    for i,(t,b) in enumerate(cols[1:]):
        x=36+i*232; text(x,yy,t,10,True); para(x,yy+13,b,8.4,214)
    notes(yy+120)
    c.show_page()
scene('table','Scene 1: the Game Table','A games night left half finished, at giant size (about x250: the Spot Claim board would be 36 cm across on a real table). Spot Claim is the game in play; everything else lies round it.',
 [('Claiming','A chunky peg in your colour pops up in the spot and its socket fills with your colour. Stolen: the peg drops and the rival\'s rises.'),
  ('The board','Propped on two rule books so it tips toward you. Nine sockets, plain until claimed. Spare pegs and the peg tray lie beside it. You hit from the lid of the game\'s box, stacked on two more boxes.'),
  ('Round it, for layering','Left: a property-trading board mid-game (houses, hotels, money, dice, a token). Behind: a four-in-a-row rack with a game half played. Right: a block tower with blocks pulled and a lean. Front right: dominoes caught mid-topple.'),
  ('Further back','A house of cards, a chess board pushed aside with pieces down, a mug, a score pad and pencil, marbles and pawns. All look-alikes with no real brands. The room (wall, window, picture) is far behind.')])
scene('tourney','Scene 2: the Tournament Grounds','A tournament field on a rising meadow below a castle, on a bright day. You hit from the top deck of the royal box.',
 [('Claiming','The forecourt turns your colour, the pavilion beside it takes your stripes and your banner runs up its pole. Stolen: the banner drops and the rival\'s goes up.'),
  ('The field','Nine sawdust forecourts inside a white rail, each with a small round pavilion at its back corner. The forecourt is the spot; the pavilion and banner are how you read who holds it from the mat.'),
  ('Round it','The tilt down the left with two riders at either end, three covered stands full of crowd, banner poles along the rail, camp tents and a cart outside.'),
  ('Behind','The castle on the rise (gatehouse, curtain wall, keep), woods on the hills either side. The meadow climbs toward it, which is what tips the board toward you here.')])
scene('chess','Scene 3: the lost chessboard','Your idea: an ancient lost world, giant chess pieces in ruin round one clear board of nine unmarked tiles. A tile turns white or black for whoever claims it.',
 [('Claiming','The plain worn tile turns polished white or black. Stolen: it flips to the other colour. A third or fourth player would get jade green and red granite (proposal).'),
  ('The board','One heaved slab, its far end lifted on rubble, in an old paved court whose other flagstones are cracked, sunk and overgrown. You hit from the top of a ruined rook.'),
  ('The pieces','Standing behind: a leaning white king (about 75 m), a black queen, a headless knight with its head on the ground beside it. Fallen round the board: a queen on her side, a rook broken into drums, pawns half buried or toppled.'),
  ('The lost world','Broken columns with moss, a ruined wall with arches and steps behind the court, jungle all round, and the cliff walls of a table mountain with a waterfall closing the view.')])
# ---- 5: numbers
y=header('The numbers','Flown with the game\'s physics and its amateur miss (1,500 swings a distance and level), then 20,000 games played by two simple computer players who finish their own line, block yours, or take the best open spot.')
text(36,y+8,'Chance of landing in the spot you aim at',11,True)
hx=[36,150,222,294,366,438]; yy=y+28
for x,t in zip(hx,['Player (spot across)','115 yd row','145 yd row','175 yd row','All nine','Any spot']): text(x,yy,t,8.2,True,GREY)
line(36,yy+5,510,yy+5); yy+=18
for k in ['beginner','amateur','pro','tour']:
    L=LV[k]; vals=['%s (%d yd)'%(L['label'],L['S'])]+[pc(v) for v in L['rows']]+[pc(L['aimed']),pc(L['any'])]
    for x,t in zip(hx,vals): text(x,yy,t,9,k=='amateur')
    yy+=15
yy=para(36,yy+4,'Each level is flown with that player\'s own scatter (Beginner 1.5x the game\'s amateur, Pro 0.65x, Tour 0.42x: my assumption until real play data replaces it). "Any spot" includes landing in a neighbour by accident, which also claims or steals it.',7.8,474,GREY)
text(36,yy+14,'How long a game lasts (two Amateurs)',11,True)
g=G['2x18']; g12=G['2x12']
yy=bullets(36,yy+32,['Someone makes a line in about %d swings each (%d to %d in most games). At roughly 20 seconds a swing that is about 2 minutes, 1.5 to 3.5.'%(g['med'],g['p10'],g['p90']),
 'With a 12-swing clock %s of games end on a line; with 18 swings, %s. So the clock backup rarely decides it.'%(pc(g12['line']),pc(g['line'])),
 'About %.1f steals a game with two players, %.1f with three, %.1f with four. Three and four players finish a little sooner (about %d swings each).'%(g['steals'],G['3p']['steals'],G['4p']['steals'],G['3p']['med']),
 'In same-room turns the player who swings first wins %s to %s.'%(pc(g['wins'][1]),pc(g['wins'][2]))],8.8,474)
text(36,yy+8,'Is it fair between levels?',11,True)
bullets(36,yy+26,['Own spot sizes: a Beginner beats a Tour player %s of the time; an Amateur beats a Pro %s.'%(pc(G['beginner v tour']['a']),pc(G['amateur v pro']['a'])),
 'Everyone on the Amateur 14 yd spot: the Beginner wins %s. So the per-player sizes do the job.'%pc(G['same']['a'])],8.8,474)
text(540,y+8,'What I found',11,True)
bullets(540,y+26,['A single board is a quick game, about 2 minutes. That may be right for a pace game, or it may want to be a match (first to two boards).',
 'The far row is the hard one (about 1 in 4 at Amateur). Only two of the eight lines avoid it (the near row and the middle row), so those will be fought over.',
 'With spots 30 yd apart a miss rarely lands in a neighbour (38% aimed, 39% any). Steals are mostly deliberate.',
 'Not flown yet: the 16 m drop and the 20% tip of the board. A ball landing on an upslope lands a little short of its flat carry, so the game would show what each spot plays.',
 'The computer players here are simple. A person who steals more will make games longer.'],8.6,216)
c.show_page()
# ---- 6: questions
y=header('Questions for you','The things I would like your call on before a build brief. Mark the page up or answer in the chat.')
qs=['Game length: one board is about 2 minutes. Keep it to one board, or make a game a match (first to win two boards)?',
 'The clock backup: 6 minutes in real time, 12 swings each in turns?',
 'Spot size by player on a shared board: each device draws its own size, and in turns the spots resize for whoever is up. Happy with that?',
 'The tipped board and the high tee (16 m up, 20% tip), the same in all three scenes: keep, or flatter?',
 'A hit on a spot\'s centre no longer locks. Should it do anything (bonus points only), or nothing?',
 'Game Table: any games to add, cut or move? Is the board the right size among them?',
 'Tournament Grounds: forecourt as the spot with the pavilion beside it, or the pavilion in the middle of its spot?',
 'Lost chessboard: jade and red granite for a third and fourth player? Should the pieces be bigger, closer, or more of them broken?',
 'Which scene needs another grey-box pass before a build, and which is good to brief?']
yy=y+10
for i,q in enumerate(qs):
    text(36,yy,'%d.'%(i+1),9.2,True); yy=para(52,yy,q,9.2,W-90)+3; line(52,yy+6,W-36,yy+6); yy+=24
c.show_page(); surf.finish(); print('wrote',OUT)
