# Halcyon Ring, land first. x east across the ring (rims at +-450), y north = spinward along it, metres; heights are above the ring's floor.
import numpy as np
RR=5000.
circ=lambda d:RR-np.sqrt(RR*RR-np.asarray(d,float)**2)
KEEL=[((20,-160),45),((-115,330),52),((60,620),60),((15,1010),52),((140,1240),50),((85,1490),70),((70,1860),48)]
VOID8=[(62,1152),(-88,1243),(74,1334),(112,1290),(104,1200)]
A5=np.radians(10);U5=np.array([np.cos(A5),np.sin(A5)]);V5=np.array([np.sin(A5),-np.cos(A5)]);O5=np.array([-112.,655.])   # board: u east, v toward the green
b5=lambda u,v:tuple((O5+U5*u+V5*v).round(1).tolist())
BOARD=["FLSLF","LFLWL","SLLLS","LWLFL","LLSLW","WLLLL","LSFLS"];CS=30.
T7=np.array([-300.,322.]);G7=np.array([-335.,838.]);U7=(G7-T7)/np.hypot(*(G7-T7));N7=np.array([-U7[1],U7[0]])
s7=lambda s,t:tuple((T7+U7*s+N7*t).round(1).tolist())     # t to the left
LV=[(128+i*47.,128+i*47.+38) for i in range(8)]           # the louvres, along s
SL=.30                                                    # their edges slant: s shifts by SL*t
lv=lambda a,b,t0,t1:[s7(a+SL*t0,t0),s7(b+SL*t0,t0),s7(b+SL*t1,t1),s7(a+SL*t1,t1)]
GATE=dict(c=(-164.,955.),u=(-.778,-.628),w=62.,h=80.)
g4=lambda s,t:(GATE['c'][0]+GATE['u'][0]*s-GATE['u'][1]*t,GATE['c'][1]+GATE['u'][1]*s+GATE['u'][0]*t)
G3=np.array([200.,914.]);D3=np.array([-.945,.327]);N3=np.array([-.327,-.945])
q3=lambda s,t:tuple((G3+D3*s+N3*t).round(1).tolist())
FING=[[(-4,146),(-52,152),(-56,180),(-10,182)],[(-18,206),(-84,214),(-90,244),(-26,244)],[(-34,259),(-112,267),(-114,306),(-44,304)]]
GR1=[(-54,350),(-116,352),(-122,372),(-108,394),(-56,392)]
CRAD=[(-50,452),(-36,446),(-12,452),(-6,472),(-14,490),(-40,490),(-54,474)]
GANG=[(34,455),(34,470),(-9,477),(-9,464)]
BRID=[(94,996),(94,1016),(-50,1004),(-50,984)]
WALK=[(18,1424),(18,1449),(110,1457),(126,1480),(160,1478),(150,1438),(118,1429)]
JUT9=[(122,1476),(220,1470),(222,1580),(166,1580)]
H=[
dict(n=1,name='The Keys',par=4,line=[(98,66),(50,262),(-88,373)],bold=[(98,66),(-52,286),(-88,373)],tees=[(98,66),(92,84),(86,102),(80,120)],tz=[6,5,3.5,2],
 fw=[[(0,140),(76,140),(88,176),(82,250),(52,318),(-6,322),(-30,304),(-22,240),(-12,180)]]+FING,green=[(-68,354),(-104,356),(-112,372),(-102,388),(-70,386)],zg=1.,
 bk=[[(-14,326),(22,328),(14,350),(-24,356),(-42,346)],[(88,200),(98,206),(96,262),(84,268)]]),
dict(n=2,name='The Banked Turn',par=5,line=[(112,425),(338,512),(352,766)],bold=None,tees=[(112,425),(132,438),(150,428),(176,446)],tz=[17,15,12,8],
 fw=[[(196,430),(226,412),(258,416),(318,430),(352,452),(378,508),(380,572),(378,622),(394,680),(384,730),(352,742),(322,724),(318,676),(330,620),(312,570),(284,540),(238,508),(204,480)]],
 green=[(334,752),(368,750),(376,772),(358,788),(332,782)],zg=3.,
 bk=[[(298,564),(308,584),(322,618),(312,640),(298,622),(288,588)],[(312,742),(326,744),(326,772),(314,770)],[(380,746),(392,752),(388,780),(380,776)]]),
dict(n=3,name='The Glasshouse',par=3,line=[(345,864),tuple(G3.tolist())],bold=None,tees=[(345,864),(328,862),(306,884),q3(-86,-14)],tz=[7,6,5,4.5],
 fw=[[q3(-62,-15),q3(-62,15),q3(-20,9),q3(-20,-9)]],green=[q3(-15,-13),q3(-15,11),q3(4,16),q3(18,12),q3(18,-12),q3(2,-16)],zg=5.,bk=[[q3(-50,19),q3(-36,17),q3(-35,30),q3(-48,32)],[q3(-48,-18),q3(-36,-18),q3(-36,-32),q3(-44,-32)]]),
dict(n=4,name='The Gate',par=4,line=[(112,1056),(-104,1010),(-225,906)],bold=None,tees=[(112,1056),(90,1034),(-40,1058),(-52,1042)],tz=[5,4.5,3,2.4],
 fw=[[(-34,1026),(-36,972),(-70,944),(-108,950),(-138,984),(-166,1006),(-166,1036),(-128,1058),(-72,1066)],[g4(12,-15),g4(12,15),g4(44,16),g4(44,-16)]],green=[(-206,908),(-222,888),(-246,894),(-248,914),(-230,926),(-212,922)],zg=7.,
 bk=[[(-104,1026),(-90,1034),(-94,1050),(-110,1048),(-116,1034)],[g4(50,-22),g4(66,-20),g4(64,-32),g4(52,-34)]]),
dict(n=5,name='The Checkerboard',par=4,line=[(-118,872),(-108,640),(-138,502)],bold=None,tees=[(-118,872),(-100,858),(-116,846),(-112,806)],tz=[3,2.6,2.2,-11.4],
 fw='board',green=[(-162,494),(-150,484),(-122,488),(-114,506),(-126,520),(-154,518)],zg=-12.5,bk='board'),
dict(n=6,name='The Cradle',par=3,line=[(82.5,552),(-30,469)],bold=None,tees=[(82.5,552),(74,539),(64.5,524),(51,502)],tz=[13.5,8,6,5],
 fw=[[(30,440),(66,452),(72,486),(48,484),(30,471),(-9,476),(-9,465),(30,456)]],green=[(-46,456),(-36,450),(-16,455),(-10,472),(-17,486),(-38,486),(-49,474)],zg=-7.,bk=[]),
dict(n=7,name='The Louvres',par=5,line=[s7(0,0),s7(252,0),s7(440,0),tuple(G7.tolist())],bold=None,tees=[s7(0,0),s7(24,14),s7(50,-10),s7(82,8)],tz=[13,10,7,4],
 fw=[lv(a,b,-42,42) for a,b in LV if b<480]+[[s7(104,48),s7(108,80),s7(505,80),s7(520,50)],[s7(496,-10),s7(486,30),s7(506,62),s7(530,50),s7(520,10)]],green=[s7(499,-14),s7(503,12),s7(520,18),s7(536,6),s7(534,-14),s7(516,-20)],zg=5.,
 bk=[lv(a+3,b-3,-40,-20) if i in(2,5) else lv(a+3,b-3,-10,12) for i,(a,b) in enumerate(LV) if i in(1,2,4,5)]+[[s7(502,-24),s7(530,-26),s7(530,-34),s7(506,-34)]]),
dict(n=8,name='The Weir',par=4,line=[(12,1132),(-120,1242),(10,1374)],bold=[(12,1132),(10,1374)],tees=[(12,1132),(-4,1138),(-20,1142),(-38,1144)],tz=[7,5.6,4.4,3.4],
 fw='weir',green=[(-8,1364),(12,1360),(28,1370),(26,1390),(6,1396),(-10,1384)],zg=3.6,bk=[[(-136,1206),(-126,1214),(-136,1240),(-132,1270),(-144,1276),(-150,1240)],[(-34,1384),(-18,1388),(-14,1402),(-32,1402)]]),
dict(n=9,name='The Great Window',par=3,line=[(8,1476),(172,1520)],bold=None,tees=[(8,1476),(13,1501),(190,1404),(204,1446)],tz=[9.5,8.5,3.4,1.],
 fw=[WALK,[(150,1474),(214,1472),(216,1500),(196,1510),(166,1488),(150,1486)]],green=[(138,1486),(156,1484),(194,1530),(200,1552),(188,1562),(172,1548)],zg=-5.,bk=[[(172,1490),(184,1492),(208,1526),(204,1534),(196,1520)]]),
]
TIPS=[(105,37),(84,414),(358,859),(138,1064),(-119,900),(94,560),s7(-28,0),(2,1103),(-5.5,1472.4)]
TZ=[6.2,16.5,7.4,4.8,3.4,13.7,13.6,6.6,9.7]
YD=.9144
seg=lambda P:float(sum(np.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]) for i in range(len(P)-1)))
for h in H:
    h['pin']=tuple(h['line'][-1]);h['yds']=[round(seg([t]+list(h['line'][1:]))/YD) for t in h['tees']]
    h['byd']=round(seg(h['bold'])/YD) if h['bold'] else None;h['y0']=h['tees'][0][1]
# where each tee set can aim on the way to the green (True: the bold one)
TG={1:[('The wide lawn',(46,262)),('Third key',(-50,282),True),('Second key',(-46,228),True)],
2:[('The foot of the bank',(338,512)),('Down the second leg',(350,610))],3:[],
4:[('Over the chasm',(-104,1010)),('In front of the gate',(-86,980))],
5:[('Fourth row',(-112,655)),('Fifth row',(-83,612),True),('Third row',(-113,690)),('The apron',(-133,540))],
6:[('The walkway bank',(56,466))],
7:[('Third lawn',s7(240,0)),('Seventh lawn',s7(427,0)),('Fifth lawn',s7(334,27)),('The left strip',s7(240,63)),('Up the left strip',s7(420,63))],
8:[('Round the corner',(-116,1246)),('Up the far side',(-44,1322))],9:[('The walkway',(132,1455))]}
GO=[8]
TXT={1:('Lawns out over the stars','One big bunker on the inside of the turn','You only have to carry it if you played safe.','Three lawns jut out over the chasm like piano keys, and the green sits on a fourth. The wide lawn on the right is safe; each key leaves a shorter second, straight down the green.'),
2:('A bank that turns your ball','A long bunker inside the bend','It catches a cautious drive that leaks left.','Hit it at the wall. The bank stops the ball, then the ground falls away to the left and runs it round the corner.'),
3:('In through the roof','Two by the path, two at the corners','One each side, for a shot that comes up short and wide.','A palm house with its roof lights folded open and its front doors gone. Drop a short iron in through the top. The glass is solid.'),
4:('Between the legs of a spoke','A bunker on the clear side','It guards the side of the landing area that sees best through the gate.','Over the chasm to the far lawn, then through the foot of a spoke to the green. The gap is widest low down, and the way round the outside is always open.'),
5:('Pick a square','Nine squares of sand','One sits right where a dead straight drive lands.','A sunken court of thirty-five squares: lawn, sand, water and flowers, at two heights. There is no fairway line. Pick a square and hit it.'),
6:('A green on cables','None','There is nothing here but the green.','A lawn on a seven-sided plate, hung from one leaning frame over glass and stars. A walkway joins it to the bank on the left.'),
7:('Up a giant set of blinds','Squares of sand on four of the lawns','They swap sides, so the best line zigzags up the hole.','Seven lawns tilt up toward you with a slot of glass behind each. Land on a lawn and it stops; land in a slot and it is gone. A plain strip runs up the left all the way.'),
8:('Round the V, or across it','A bunker round the outside of the corner','It stops a long lay-up going in the lake.','The fairway is the top of a V-shaped weir, the lake on one side and the falls on the other. Go round it, or straight over the open end at the green.'),
9:('Over the stars to the clubhouse','A long bunker behind the right half','It catches a shot hit too hard at the near side.','The biggest window on the ring lies between you and the clubhouse. The green runs away on a slant, near on the right. The walkway on the right is the dry way round.')}
if __name__=='__main__':
    for h,t in zip(H,TIPS): print(h['n'],h['name'],h['par'],h['yds'],h['byd'],'tips',round(h['yds'][0]+np.hypot(*(np.array(t)-h['tees'][0]))/YD))
    print(sum(h['yds'][0] for h in H),sum(h['par'] for h in H))
