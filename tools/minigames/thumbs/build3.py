"""Round 3 paper: the ten toy-3D thumbnails. python3 build3.py -> toy/out/minigame-thumbnails-toy-r3.pdf"""
import subprocess, os, html
D=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(D,'../../../assets'); T=os.path.join(D,'toy/out')
G=[("zombies","zombies","Golf Zombies","A ball blowing up zombies."),("shape","shape-it","Shape It","A ball curving through hoops."),
("island","island-hopper","Island Hopper","A ball hopping from island to island."),("horse","horse","Golf HORSE","The shot dropping through the hoop, and the copy coming behind it."),
("gallery","shooting-gallery","Shooting Gallery","A bullseye struck dead centre through an aiming reticle, more targets behind."),("trouble","trouble-shooters","Trouble Shooters","The ball in a hard hat, heading for a fire, a leak and a gopher."),
("cannon","cannon-duel","Cannon Duel","Two cannons firing at each other."),("derby","carnival-derby","Photo Finish","Three balls neck and neck at the chequered line, and the target that moves you up."),
("ladder","wedge-ladder","Wedge Ladder","A wedge shot landing on a rung of the ladder."),("bowling","golf-bowling","Golf Bowling","The ball scattering the pins.")]
OLD=["zombies","shape-it","zombie-siege","island-hopper","horse","shooting-gallery","trouble-shooters","cannon-duel","carnival-derby","carnival-booth","wedge-ladder","golf-bowling"]
lines=lambda n:''.join('<div class="rule"></div>' for _ in range(n))
P=[]
P.append(f'''<h1>Mini game thumbnails: the set of ten</h1><p class="sub">VibeGolf · review paper, round 3 · 15 December 2026 · nothing in the game has changed</p>
<div class="g5">{''.join(f'<img src="{T}/{k}-final.jpg">' for k,*_ in G)}</div>
<div class="cols"><div><h3>The style you picked</h3><p>Toy-like 3D, bright, one simple action a game, framed close with a soft background, the name as a chunky logo in the picture.</p></div>
<div><h3>Not drawn</h3><p>Zombie Siege and Carnival Booth, since both are being retired. Glass Tower ("coming soon") has no picture yet.</p></div>
<div><h3>How to mark it up</h3><p>Two games a page from page 3 with lines for notes. The last page lists what changes on the menu when these go in.</p></div></div>''')
P.append(f'''<h2>On the menu, at phone size</h2><p class="sub">The names under the tiles go; the picture carries the name. Can you read every one?</p>
<div class="two"><div><h3>Now (12 tiles, name under each)</h3><div class="mini">{''.join(f'<img src="{R}/thumb-{k}.jpg">' for k in OLD)}</div></div>
<div><h3>Proposed (10 tiles, no names under them)</h3><div class="mini">{''.join(f'<img src="{T}/{k}-final.jpg">' for k,*_ in G)}</div></div></div><h3>Notes</h3>{lines(9)}''')
for i in range(0,10,2):
    P.append('<div class="two top">'+''.join(f'<div><h2><span class="num">{i+j+1}</span> {html.escape(G[i+j][2])}</h2><p class="sub">{html.escape(G[i+j][3])}</p><img src="{T}/{G[i+j][0]}-final.jpg"><h3>Notes</h3>{lines(9)}</div>' for j in (0,1))+'</div>')
P.append(f'''<h2>When these go in</h2><p class="sub">What I'd change on the Mini games menu once you approve the set. Cross out anything you don't want.</p>
<div class="q"><h3>1. The ten pictures replace today's tiles</h3><p>Same order as now. The home screen's Mini games card is rebuilt from four of them.</p></div>
<div class="q"><h3>2. The names under the tiles come off</h3><p>The one-line description and your best score stay under each picture, unless you'd rather the tile be the picture alone.</p></div>
<div class="q"><h3>3. Zombie Siege and Carnival Booth</h3><p>Take both tiles off the menu in the same change (their pages and code stay in the repo until you say to delete them), or leave them on with their old pictures for now?</p></div>
<div class="q"><h3>4. Glass Tower</h3><p>Keep its plain "coming soon" tile, or draw it a picture in this style too?</p></div>
<div class="q"><h3>5. The ones I'd still push</h3><p>Island Hopper (the near island is pale and cropped), Wedge Ladder (the wedge is small), Golf HORSE (the hoop sits far right). Tick any you agree with, add your own.</p></div>
<h3>Anything else</h3>{lines(6)}''')
css='''@page{size:11in 8.5in;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Inter,Arial,sans-serif;color:#1a1c3a;background:#fff}
section{width:11in;height:8.5in;padding:.5in .6in;page-break-after:always;overflow:hidden}
h1{font-family:Poppins;font-size:27pt;margin:0}h2{font-family:Poppins;font-size:20pt;margin:0}h3{font-family:Poppins;font-size:12.5pt;margin:10pt 0 4pt}
.sub{color:#555b78;font-size:12pt;margin:3pt 0 10pt}p{font-size:12pt;line-height:1.4;margin:0 0 4pt}
.num{display:inline-block;background:#1a1c3a;color:#fff;border-radius:50%;width:28pt;height:28pt;line-height:28pt;text-align:center;font-size:13pt;vertical-align:2pt}
img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border:1.5pt solid #1a1c3a;border-radius:6pt}
.g5{display:grid;grid-template-columns:repeat(4,1fr);gap:8pt}.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:18pt;margin-top:10pt}
.two{display:grid;grid-template-columns:1fr 1fr;gap:26pt}.mini{display:grid;grid-template-columns:repeat(4,1fr);gap:6pt}.mini img{border-width:1pt;border-radius:4pt}
.rule{border-bottom:1pt solid #b9bdd0;height:23pt}.q{border:1pt solid #b9bdd0;border-radius:6pt;padding:5pt 10pt;margin-bottom:6pt}.q h3{margin:0 0 2pt}'''
open(f'{D}/book.html','w').write(f'<!doctype html><meta charset="utf-8"><style>{css}</style>'+''.join(f'<section>{p}</section>' for p in P))
subprocess.run(['google-chrome','--headless=new','--no-sandbox','--disable-gpu','--no-pdf-header-footer','--allow-file-access-from-files',f'--print-to-pdf={T}/minigame-thumbnails-toy-r3.pdf',f'{D}/book.html'],check=True,capture_output=True)
os.remove(f'{D}/book.html')
