import subprocess, os, html
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../../assets'))
G=[
("zombies","Golf Zombies","Star: the zombie, face to face.",["A zombie lunging at you, hand reaching into the frame.","Behind it your ball lands as a blast in the horde, bodies thrown against the moon."],"Night purple with a sick green rim light."),
("shape-it","Shape It","Star: the gates.",["Four glowing gates shrinking into the distance.","The ball has curved through every one and is flying out at you."],"No hangar, no planet: just the shape of the shot."),
("zombie-siege","Zombie Siege","Star: the hands coming over your fence.",["Your fence across the front, broken in the middle, hands clawing over it.","The bomb going off in the field behind, bodies in the air, the sky on fire."],"Orange and black, so it never reads as Golf Zombies beside it."),
("island-hopper","Island Hopper","Star: the islands.",["A big island under you, the ball bouncing off its pad.","Two more islands climbing away into the sun, a hop to each."],""),
("horse","Golf HORSE","Star: the hoop.",["The hoop from underneath, the ball dropping through it on a gold trail.","A second ball on the same arc behind it: the copy."],"The only place the 'copy my shot' idea shows. Too subtle?"),
("shooting-gallery","Shooting Gallery","Star: the bullseye.",["One huge target struck dead centre, cracking and throwing pieces.","Rows of smaller targets behind in a dark gallery with soft bulbs."],"No camp, town or carnival props."),
("trouble-shooters","Trouble Shooters","Star: the ball in its hard hat.",["The ball in a hard hat racing in from the left.","Trouble flaring up at three distances, each under a warning sign, a siren sweeping the sky."],"Fire stands for 'trouble' in general here. Say if it reads as the Wildfire scene only."),
("cannon-duel","Cannon Duel","Star: your cannon.",["Your gun up close, firing.","Their gun far off firing back, the two shots crossing in the air."],"No fort, ship or space: just the duel."),
("carnival-derby","Carnival Derby","Star: the derby horses.",["Three tin horses neck and neck at the finish post, speed lines behind.","The ball arriving under the leader."],"The weakest of the twelve in my view: the horses overlap and the ball is small. First in line for a redraw."),
("carnival-booth","Carnival Booth","Star: the cans.",["The stack blown apart, one dented can tumbling at you.","Awning and bulbs hinted at the edges."],""),
("wedge-ladder","Wedge Ladder","Star: the wedge and the ladder.",["The wedge through the turf in the corner.","The ball climbing to a rung of a ladder made of light."],"No airfield."),
("golf-bowling","Golf Bowling","Star: the pins.",["The ball smashing into the rack, pins flying, one huge pin toppling past you.","The lane running away under a spotlight."],"No toy room."),
]
def page(body): return f'<section>{body}</section>'
lines=''.join('<div class="rule"></div>' for _ in range(5))
p=[]
# cover
grid=''.join(f'<figure><img src="out2/{k}.svg"><figcaption>{html.escape(n)}</figcaption></figure>' for k,n,*_ in G)
p.append(page(f'''<h1>Mini game thumbnails: key art, round 2</h1>
<p class="sub">VibeGolf · review paper, round 2 · 15 December 2026 · nothing in the game has changed</p>
<div class="grid4">{grid}</div>
<div class="cols"><div><h3>What changed</h3><p>Your reference: dramatic thumbnails that <b>capture the game, not a scene</b>. Each picture now has the game's own star big in the foreground and the action behind it. No scene props, no lettering.</p></div>
<div><h3>The style</h3><p>Still drawn in code (your pick), pushed toward key art: tilted frames, shading and rim light, glows, comet trails, sparks, dark edges. It will read as a <b>bold comic panel</b>, not a painting.</p></div>
<div><h3>How to mark it up</h3><p>One page a game from page 3, with today's tile beside it and lines for notes. Page 15 has three questions.</p></div></div>'''))
# menu size
now=''.join(f'<img src="{R}/thumb-{k}.jpg">' for k,*_ in G)
new=''.join(f'<img src="out2/{k}.svg">' for k,*_ in G)
p.append(page(f'''<h2>At menu size</h2><p class="sub">About the size a tile's picture is on a phone held sideways. The test: can you tell the game without reading its name?</p>
<div class="two"><div><h3>Now (renders from the game)</h3><div class="mini">{now}</div></div><div><h3>Proposed (round 2)</h3><div class="mini">{new}</div></div></div>
<p class="note">Order as on the Mini games menu, left to right: Golf Zombies, Shape It, Zombie Siege, Island Hopper · Golf HORSE, Shooting Gallery, Trouble Shooters, Cannon Duel · Carnival Derby, Carnival Booth, Wedge Ladder, Golf Bowling.</p>
<h3>Notes</h3>{lines}{lines}'''))
for i,(k,n,sc,see,why) in enumerate(G):
    p.append(page(f'''<h2><span class="num">{i+1}</span> {html.escape(n)}</h2><p class="sub">{html.escape(sc)}</p>
<div class="pair"><div class="nowc"><h3>Now</h3><img src="{R}/thumb-{k}.jpg"></div><div class="newc"><h3>Proposed</h3><img src="out2/{k}.svg"></div></div>
<div class="cols2"><div><h3>What you're seeing</h3><ul>{''.join(f'<li>{html.escape(s)}</li>' for s in see)}</ul><p class="why">{html.escape(why)}</p></div>
<div><h3>Notes</h3>{lines}{lines[:len(lines)*3//5]}</div></div>'''))
p.append(page(f'''<h2>Questions for you</h2><p class="sub">Circle one on each, or write over them.</p>
<div class="q"><h3>1. Is this close enough to your reference?</h3><p>A. Yes, refine these &nbsp;·&nbsp; B. Right idea, push it further (say where: more depth, more detail on the stars, darker, more action) &nbsp;·&nbsp; C. Not close enough: go to painted art from an image generator, with me writing the brief for each game</p></div>
<div class="q"><h3>2. Which read best, and which miss?</h3><p>Tick the ones that work as they are and cross the ones to redraw. My own order of weakest first: Carnival Derby, Golf HORSE, Wedge Ladder.</p></div>
<div class="q"><h3>3. Where they go</h3><p>A. Mini game tiles only &nbsp;·&nbsp; B. Tiles and the home screen's Mini games card &nbsp;·&nbsp; C. Those plus each game's start screen</p></div>
<h3>Anything else</h3>{lines}{lines}'''))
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
subprocess.run(['google-chrome','--headless=new','--no-sandbox','--disable-gpu','--no-pdf-header-footer','--allow-file-access-from-files','--print-to-pdf=out2/minigame-thumbnails-keyart-r2.pdf','book.html'],check=True,capture_output=True)
