# the pinball table's printed art, drawn new: the playfield (5 px a metre, x -270..270, d -170..750) and the back glass
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,math,random,glob
random.seed(3);Y=.9144;MID=140*Y;FAR=2*MID;K=5;W,H=540*K,920*K
RINGS=[(0,MID),(-46,100),(44,96),(-44,FAR-96),(46,FAR-100),(-2,FAR-90),(2,90)]
NAVY,ROY,IND,CREAM,GOLD,RED,TEAL,ORG=(14,18,52),(18,52,150),(58,24,120),(246,232,190),(248,190,60),(206,30,44),(16,120,140),(240,110,30)
X=lambda x,d:((x+270)*K,(750-d)*K)
im=Image.new('RGB',(W,H),NAVY);g=ImageDraw.Draw(im)
def ray(cx,cd,a0,a1,r0,r1,c):
    p=[X(cx+r0*math.cos(a0),cd+r0*math.sin(a0)),X(cx+r1*math.cos(a0),cd+r1*math.sin(a0)),X(cx+r1*math.cos(a1),cd+r1*math.sin(a1)),X(cx+r0*math.cos(a1),cd+r0*math.sin(a1))];g.polygon(p,fill=c)
n=36
for i in range(n):
    a=i*2*math.pi/n;b=(i+1)*2*math.pi/n;ray(0,MID,a,b,0,900,[ROY,IND][i%2]);ray(0,MID,a-.006,a+.006,9,900,CREAM)
def circ(x,d,r,c=None,w=0,o=None):p=X(x-r,d+r)+X(x+r,d-r);g.ellipse(p,fill=c,outline=o,width=int(w*K))
for r in(38,66):circ(0,MID,r,None,.8,GOLD)
circ(0,MID,40,None,.35,CREAM)
def star(x,d,r,c,m=5,k=.42,t=0):g.polygon([X(x+(r if i%2==0 else r*k)*math.sin(t+i*math.pi/m),d+(r if i%2==0 else r*k)*math.cos(t+i*math.pi/m)) for i in range(2*m)],fill=c)
for _ in range(900):
    x,d=random.uniform(-268,268),random.uniform(-168,748);star(x,d,random.choice((.5,.7,.9,1.6)),random.choice((CREAM,CREAM,GOLD,(150,200,255))),4,.3)
# the way from ring to ring, as a ribbon
O=[0,2,4,5,3,1,6,0]
for a,b in zip(O,O[1:]):
    (x0,d0),(x1,d1)=RINGS[a],RINGS[b];l=math.hypot(x1-x0,d1-d0);ux,ud=(x1-x0)/l,(d1-d0)/l
    if l<34:continue
    for w,c in((3.4,CREAM),(2.7,RED)):g.line([X(x0+ux*17,d0+ud*17),X(x1-ux*17,d1-ud*17)],fill=c,width=int(w*K))
for x,d in RINGS: # printed collars round each lamp
    circ(x,d,19.6,NAVY);circ(x,d,19.6,None,.7,CREAM)
    for i in range(24):a=i*math.pi/12;ray(x,d,a,a+math.pi/24,16.2,18.6,GOLD if i%2 else RED)
    circ(x,d,15.8,(10,10,16))
# beyond the well: hills, comets, a gold band round the well's mouth
for k,(c,am,ph,dd) in enumerate(((TEAL,26,0.,350),((12,84,110),20,1.7,328),((10,54,86),15,3.,306))):
    g.polygon([X(-270,dd+(-1)**0*0-60)]+[X(x,dd+am*math.sin(x*.021+ph)+.5*am*math.sin(x*.047+ph*2)) for x in range(-270,271,3)]+[X(270,dd-60)],fill=c)
for cx,cd,r,a in((-170,300,17,.5),(150,330,14,2.4),(190,120,18,1.2),(-200,120,16,2.0),(-190,-20,20,.8),(205,0,18,2.2)):
    for i in range(26):
        t=i/26;rr=r*(1-t)*.95;circ(cx-math.cos(a)*t*85,cd-math.sin(a)*t*85+14*t*t,rr,tuple(int(ORG[q]*(1-t)+RED[q]*t) for q in range(3)))
    circ(cx,cd,r,GOLD);circ(cx,cd,r*.8,CREAM);circ(cx+r*.2,cd+r*.2,r*.45,(255,250,235))
im=im.filter(ImageFilter.GaussianBlur(.8));im.save('tex/pin_play.png')
# ---- back glass: 1680 x 760 px for 420 x 190 m
FT=['/mnt/skills/examples/canvas-design/canvas-fonts/EricaOne-Regular.ttf']
W,H=1680,760;s=2;im=Image.new('RGB',(W*s,H*s),(20,8,50));g=ImageDraw.Draw(im)
for i in range(H*s):
    t=i/(H*s);c=tuple(int(a*(1-t)+b*t) for a,b in zip((16,10,60),(190,44,90)));g.line([(0,i),(W*s,i)],fill=c)
cx,cy=W*s/2,H*s*.80
for i in range(40):
    a=math.pi+i*math.pi/40;b=a+math.pi/40
    if i%2:g.polygon([(cx,cy),(cx+4000*math.cos(a),cy+4000*math.sin(a)),(cx+4000*math.cos(b),cy+4000*math.sin(b))],fill=None)
ov=Image.new('L',im.size,0);go=ImageDraw.Draw(ov)
for i in range(0,44,2):a=math.pi+i*math.pi/44;b=a+math.pi/44;go.polygon([(cx,cy),(cx+4000*math.cos(a),cy+4000*math.sin(a)),(cx+4000*math.cos(b),cy+4000*math.sin(b))],fill=80)
im=Image.composite(Image.new('RGB',im.size,(255,150,60)),im,ov);g=ImageDraw.Draw(im)
for _ in range(260):
    x,y=random.random()*W*s,random.random()**1.5*H*s*.6;r=random.choice((2,3,4,7));g.ellipse((x-r,y-r,x+r,y+r),fill=(255,240,210))
for c,b0,am,ph in(((74,24,110),.60,90,0.),((44,16,92),.70,70,2.),((22,10,62),.80,50,4.)):
    g.polygon([(0,H*s)]+[(x,H*s*b0+am*math.sin(x*.0042+ph)+am*.6*math.sin(x*.011+ph*2)+am*.25*math.sin(x*.031+ph)) for x in range(0,W*s+1,8)]+[(W*s,H*s)],fill=c)
bx,by,br=W*s*.50,H*s*.26,150*s # the comet ball over the hills
for i in range(60):
    t=i/60;r=br*(1-t)**.8;x=bx+t*760*s;y=by-t*t*170*s-t*60*s;g.ellipse((x-r,y-r,x+r,y+r),fill=tuple(int(a*(1-t)+b*t) for a,b in zip((255,196,70),(210,50,80))))
for i in range(80):
    t=i/80;r=br*(1-t);q=(int(120+130*t),int(140+110*t),int(170+85*t));g.ellipse((bx-r-br*.30*t,by-r-br*.32*t,bx+r-br*.30*t,by+r-br*.32*t),fill=q)
f=ImageFont.truetype(FT[0],186*s) if FT else ImageFont.load_default(236*s);t='ON A ROLL';bb=g.textbbox((0,0),t,font=f);x=cx-(bb[2]+bb[0])/2;y=H*s*.700-(bb[3]+bb[1])/2
for w,c in((34,(20,6,44)),(22,(255,236,190)),(10,(190,24,50))):g.text((x,y),t,font=f,fill=c,stroke_width=w*s//2*1,stroke_fill=c)
m=Image.new('L',im.size,0);ImageDraw.Draw(m).text((x,y),t,font=f,fill=255);a=np.zeros((H*s,W*s,3),np.uint8);yy=np.clip((np.arange(H*s)-H*s*.59)/(H*s*.22),0,1)[:,None,None];a[:]=(np.array((255,226,110))*(1-yy)+np.array((255,120,30))*yy).astype(np.uint8);im=Image.composite(Image.fromarray(a),im,m)
im.resize((W,H),3).save('tex/pin_glass.png')
