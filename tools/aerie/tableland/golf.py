# The Aerie (Glenn Aerie), land first. x east, y north, z up, metres. Cloud tops about -120.
import numpy as np
from shapely.geometry import Polygon,LineString,Point
from shapely import affinity
from shapely.ops import unary_union
yd=lambda m:m/.9144
A=np.array
def band(P,w):                      # a straight-sided strip along a bent line: mitred corners, never a curve
    return LineString(P).buffer(w,cap_style=2,join_style=2,mitre_limit=2.2)
def rot(P,c,d):
    a=np.deg2rad(d);R=A([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]);return [tuple(R@(A(p)-A(c))+A(c)) for p in P]
def frame(o,d):                     # points given as (along, left) of a direction
    d=A(d,float);d/=np.hypot(*d);l=A([-d[1],d[0]]);return lambda s,t:tuple(A(o)+d*s+l*t)
B=[]                                # the land: name, layer, outline, top plane (z at a point, slope x, slope y), edge thickness, root depth
def block(name,poly,z,at=None,sx=0,sy=0,t=26,D=44,layer=0,und=1.,**k):
    p=poly if isinstance(poly,Polygon) else Polygon(poly);p=p.buffer(0);at=at or p.centroid.coords[0];B.append(dict(name=name,poly=p,z=z,at=at,sx=sx,sy=sy,t=t,D=D,layer=layer,und=und,**k));return p
# ---- 1 The Split: one block, cracked from the west. The two edges are the same line, swung 14 degrees about the crack's end.
AP=(846,268);NE=[(846,268),(812,288),(790,277),(757,297),(733,290),(706,314),(676,303),(652,322),(628,312),(596,318)]
SE=rot(NE,AP,14.5)
_n=Polygon([(1036,214),(1040,280),(968,300),(930,322),(872,330),(838,352),(786,352),(742,384),(700,380),(662,402),(612,392),(588,362)]+NE[::-1]+[(858,240),(940,196)]).buffer(0)
_s=Polygon([(1036,214),(940,196),(906,176),(846,186),(800,164),(742,172),(690,150),(632,166),(590,196),(578,232)]+SE[::-1]+[(858,290),(960,290)]).buffer(0)
block('splittee',[(1003,218),(1034,206),(1062,232),(1058,276),(1026,288),(1002,266)],22,None,-.01,0,30,52,und=.3)
block('split',unary_union([_n,_s]).buffer(.5,join_style=2),0,(900,250),-.004,.018,30,52,fn='split',wr=4)
# ---- 2 The Shards: one plate that shattered. Straight breaks, each piece shifted, dropped and tipped.
plate=Polygon([(506,226),(498,316),(452,384),(352,402),(262,396),(228,352),(232,292),(300,262),(372,206),(440,196)])
IM=(398,304)                        # where it was struck: the long breaks all run out from here
cuts=[(IM,(500,350)),(IM,(446,190)),(IM,(395,420)),(IM,(300,300)),((330,430),(292,200)),((470,200),(478,350)),((360,440),(250,330)),(IM,(330,190))]
P=[plate]
for k_,(a,b) in enumerate(cuts):
    a,b=A(a,float),A(b,float);d=(b-a)/np.hypot(*(b-a));n=A([-d[1],d[0]]);Q=[]
    big=lambda s:Polygon([a-d*900,a+d*900,a+d*900+n*900*s,a-d*900+n*900*s])
    for p in P:
        for s in(1,-1):
            q=p.intersection(big(s))
            if q.area>60: Q.append(q)
    P=Q
SHC=[]
import random;R=random.Random(4)
c0=A((330,318))
for i,p in enumerate(sorted(P,key=lambda p:-p.area)):
    if p.area<420: continue
    c=A(p.centroid.coords[0]);q=affinity.translate(affinity.scale(p.buffer(-3.2,join_style=2,mitre_limit=3),.99,.99),*((c-c0)*.13));SHC.append(q)
# ---- 3 The Zigzag: three straight legs
Z0=(150,443);Z1=(150,658);Z2=(318,690);Z3=(264,829)
zig=unary_union([band([(150,404),(150,560),(146,700)],37),band([(116,652),(210,662),(352,692)],36),band([(332,662),(318,700),(258,846)],34)])
block('zigtee',[(114,398),(188,392),(186,436),(166,452),(134,450),(112,434)],17,None,0,0,28,50,und=.2)
block('zig',zig,0,(150,520),.03,-.006,28,50,wr=26)
# ---- 4 The Needle
NEED=(112,950)
F=frame(NEED,(-.36,.93));block('needle',[F(s,t) for s,t in((-31,-3),(-18,-10.5),(6,-12),(22,-8),(36,0),(20,8.5),(-6,11.5),(-22,8))],-6,None,0,0,16,34,und=.15)
block('needletee',[(226,868),(282,872),(290,918),(256,936),(219,912)],4,None,0,0,18,30,und=.3)
block('needlefwd',[(178,916),(196,908),(207,920),(202,934),(184,940),(174,930)],-8,None,0,0,14,28,und=.2)
# ---- 5 The Ramp: a slab tipped up on end
F5=frame((400,800),(70,365))
block('ramptee',[F5(s,t) for s,t in((-30,-20),(-34,18),(-8,24),(9,14),(10,-14),(-6,-24))],10,None,0,0,34,30,und=.2)
block('ramp',[F5(s,t) for s,t in((-34,-34),(-40,26),(10,52),(70,48),(118,66),(190,58),(236,64),(300,46),(352,24),(396,2),(376,-22),(318,-46),(262,-44),(214,-66),(140,-58),(84,-64),(20,-46))],-2,(400,800),*(A([.188,.982])*.118+A([.982,-.188])*-.022),34,30)
# ---- 6 The Chockstone: a block jammed between two walls
T6=(452,1212);G6=(588,1318);F6=frame(T6,A(G6)-A(T6));L6=float(np.hypot(*(A(G6)-A(T6))))
block('chocktee',[F6(s,t) for s,t in((-30,-15),(-32,14),(-4,20),(8,14),(9,-5),(3,-15))],52,None,0,0,22,46,und=.2)
block('wallL',[F6(L6+s,t) for s,t in((-58,25),(-40,22),(-6,25),(20,21),(52,26),(64,48),(40,84),(-10,92),(-52,70),(-70,44))],78,F6(L6,50),.10,.05,60,64,und=1.6,wall=1)
block('wallR',[F6(L6+s,t) for s,t in((-50,-24),(-12,-21),(-13,-52),(-17,-78),(-44,-66),(-62,-46))],70,F6(L6,-50),-.08,.10,60,60,und=1.6,wall=1)
block('wallR2',[F6(L6+s,t) for s,t in((19,-24),(48,-21),(64,-42),(50,-74),(24,-86),(20,-54))],58,F6(L6,-50),.10,.05,60,56,und=1.6,wall=1)
block('chockfwd',[F6(L6+s,t) for s,t in((-112,-22),(-116,-6),(-96,7),(-66,10),(-60,-4),(-78,-19))],31,None,0,0,14,26,und=.2)
block('chock',[F6(L6+s,t) for s,t in((-24,-27),(-27,8),(-20,29),(22,29),(27,2),(20,-28))],20,G6,*(A([.79,.61])*.018),12,22,und=.2)
# ---- 7 The Broken Steps: five slabs dropped one after another
T7=(706,1262);G7=(912,806);F7=frame(T7,A(G7)-A(T7));L7=float(np.hypot(*(A(G7)-A(T7))))
block('steptee',[F7(s,t) for s,t in((-34,-20),(-38,16),(-4,22),(9,11),(8,-14))],42,None,0,0,22,44,und=.2)
SK=.42;ST=[(56,176,22,-6,50),(176,268,10,10,50),(268,352,-3,-8,50),(352,432,-17,8,48),(432,548,-31,-2,46)]
for i,(a,b,z,o,w) in enumerate(ST):
    e=lambda s,t:F7(s+SK*(t if i<9 else 0)*(1 if s in(a,b) and s not in(56,548) else .3),t+o)
    block(f'step{i+1}',[e(a,-w),e((a+b)/2,-w-7),e(b,-w+2),e(b,0),e(b,w-3),e((a+b)/2+8,w+6),e(a,w),e(a,2)],z,F7((a+b)/2,o),*(A((G7[0]-T7[0],G7[1]-T7[1]))/L7*-.022+A([-.02,.02])*(1 if i%2 else -1)*1.2),30,44)
# ---- 8 Under the Mountain: the lowest slab
block('undertee',[(902,716),(906,762),(948,768),(962,738),(944,708)],-37,None,0,0,20,36,und=.2)
block('under',[(992,700),(986,748),(1000,806),(1052,836),(1118,828),(1168,862),(1240,858),(1296,872),(1362,850),(1404,806),(1392,756),(1330,734),(1282,742),(1236,712),(1160,718),(1108,690),(1048,704)],-51,(1100,770),-.008,.014,26,34)
# ---- 9 The Source: the top of the mountain that hangs over the 8th
MT=[(1066,476),(1052,560),(1074,626),(1046,700),(1062,790),(1040,866),(1058,950),(1036,1024),(1072,1098),(1150,1112),(1218,1080),(1240,1002),(1272,940),(1258,872),(1282,812),(1262,752),(1276,716),(1186,690),(1118,652),(1196,628),(1280,590),(1268,520),(1276,470),(1206,446),(1130,456)]
block('crownA',[(1040,1050),(1058,1036),(1078,1052),(1092,1086),(1070,1106),(1046,1092)],148,None,.12,-.1,46,30,1,wall=1)
block('crownB',[(1184,1078),(1206,1056),(1226,1040),(1236,1066),(1216,1092),(1190,1104)],126,None,-.1,.1,46,30,1,wall=1)
block('srctee',[(1190,486),(1240,478),(1258,508),(1244,542),(1206,544),(1186,518)],110,None,0,0,46,30,1,und=.2)
block('mount',MT,94,(1160,760),0,.014,46,30,1)
# ---- the golf
H=[
dict(n=1,name='The Split',par=4,line=[(1011,246),(762,236),(632,354)],bold=[(1011,246),(768,326),(632,354)],
 fw=[[(938,224),(934,286),(880,296),(858,318),(818,322),(806,306),(842,284),(866,262),(860,232)],[(806,300),(816,326),(784,338),(744,360),(712,356),(672,366),(664,344),(706,334),(738,310),(764,312)],[(866,254),(838,256),(806,264),(780,248),(752,252),(728,236),(692,238),(648,218),(652,196),(694,178),(746,196),(798,190),(852,212),(866,224)]],
 green=[(610,340),(622,372),(648,378),(660,352),(640,336)],gz=2.5,gs=(.012,.014),tees=[(1011,246),(984,247),(958,246),(938,244)],
 bk=[[(746,303),(757,309),(735,317),(722,331),(727,316)],[(706,322),(714,328),(694,337),(676,338)],[(676,196),(684,214),(664,210),(656,200)],[(652,336),(668,331),(664,342)]]),
dict(n=2,name='The Shards',par=4,line=[],bold=[],fw=[],green=[],gz=0,gs=(.01,-.015),tees=[],bk=[]),
dict(n=3,name='The Zigzag',par=5,line=[Z0,Z1,Z2,Z3],bold=[Z0,(152,664),Z3],
 fw=[[(134,520),(130,600),(128,690),(166,694),(178,684),(230,692),(286,706),(296,740),(280,780),(270,800),(292,806),(312,762),(332,716),(340,690),(300,674),(230,660),(176,648),(168,600),(170,530)]],
 green=[(246,816),(244,840),(262,852),(280,838),(284,818),(266,812)],gz=5.,gs=(.016,-.01),tees=[Z0,(150,466),(149,492),(150,516)],
 bk=[[(170,612),(180,622),(176,644),(168,632)],[(122,664),(128,650),(126,700),(118,692)],[(236,700),(268,707),(262,714),(238,709)],[(316,702),(326,706),(306,744),(303,732)],[(252,806),(268,802),(262,809),(250,812)]]),
dict(n=4,name='The Needle',par=3,line=[(234,894),NEED],bold=None,fw=[],green=[],gz=-5.6,gs=(0,.012),tees=[(234,894),(227,909),(196,921),(187,929)],bk=[]),
dict(n=5,name='The Ramp',par=4,line=[(400,800),F5(236,2),F5(366,3)],bold=None,
 fw=[[F5(s,t) for s,t in((62,-16),(58,20),(110,30),(158,24),(200,34),(250,26),(290,16),(336,10),(338,-6),(296,-16),(256,-14),(206,-30),(150,-24),(112,-30))]],
 green=[F5(s,t) for s,t in((350,-9),(348,12),(364,13),(383,3),(370,-10))],gz=38.,gs=(.004,.018),tees=[(400,800),F5(20,-4),F5(42,3),F5(66,-2)],
 bk=[[F5(s,t) for s,t in((118,30),(128,40),(142,22),(150,8),(134,12))],[F5(s,t) for s,t in((196,-36),(204,-40),(222,-20),(236,-4),(218,-8))],[F5(s,t) for s,t in((268,30),(276,33),(292,18),(300,8),(284,12))],[F5(s,t) for s,t in((334,-18),(342,-20),(352,-12),(344,-7))]]),
dict(n=6,name='The Chockstone',par=3,line=[T6,G6],bold=None,fw=[[F6(L6+s,t) for s,t in((-25,-10),(-26,8),(-13,13),(-12,-13))]],green=[F6(L6+s,t) for s,t in((-12,-13),(-14,10),(2,18),(17,14),(19,-6),(4,-16))],gz=20.4,gs=(.016,.012),
 tees=[T6,F6(1,11.5),F6(L6-99,-6),F6(L6-76,-3)],bk=[[F6(L6+s,t) for s,t in((-19,-20),(-6,-19),(-8,-15.5),(-16,-12))]]),
dict(n=7,name='The Broken Steps',par=5,line=[T7,F7(246,6),F7(400,-2),G7],bold=[T7,F7(314,-4),G7],
 fw=[[F7(s,t) for s,t in((84,-18),(80,20),(130,28),(178,22),(166,-24),(120,-26))],[F7(s,t) for s,t in((182,-18),(196,32),(236,34),(276,28),(262,-14),(220,-16))],[F7(s,t) for s,t in((272,-34),(290,20),(326,24),(354,14),(340,-32),(306,-36))],[F7(s,t) for s,t in((354,-20),(370,30),(404,34),(436,26),(424,-18),(388,-20))],[F7(s,t) for s,t in((438,-22),(448,18),(480,16),(488,-18),(462,-26))]],
 green=[F7(L7+s,t) for s,t in((-15,-10),(-13,12),(4,16),(18,8),(14,-14),(0,-15))],gz=-30.,gs=(-.012,.02),tees=[T7,F7(1,11),F7(68,-3),F7(92,6)],
 bk=[[F7(s,t) for s,t in((187,-32),(194,-8),(199,-10),(196,-30))],[F7(s,t) for s,t in((283,10),(292,30),(297,28),(290,8))],[F7(s,t) for s,t in((358,-38),(368,-12),(374,-14),(366,-36))],[F7(s,t) for s,t in((446,8),(456,30),(462,28),(453,6))],[F7(s,t) for s,t in((486,20),(496,24),(510,21),(500,15))]]),
dict(n=8,name='Under the Mountain',par=4,line=[(949,742),(1172,768),(1352,800)],bold=None,
 fw=[[(1018,740),(1014,786),(1060,806),(1120,796),(1172,818),(1226,806),(1262,794),(1262,762),(1222,744),(1166,746),(1112,724),(1056,732)],[(1292,776),(1290,806),(1320,816),(1334,790),(1326,770)]],
 green=[(1338,784),(1334,812),(1354,824),(1376,810),(1372,784),(1354,778)],gz=-50.4,gs=(-.012,-.014),tees=[(949,742),(1001,746),(1024,756),(1040,764)],
 bk=[[(1170,738),(1206,738),(1200,746),(1174,746)],[(1322,762),(1340,768),(1338,776),(1320,774)],[(1380,790),(1386,798),(1380,814),(1376,802)]]),
dict(n=9,name='The Source',par=4,line=[(1216,535),(1102,698),(1203,895)],bold=[(1216,535),(1212,748),(1203,895)],
 fw=[[(1096,590),(1088,640),(1068,700),(1076,760),(1112,790),(1168,804),(1222,800),(1240,772),(1234,732),(1190,716),(1134,704),(1112,668),(1128,626),(1130,590)]],
 green=[(1178,884),(1184,908),(1204,922),(1232,915),(1224,890),(1200,878)],gz=97.6,gs=(.012,.014),tees=[(1216,535),(1203,531),(1158,552),(1136,574)],
 bk=[[(1140,690),(1166,702),(1186,712),(1168,714),(1144,704)],[(1074,722),(1080,752),(1072,746),(1066,730)],[(1166,884),(1175,880),(1178,898),(1170,903)],[(1233,886),(1240,893),(1242,910),(1234,900)]])]
# 2, from its pieces
T2=(520,262);block('shardtee',[(512,236),(508,278),(540,292),(556,266),(546,236)],15,None,0,0,18,36,und=.2)
def pick(x,y): return min(SHC,key=lambda q:q.distance(Point(x,y))+ .001*Point(q.centroid).distance(Point(x,y)))
SHZ=[-6,-3,-1,4,-10,-7,-2,2,-3,-12,-9,1,-6,-5,-1];h2=H[1]
for i,q in enumerate(SHC):
    r=random.Random(i*7+1);block(f'shard{i}',q,SHZ[i%15],None,r.uniform(-.035,.035),r.uniform(-.035,.035),15,30,und=.35)
in_=lambda q,r:list(q.buffer(-r,join_style=2,mitre_limit=2).exterior.coords)[:-1]
G2=(281,338);h2['fw']=[in_(SHC[i],r) for i,r in((0,8),(1,8),(8,6),(5,7),(4,6),(7,6.5))];h2['green']=[(266,328),(262,340),(284,361),(296,352),(291,322)];h2['line']=[T2,(352,346),G2];h2['bold']=[T2,G2]
h2['tees']=[T2,(482,272),(466,248),(444,262)];h2['bk']=[[(300,338),(303,356),(309,372),(304,368),(297,350)]]
F4=frame(NEED,(-.36,.93));H[3]['green']=[F4(s,t) for s,t in((-21,-3),(-14,-7),(6,-8.5),(19,-5),(25,0),(16,5),(-4,8),(-16,5))]

# ---- scenery in the same sky: more pieces of the same tableland (x, y, top, size, turn, stretch, layer)
def shard(x,y,r,turn,st,seed):
    q=random.Random(seed);n=q.choice([4,5,5,6]);a=sorted((i+q.uniform(-.3,.3))*2*np.pi/n for i in range(n));p=Polygon([(r*np.cos(t)*q.uniform(.75,1.15)*st,r*np.sin(t)*q.uniform(.75,1.15)/st) for t in a]);return affinity.translate(affinity.rotate(p,turn,origin=(0,0)),x,y)
SC=[(690,560,34,44,20,1.3),(560,640,-22,30,70,1.2),(860,520,-46,34,10,1.4),(900,420,22,22,40,1.1),(560,520,62,20,30,1.2),(690,930,-34,36,60,1.5),(600,1010,16,20,10,1.2),(780,760,-60,30,100,1.2),(980,1010,-8,34,30,1.4),(1010,1190,40,42,70,1.3),(1390,1010,30,38,20,1.3),(1400,620,-30,36,80,1.3),(1410,420,48,40,40,1.4),(900,650,8,16,10,1.2),(330,980,24,24,50,1.2),(250,1120,-10,40,20,1.4),(90,1200,36,30,90,1.2),(70,760,30,18,60,1.2),(420,560,-40,34,30,1.3),(340,190,-52,22,30,1.3),(1180,300,-20,44,160,1.5),(1320,240,24,26,20,1.2),(840,1400,30,34,10,1.3),(420,1400,-20,36,60,1.3),(1250,1330,-14,46,30,1.4),(1090,1410,56,24,80,1.2),(760,350,-58,20,10,1.2)]
for i,(x,y,z,r,tn,st) in enumerate(SC): q=random.Random(i+50);block(f'sc{i}',shard(x,y,r,tn,st,i+3),z,None,q.uniform(-.12,.12),q.uniform(-.12,.12),12+r*.4,r*1.5,layer=2,und=1.2)
# the Sail: a slab that turned right over on its edge. Its old top, grass and all, is now a wall.
SAIL=affinity.translate(affinity.rotate(Polygon([(-15,-66),(-13,-20),(-15,30),(-12,70),(4,78),(13,40),(12,-12),(14,-58),(0,-74)]),-24,origin=(0,0)),628,742)
block('sail',SAIL,112,(628,742),*(A([np.sin(np.deg2rad(24)),np.cos(np.deg2rad(24))])*.22),40,120,layer=2,und=.6,sail=1)
RIV=[[(1088,1046,0),(1090,956,0),(1142,872,0),(1218,864,0),(1252,824,0),(1296,812,0)]]          # the spring to the rim, along the joints
RIVW=[5.5]
FALLS=[dict(p=((1284,804),(1273,838)),z0=94,z1=-51)]
POOL=[(1272,814),(1277,846),(1300,852),(1318,846),(1322,826),(1306,813)]

SETS=['eagle','hawk','swift','wren']
# where the game aims, course axes; the first few are the plain way, bold ones the brave one
TG={1:[('The wide half',(764,238)),('Short of the crack',(872,268)),('The narrow half',(768,326),1)],
2:[('The big shard',(348,350)),('The near shard',(452,262))],
3:[('First corner',(150,658)),('Up the first leg',(149,602)),('Second corner',(312,700)),('Along the middle',(236,676))],
4:[],5:[('Up the slope',F5(236,2)),('Short of the sand',F5(170,0)),('Below the point',F5(312,2))],6:[],
7:[('Second step',F7(238,8)),('First step',F7(142,2)),('Third step',F7(318,-6)),('Fourth step',F7(396,2)),('Last step',F7(470,-4))],
8:[('Under the mountain',(1176,776)),('Into the shade',(1112,760)),('Past the falls',(1310,790))],
9:[('Round the bite',(1090,722)),('Before the corner',(1108,622)),('Short of the river',(1168,768)),('Over the bite',(1212,756),1)]}
BOLDG={2,3}                         # holes where the brave line is the green itself
IDEA={1:('savers','Two long bunkers between the narrow fairway and the crack: they catch the ball that was about to go over.'),
2:('the lip','One bunker along the near edge of the green\'s shard, for the drive that only just makes it.'),
3:('both sides of the corner','Sand inside and outside the first corner, so a straight drive has to stop in time; more waits at the second corner and the green.'),
4:('none','No sand: there is no room for any on the splinter.'),
5:('the staircase','Long slanted bunkers up the climb, one after another, so you can read how steep it is.'),
6:('one corner','One small bunker at the front right corner of the block, the only place a short ball can stop.'),
7:('step-downs','A bunker under each edge, swapping from side to side, and one more by the green.'),
8:('the dry side','Two on the right, where you go to stay clear of the falls, and one behind the green.'),
9:('the cape','A long bunker along the far lip of the bite, for the drive that only just makes it over.')}

# the tips tees: planned, switched off in the game (COURSE.tipsSet, hole.tips). Each stands on the back of its tee block, on
# a raised pad so the front edge doesn't hide what is below. (metres behind the back tee, degrees round to one side)
TIPS={1:(27,0),2:(22,0),3:(27,0),4:(15,20),5:(22,0),6:(14,-15),7:(25,-20),8:(27,-10),9:(33,0)}
for h in H:
    d_,a_=TIPS[h['n']];t_=A(h['tees'][0][:2],float);u_=A((h['line'][1] if len(h['line'])>1 else h['pin'])[:2],float)-t_;u_/=np.hypot(*u_);a_=np.radians(a_)
    h['tees'].append(tuple(t_-d_*A([u_[0]*np.cos(a_)-u_[1]*np.sin(a_),u_[0]*np.sin(a_)+u_[1]*np.cos(a_)])))
LIPS={1,2,3,4,6,7,8,9}                # holes whose tee shot starts over an edge
BACK={6:7,7:8,9:6}                    # metres the back tee stands behind the next one along the same lip
