import subprocess, os, html
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../../assets'))
G=[
("zombies","Golf Zombies","One map today (the old fairground); more maps may come.",
 ["The horde up close with the fairground behind: Ferris wheel, a midway tent, the moon.","Your ball arriving as the blast. That is the game in one look."],
 "If more maps arrive, the zombies and the blast stay and only the backdrop would need to change, or it becomes a split like Cannon Duel."),
("shape-it","Shape It","One scene (the hangar and the ringed planet).",
 ["Three flight gates getting smaller with distance, the ball's dotted flight curving through them.","The curved arrow on the left says 'shape the shot'. Planet kept as the scene's landmark."],
 "The hangar itself is left out so the gates read at a glance."),
("zombie-siege","Zombie Siege","One scene (the farm at night).",
 ["Your fence across the front with zombies reaching it, the horde in the field, the barn and windmill.","The blast tossing one into the air, as you asked for on the current tile."],
 "Coloured teal and green so it doesn't look like Golf Zombies' purple fairground beside it on the menu."),
("island-hopper","Island Hopper","One scene (the Aerie's sky).",
 ["Three floating islands, far ones smaller, with the dotted hops between them.","A gold landing pad on each, a splash on the middle one, clouds below (the fall)."],
 "The closest of the twelve to its current tile, just cleaner."),
("horse","Golf HORSE","One scene (the cul-de-sac).",
 ["The giant hoop with the ball dropping through, the three LED rings on the street.","The letter board with H and O already earned says what the game is."],
 "The board has the game's name on it, so the tile's own title repeats it. Easy to swap for a call ('150 · DRAW')."),
("shooting-gallery","Shooting Gallery","Three scenes: Backwoods camp, Old West town, Mechanical carnival (to come).",
 ["One big target hit dead centre is the game.","Pines and a cabin on the left (Backwoods), mesa, cactus and water tower on the right (Old West), the duck rail and bulbs along the edges (the carnival scene)."],
 "All three scenes in one frame without splitting it. Small targets scattered about say 'lots of targets'."),
("trouble-shooters","Trouble Shooters","Three scenes: Greenkeeper's Nightmare, Wildfire, The Dam.",
 ["Three slanted panels, one per kind of trouble: a gopher on a green, a fire over the town, a leak in the dam.","The ball in a hard hat flying in to fix it ties the three together."],
 "A fourth scene later means a fourth panel, or the panels become a rotating set."),
("cannon-duel","Cannon Duel","Three scenes: Hill forts, Pirate bay, Space battleships.",
 ["Two cannons facing each other across the frame, the shot in the air between them.","Behind them the three places you can duel: a castle, a galleon, a capital ship."],
 "The duel is the same in every scene, so the cannons stay in front and the scenes share the back."),
("carnival-derby","Carnival Derby","Three scenes: The Derby, Clown Splash, Lift-off.",
 ["Three race lanes under a chequered finish line.","A racer from each scene, one per lane: the tin horse, the clown taking water, the rocket."],
 "Reads as 'a race', which the current tile (one scene's board) doesn't."),
("carnival-booth","Carnival Booth","One scene (the Tin Gallery). Due to be replaced by the Shooting Gallery's carnival scene.",
 ["Striped canopy, the can shelf with two cans knocked flying, the duck rail, the bell."],
 "Drawn anyway so the menu is one style until the game is retired."),
("wedge-ladder","Wedge Ladder","One scene (the airfield).",
 ["The runway as a ladder: coloured rungs numbered 40 to 70, the ball dropping on one.","Control tower, a balloon, the sunrise and an 'up' arrow for the climb."],
 "The rung numbers are real text in the art; they stay readable at phone size (see page 2)."),
("golf-bowling","Golf Bowling","One scene (the Toy Room).",
 ["The ball crashing down the rug into the pins, pins flying.","A window and a letter block for the toy room."],
 "The current tile already reads well; this is the same moment in the new style."),
]
def page(body): return f'<section>{body}</section>'
lines=''.join('<div class="rule"></div>' for _ in range(5))
p=[]
# cover
grid=''.join(f'<figure><img src="out/{k}.svg"><figcaption>{html.escape(n)}</figcaption></figure>' for k,n,*_ in G)
p.append(page(f'''<h1>Mini game thumbnails: cartoon concepts</h1>
<p class="sub">VibeGolf · review paper, round 1 · 15 December 2026 · nothing in the game has changed</p>
<div class="grid4">{grid}</div>
<div class="cols"><div><h3>The idea</h3><p>Each tile becomes a drawing of <b>what you do in the game</b>, not a screenshot of one scene. Where a game has several scenes, the drawing shows all of them and keeps the shared action in front.</p></div>
<div><h3>The style</h3><p>Flat colour, one bold navy outline, big simple shapes. The <b>golf ball and its dotted flight are in every picture</b>, so the set reads as one family and as golf.</p></div>
<div><h3>How to mark it up</h3><p>One page a game from page 3: today's tile beside the drawing, what's in it, and lines for notes. Page 15 has the questions I'd like answered.</p></div></div>'''))
# menu size
now=''.join(f'<img src="{R}/thumb-{k}.jpg">' for k,*_ in G)
new=''.join(f'<img src="out/{k}.svg">' for k,*_ in G)
p.append(page(f'''<h2>At menu size</h2><p class="sub">About the size a tile's picture is on a phone held sideways. The test: can you tell the game without reading its name?</p>
<div class="two"><div><h3>Now (renders from the game)</h3><div class="mini">{now}</div></div><div><h3>Proposed (cartoon)</h3><div class="mini">{new}</div></div></div>
<p class="note">Order as on the Mini games menu, left to right: Golf Zombies, Shape It, Zombie Siege, Island Hopper · Golf HORSE, Shooting Gallery, Trouble Shooters, Cannon Duel · Carnival Derby, Carnival Booth, Wedge Ladder, Golf Bowling.</p>
<h3>Notes</h3>{lines}{lines}'''))
for i,(k,n,sc,see,why) in enumerate(G):
    p.append(page(f'''<h2><span class="num">{i+1}</span> {html.escape(n)}</h2><p class="sub">{html.escape(sc)}</p>
<div class="pair"><div class="nowc"><h3>Now</h3><img src="{R}/thumb-{k}.jpg"></div><div class="newc"><h3>Proposed</h3><img src="out/{k}.svg"></div></div>
<div class="cols2"><div><h3>What you're seeing</h3><ul>{''.join(f'<li>{html.escape(s)}</li>' for s in see)}</ul><p class="why">{html.escape(why)}</p></div>
<div><h3>Notes</h3>{lines}{lines[:len(lines)*3//5]}</div></div>'''))
p.append(page(f'''<h2>Questions for you</h2><p class="sub">Circle one on each, or write over them.</p>
<div class="q"><h3>1. The style</h3><p>A. As drawn (flat, bold outline, bright) &nbsp;·&nbsp; B. Same drawings, softer: shading and gradients, thinner outline &nbsp;·&nbsp; C. Same drawings, moodier: darker palettes closer to each game's light &nbsp;·&nbsp; D. Something else (a game or app whose art you'd like it to resemble)</p></div>
<div class="q"><h3>2. Games with several scenes</h3><p>A. As drawn: one picture holding every scene (slanted panels or scene props round one hero) &nbsp;·&nbsp; B. One drawing per scene, the tile fading between them &nbsp;·&nbsp; C. One generic drawing of the action, no scenes shown</p></div>
<div class="q"><h3>3. Where the drawings go</h3><p>A. Mini game tiles only &nbsp;·&nbsp; B. Tiles and the home screen's Mini games card &nbsp;·&nbsp; C. Those plus each game's start screen &nbsp;&nbsp; (The fading menu backgrounds stay as renders from the game either way.)</p></div>
<div class="q"><h3>4. Carnival Booth and Glass Tower</h3><p>Carnival Booth is due to be replaced: keep its drawing until then (as here), or drop the tile now? Glass Tower ("coming soon") has no picture today: draw one for it too?</p></div>
<div class="q"><h3>5. Words in the art</h3><p>Golf HORSE's letter board and Wedge Ladder's rung numbers are text inside the picture. Keep, or no lettering at all?</p></div>
<h3>Anything else</h3>{lines}'''))
css='''@page{size:11in 8.5in;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Inter,Arial,sans-serif;color:#1a1c3a;background:#fff}
section{width:11in;height:8.5in;padding:.5in .6in;page-break-after:always;position:relative;overflow:hidden}
h1{font-family:Poppins;font-size:27pt;margin:0}h2{font-family:Poppins;font-size:21pt;margin:0}h3{font-family:Poppins;font-size:12.5pt;margin:10pt 0 4pt}
.sub{color:#555b78;font-size:12pt;margin:3pt 0 10pt}p,li{font-size:12pt;line-height:1.4;margin:0 0 4pt}ul{margin:0;padding-left:15pt}
.num{display:inline-block;background:#1a1c3a;color:#fff;border-radius:50%;width:30pt;height:30pt;line-height:30pt;text-align:center;font-size:14pt;vertical-align:3pt}
img{display:block;width:100%;border:1.5pt solid #1a1c3a;border-radius:6pt}
.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:8pt 10pt}.grid4 figure{margin:0}.grid4 img{aspect-ratio:16/9}figcaption{font-family:Poppins;font-weight:600;font-size:9.5pt;margin-top:2pt}
.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:18pt;margin-top:4pt}
.two{display:grid;grid-template-columns:1fr 1fr;gap:26pt}.mini{display:grid;grid-template-columns:repeat(4,1fr);gap:6pt}.mini img{aspect-ratio:16/9;object-fit:cover;border-width:1pt;border-radius:4pt}
.note{font-size:9pt;color:#555b78;margin-top:8pt}
.pair{display:grid;grid-template-columns:3.3in 1fr;gap:20pt;align-items:end}.pair img{aspect-ratio:16/9;object-fit:cover}.pair h3{margin-top:0}
.cols2{display:grid;grid-template-columns:1fr 1fr;gap:26pt;margin-top:6pt}.why{color:#555b78;margin-top:6pt}
.rule{border-bottom:1pt solid #b9bdd0;height:23pt}.q{border:1pt solid #b9bdd0;border-radius:6pt;padding:5pt 10pt;margin-bottom:6pt}.q h3{margin:0 0 2pt}'''
open('book.html','w').write(f'<!doctype html><meta charset="utf-8"><style>{css}</style>'+''.join(p))
subprocess.run(['google-chrome','--headless=new','--no-sandbox','--disable-gpu','--no-pdf-header-footer','--allow-file-access-from-files','--print-to-pdf=out/minigame-thumbnails-cartoon-r1.pdf','book.html'],check=True,capture_output=True)
