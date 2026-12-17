# Spot Claim grey-box book 1 (white landscape pages). Run after shoot.mjs and odds.mjs.
import json, cairocffi as cairo
W,H=792,612; OUT='out/Spot-Claim-grey-box-book-2.pdf'; O=json.load(open('odds-25.json'))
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
    text(36,H-22,'VibeGolf · Spot Claim · grey-box book 2 · 16 December 2026',7,color=GREY); text(W-36,H-22,'page %d'%PAGE[0],7,color=GREY,align='r')
    return y+8
def notes(y0,x0=36,x1=W-36):
    text(x0,y0,'Notes',8,True,GREY); y=y0+18
    while y<H-36: line(x0,y,x1,y,LIGHT,0.5); y+=18

pc=lambda v:'%d%%'%round(v*100)
LV=O['levels']; G=O['games']
# ---- 1
y=header('Spot Claim, book 2: a level board with a tee on each side','Your note on book 1: for up to four players in real time, everyone should get the same look. So the board lies level, and four raised hitting areas stand evenly round it. Nothing in the game has changed.')
h=image('out/2aerial.png',36,y,300)
para(36,y+h+12,'From straight above (the Tournament Grounds). Tees at the four sides; stands in the four corners.',7.5,300,GREY)
x=356; text(x,y+8,'What changed from book 1',11,True)
yy=bullets(x,y+26,['The board is level. The 20% tip is gone.','Four tees, one in the middle of each side, each 145 yd from the board\'s centre and 25 m above it. Two players take opposite sides; a third and fourth take the other two.',
 'Every player sees the same thing from their own tee: rows at 115, 145 and 175 yd, columns 30 yd left, centre and 30 yd right.',
 'The mat sits at the very lip of each tee. With a level board, any deck in front of the ball hides the near row.',
 'The scenery now has to work from four directions, so the tall pieces stand in the four corners between the tees.'],8.8,390)
text(x,yy+8,'What it does to the game',11,True)
yy=bullets(x,yy+26,['Your far row is the opposite player\'s near row, and your rows are the side players\' columns. So no line is the easy one for everybody: the row that is easy for you is the hard one for the player facing you.',
 'You see your rivals\' tees and their balls coming in from the other sides, which suits a real-time game.',
 'The drop makes each spot play a little shorter than its flat yardage; the game would show what each plays.',
 'In same-room turns everybody hits from the one tee, as before.'],8.8,390)
text(x,yy+8,'Kept from book 1',11,True)
bullets(x,yy+26,['3x3 board, spots 30 yd apart; any hit claims or steals; nothing locks; three in a row wins, the clock is the backup.','Spot size by player on the same centres: Beginner 20 yd across, Amateur 14, Pro 10, Tour 7.'],8.8,390)
c.show_page()
def scene(key,title,sub,cols):
    y=header(title,sub); h=image('out/2%s-tee.png'%key,36,y,452); image('out/2%s-over.png'%key,500,y,256)
    text(36,y+h+12,'From your tee (phone landscape shape)',7.5,color=GREY); text(500,y+256*800/1400+12,'From above and behind your tee',7.5,color=GREY)
    yy=y+256*800/1400+30
    for t,b in cols[:1]: text(500,yy,t,10,True); para(500,yy+13,b,8.4,256)
    yy=y+h+34
    for i,(t,b) in enumerate(cols[1:]):
        xx=36+i*232; text(xx,yy,t,10,True); para(xx,yy+13,b,8.4,214)
    notes(yy+120)
    c.show_page()
scene('table','Scene 1: the Game Table','The board lies flat on the table. Each player hits from the top of a stack of three game boxes, the lid in their colour.',
 [('The tees','Four stacks of game boxes, one on each side of the board, about 25 m tall (10 cm on a real table). The stack facing you is your opposite number\'s; the two side stacks show at the edges of your view.'),
  ('In the four corners','A four-in-a-row rack mid-game, a block tower with pulled blocks, a house of cards and a mug. Each player sees two of them beyond the board and has the other two behind.'),
  ('Lower and further out','A property-trading board with houses, hotels and money, dominoes mid-topple, a chess board with pieces down, a score pad and pencil, the peg tray, marbles.'),
  ('To check','From your tee the far corners carry the layering (rack left, tower right). Is that enough, or do you want more tall pieces beyond the opposite stack?')])
scene('tourney','Scene 2: the Tournament Grounds','A level field in a shallow bowl of meadow. Each player hits from a timber tower dressed in their colour.',
 [('The tees','Four braced timber towers at the four sides of the rail, 25 m tall, with bunting and flags in the player\'s colour.'),
  ('The spots','Each sawdust forecourt now has its pavilion in the middle, so it reads the same from all four sides. Claimed: the forecourt and stripes turn your colour and your banner runs up. A ball that hits the tent counts.'),
  ('Round it','A covered stand full of crowd in each corner, facing the field. Banner poles along the rail, camp tents in a ring outside, the tilt with two riders beyond the left tee.'),
  ('To check','The castle stands behind one tee only, so one player looks at it and the others at woods. I can put a landmark behind each side (castle, abbey, windmill, a second camp) so every view has one.')])
scene('chess','Scene 3: the lost chessboard','The board is one level slab of nine plain tiles in the ruined court. Each player hits from the top of a ruined rook in their own stone.',
 [('The tees','Four colossal rooks, 25 m tall: white, black, and jade and red granite for a third and fourth player (proposal). Tiles turn the colour of the rook that claimed them.'),
  ('In the four corners','The leaning white king, the black queen, the headless knight with its head on the ground beside it, a black bishop. Each player sees two of them standing beyond the board.'),
  ('Fallen, and further out','A queen on her side, a rook broken into drums, pawns half buried or toppled, broken columns; more standing pieces further out; the wall with arches behind one side; jungle and the cliff walls all round.'),
  ('To check','The flagstone court runs right round, so every side looks across the same ruin. The wall with arches is behind one tee only, as the castle is.')])
# ---- 5
y=header('Four views, tee height, and the numbers','The same field from each of the four tees, then how high the tees should be, then the odds flown again with the drop.')
for k in range(4):
    image('out/2seat%d.png'%k,36+k*182,y,174); text(36+k*182,y+174*390/844+10,['Your tee (blue)','Right-hand tee (red)','Opposite tee (yellow)','Left-hand tee (green)'][k],7.5,True)
y2=y+174*390/844+30
text(36,y2,'Tee height (the chessboard from your tee)',11,True)
for i,hh in enumerate([15,25,35]):
    image('out/2h%d.png'%hh,36+i*182,y2+10,174); text(36+i*182,y2+10+174*390/844+10,'%d m%s'%(hh,' (as drawn)' if hh==25 else ''),7.5,True)
para(36+3*182,y2+20,'Higher shows the rows better, but past about 30 m the near row slides under the lip of your own tee. 25 m is the best I found; 15 m is closer to book 1\'s flat look.',8.2,174)
y3=y2+10+174*390/844+30
text(36,y3,'Chance of landing in the spot you aim at (25 m drop)',11,True)
hx=[36,150,222,294,366,438]; yy=y3+18
for xx,t in zip(hx,['Player (spot across)','115 yd row','145 yd row','175 yd row','All nine','Any spot']): text(xx,yy,t,8.2,True,GREY)
line(36,yy+5,510,yy+5); yy+=16
for k in ['beginner','amateur','pro','tour']:
    L=LV[k]; vals=['%s (%d yd)'%(L['label'],L['S'])]+[pc(v) for v in L['rows']]+[pc(L['aimed']),pc(L['any'])]
    for xx,t in zip(hx,vals): text(xx,yy,t,9,k=='amateur')
    yy+=14
g=G['2x18']
bullets(36,yy+6,['Slightly easier than book 1\'s flat figures (Amateur 38%% then, %s now): the ball comes down steeper onto a board below you.'%pc(LV['amateur']['aimed']),
 'Two Amateurs make a line in about %d swings each (%d to %d in most games): under 2 minutes. Four players: about %d swings each, %.1f steals a game.'%(g['med'],g['p10'],g['p90'],G['4p']['med'],G['4p']['steals']),
 'Own spot sizes: a Beginner beats a Tour player %s of the time.'%pc(G['beginner v tour']['a'])],8.4,474,3)
text(540,y3,'Still assumptions',11,True)
bullets(540,y3+18,['The scatter by level (Beginner 1.5x the game\'s amateur, Pro 0.65x, Tour 0.42x).','The computer players are simple and take turns; real players steal more and swing at their own pace.'],8.4,216,3)
c.show_page()
# ---- 6
y=header('Questions for you','Mark the page up or answer in the chat.')
qs=['Is this the layout you meant: four raised tees at the middle of each side, a level board, the same view for everyone?',
 'With two players: opposite sides (your easy row is their hard row), or side by side on adjacent tees?',
 'Tee height: 25 m as drawn, or lower?',
 'A landmark behind every side (so each view has its own castle, wall with arches or tall game), or is one grand backdrop enough?',
 'Tournament Grounds: pavilion in the middle of each forecourt, as now drawn?',
 'Game length: a board takes about 5 swings each, under 2 minutes. One board, or a match (first to win two boards)?',
 'Spot size by player on the shared board (each device draws its own size): happy with that?',
 'Jade and red granite for players three and four on the chessboard?',
 'Which scene is good to brief, and which needs another pass?']
yy=y+10
for i,q in enumerate(qs):
    text(36,yy,'%d.'%(i+1),9.2,True); yy=para(52,yy,q,9.2,W-90)+3; line(52,yy+6,W-36,yy+6); yy+=24
c.show_page(); surf.finish(); print('wrote',OUT)
