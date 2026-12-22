# The Buried Kingdom, land first. Working frame: x runs downwind, y to the left of it, metres. TRUE NORTH IS -y (the map is turned 180 degrees when shown).
import numpy as np, json
U5=np.array([.9,-.4359]);V5=np.array([.4359,.9]);O5=np.array([948.,748.])
q=lambda s,t:tuple((O5+U5*s+V5*t).round(1).tolist())
A1=np.array([.766,.643]);N1=np.array([-.643,.766]);O1=np.array([165.,215.])
a1=lambda s,t:tuple((O1+A1*s+N1*t).round(1).tolist())
W8=np.array([.985,.174]);M8=np.array([-.174,.985]);O8=np.array([1400.,25.])
y8=lambda a,p:tuple((O8+W8*a+M8*p).round(1).tolist())
T9=np.array([1452.,418.]);L9=np.array([1652.,556.]);D9=np.array([.985,.1725]);R9=np.array([.1725,-.985]);U9=(L9-T9)/np.hypot(*(L9-T9));e9=lambda s,t:tuple((T9+U9*s+np.array([-U9[1],U9[0]])*t).round(1).tolist())
t9=lambda s,t:tuple((L9+D9*s+R9*t).round(1).tolist())      # s toward the temple, t to the right
T7=np.array([984.,50.]);D7=np.array([.92,-.392]);R7=np.array([-.392,-.92]);G7=T7+D7*150
s7=lambda s,t:tuple((G7+D7*s+R7*t).round(1).tolist())
# crest of the Great Dune: (y, x)
CREST=[(1350,960),(1250,905),(1150,932),(1050,880),(944,936),(904,941),(846,873),(785,942),(730,950),(640,902),(540,952),(430,905),(300,975),(180,935),(60,985),(-60,990),(-180,935),(-300,980)]
CANAL=[(80,481),(540,693)]
WADI=[(1262,535),(1355,372),(1200,275),(1285,143),(1232,60),(1180,-15)]
H=[
dict(n=1,name='The Hall',par=3,line=[a1(0,0),a1(150,0)],bold=None,tees=[a1(0,0),a1(19,3),a1(38,-3),a1(62,0)],
 fw=[[a1(92,-9),a1(92,9),a1(128,13),a1(128,-13)]],green=[a1(134,-13),a1(134,12),a1(163,13),a1(166,1),a1(163,-13)],bk=[]),
dict(n=2,name='The Canal',par=4,line=[(255,385),(278,636),(330,725)],bold=[(255,385),(318,545),(330,725)],tees=[(255,385),(262,408),(246,424),(272,440)],
 fw=[[(228,474),(276,462),(312,474),(352,532),(408,604),(384,606),(300,566),(232,535)],[(188,551),(262,585),(360,630),(366,668),(338,702),(296,702),(286,676),(226,650),(196,604)]],
 green=[(300,712),(334,706),(362,722),(356,744),(330,740),(310,736)],
 bk=[[(296,559),(322,570),(392,602),(388,594),(358,578),(326,564),(304,554)],[(250,664),(276,674),(286,690),(268,690),(246,676)],[(368,694),(378,706),(372,722),(366,712),(362,700)]]),
dict(n=3,name="The Builders' Ramp",par=5,line=[(470,935),(702,938),(702,1142),(619,1108)],bold=[(470,935),(702,938),(619,1108)],tees=[(470,935),(502,942),(522,929),(552,939)],
 fw=[[(573,919),(690,918),(734,908),(744,926),(738,952),(724,966),(724,1112),(742,1130),(738,1158),(716,1166),(652,1162),(648,1126),(676,1120),(684,1106),(684,966),(676,957),(573,957)]],
 green=[(603,1094),(634,1093),(637,1124),(620,1128),(604,1123)],bk=[[(748,912),(755,912),(755,950),(749,944)],[(640,1088),(650,1090),(648,1110),(641,1108)],[(596,1130),(612,1134),(630,1134),(630,1140),(600,1140)]]),
dict(n=4,name='The Knife Edge',par=4,line=[(926,1152),(872,1010),(908,925),(925,792)],bold=[(926,1152),(916,926),(925,792)],tees=[(926,1152),(914,1132),(900,1118),(886,1096)],
 fw='crest',green=[(906,806),(912,783),(926,776),(938,784),(937,801),(924,812)],
 bk=[[(864,962),(880,955),(886,938),(876,934),(868,948),(858,956)],[(893,822),(903,816),(901,796),(892,790),(888,806)]]),
dict(n=5,name="The Giant's Stair",par=4,line=[(948,748),q(196,-6),q(352,18)],bold=[(948,748),q(272,16),q(352,18)],tees=[(948,748),(958,734),q(66,18),q(78,-22)],
 fw=[[q(158,-46),q(222,-46),q(222,-10),q(236,-10),q(236,30),q(136,30),q(136,-4),q(158,-4)],[q(240,-4),q(240,48),q(312,48),q(312,8),q(296,8),q(296,-30),q(246,-30),q(246,-4)],[q(319,-28),q(319,42),q(340,46),q(376,40),q(376,-4),q(352,-22)]],
 green=[q(338,4),q(336,32),q(362,36),q(368,20),q(362,6)],
 bk=[[q(226,-40),q(226,-14),q(236,-14),q(233,-27)],[q(300,-26),q(300,4),q(311,4),q(307,-10)],[q(326,46),q(346,48),q(344,40),q(330,39)],[q(370,-2),q(382,8),q(380,30),q(373,24)]]),
dict(n=6,name='The Lightning Bolt',par=5,line=[(1262,535),(1350,372),(1206,276),(1285,143)],bold=[(1262,535),(1276,322),(1285,143)],tees=[(1262,535),(1272,518),(1286,506),(1290,484)],
 fw=[[(1290,472),(1322,424),(1338,398),(1328,368),(1290,347),(1236,314),(1202,290),(1196,268),(1212,240),(1240,196),(1256,172),(1278,186),(1258,216),(1236,254),(1250,276),(1300,308),(1350,340),(1376,362),(1372,390),(1350,428),(1318,484)]],
 green=[(1268,146),(1276,130),(1294,126),(1303,140),(1296,158),(1280,164)],
 bk=[[(1352,336),(1376,352),(1382,366),(1384,350),(1366,332),(1340,318),(1322,310),(1330,322)],[(1186,284),(1192,292),(1186,262),(1204,234),(1198,230),(1182,254)],[(1256,160),(1264,166),(1266,150),(1270,138),(1262,140),(1258,150)]]),
dict(n=7,name='Between the Paws',par=3,line=[tuple(T7.tolist()),tuple(G7.round(1).tolist())],bold=None,tees=[tuple(T7.tolist()),(987,34),s7(-108,14),s7(-66,-6)],
 fw=[[s7(-54,-17),s7(-57,6),s7(-44,19),s7(-26,15),s7(-22,-15)]],green=[s7(-15,-14),s7(-17,3),s7(-12,14),s7(12,14),s7(15,-2),s7(10,-14)],bk=[[s7(-26,2),s7(-30,14),s7(-20,16),s7(-19,6)],[s7(17,-12),s7(17,12),s7(22,14),s7(22,-14)]]),
dict(n=8,name='The Combed Ground',par=4,line=[(1400,25),y8(200,165),y8(300,220)],bold=[(1400,25),y8(200,165),y8(300,220)],safe=[(1400,25),y8(182,110),y8(300,220)],tees=[(1400,25),y8(28,-2),(1410,56),(1446,54)],
 fw=[[y8(48,104),y8(80,96),y8(200,94),y8(222,104),y8(214,120),y8(180,125),y8(70,124)],[y8(84,160),y8(110,151),y8(236,150),y8(262,162),y8(250,175),y8(210,181),y8(110,179)],[y8(196,213),y8(226,205),y8(290,205),y8(318,208),y8(318,232),y8(290,235),y8(220,233)]],
 green=[y8(284,214),y8(296,207),y8(318,210),y8(326,220),y8(316,232),y8(294,232)],
 bk=[[y8(212,136),y8(246,133),y8(268,136),y8(244,142),y8(216,143)],[y8(236,190),y8(264,188),y8(284,191),y8(262,198),y8(240,198)],[y8(330,214),y8(344,216),y8(338,226),y8(329,228)]]),
dict(n=9,name='The Cleft',par=4,line=[tuple(T9.tolist()),t9(0,18),t9(172,-14)],bold=None,tees=[tuple(T9.tolist()),e9(7,15),e9(66,26),e9(92,-4)],
 fw=[[t9(-92,30),t9(-84,56),t9(-52,48),t9(-20,32),t9(24,30),t9(56,15),t9(112,12),t9(136,12),t9(152,4),t9(152,-28),t9(134,-27),t9(112,-13),t9(56,-14),t9(26,-32),t9(-22,-30),t9(-60,-4)]],
 green=[t9(156,-28),t9(154,-6),t9(164,2),t9(184,-1),t9(186,-22),t9(172,-30)],
 bk=[[t9(-14,-4),t9(-6,7),t9(8,6),t9(20,-3),t9(8,-7)],[t9(138,17),t9(154,9),t9(162,8),t9(162,15),t9(146,25)],[t9(150,-33),t9(166,-34),t9(168,-42),t9(152,-41)]]),
]
# the tips tee: a level spot behind the back tee on every hole. In the data and switched off (COURSE.tipsSet), nothing is drawn there
TIPS={1:a1(-16,0),2:(232,352),3:(440,934),4:(915,1184),5:(922,752),6:(1248,561),7:(965,58),8:y8(-24,0),9:(1427,401)}
# targets: name, spot, and True on the bold one. The green is added to every hole; GO marks the holes where it is the bold target
TG={1:[],2:[('Near side',(318,545)),('Over the canal',(296,636),True)],3:[('The first corner',(702,938)),('The second corner',(703,1140))],
4:[('Round the hollow',(882,985)),('Over the hollow',(915,926),True),('Short of the green',(858,858))],5:[('First step',q(196,-6)),('Second step',q(272,14),True)],
6:[('The first corner',(1348,378)),('Over the spur',(1277,322),True),('The second corner',(1212,278))],7:[],8:[('First lane',y8(182,110)),('Second lane',y8(205,165),True)],
9:[('Left of the sand',t9(-2,-18)),('Right of the sand',t9(0,19),True),('The cleft',(1741,568))]}
GO={3,6}
TXT={1:('Between the columns','None','The columns do the job. They are stone, so a wild one comes back off them.','A temple hall dug back out of the sand, its roof long gone. Hit down the middle between two rows of columns to a green on the old floor.'),
2:('A canal on the slant','The saver','A long thin bunker on the near bank stops a ball before the water.','The kings cut a canal in from the river to float stone to the pyramids. Cross it off the tee, or stay on the near side and cross it with your second.'),
3:('Up a pyramid, round three sides','The backstop','One slot of sand outside the first corner stops a drive running off the ramp. Two more guard the top.','Nobody finished this pyramid. The ramp still wraps round it, and the ramp is the fairway. Reach the first corner and you can fly over the steps to the green on top.'),
4:("Along the dune's crest",'The dune is the hazard','Two bunkers only, both on the side away from the drop.','The Great Dune has an edge like a knife. Follow the crest round, or fly the hollow where it swings away. A ball over the edge is not lost, but it is a long way down.'),
5:('Down the quarry steps','The staircase','A bunker at the front edge of each grass step, so you can read the drops from the tee.','The pyramid stone came from here. Hit off the dune down square benches cut 9 metres apart. Run off the front of one and you drop to the next, closer to the hole.'),
6:('A lightning bolt','Outside the bends','Thin strips of flood sand where a drive runs too far.','A canyon that runs straight and then turns hard, twice. Play the three legs, or go straight over the corners where the rock has broken down.'),
7:('Face to face with the Sphinx','The front corner','One bunker bites into the right front corner, one lies along the foot of the chest.','Off the crest of the dune, 40 metres down, to a green between the paws of a Sphinx that is watching the dune arrive. Long comes back off its chest.'),
8:('Three lanes on a slant','The tails','Sand lies in the tail of each ridge, long and thin, the way the wind drops it.','The wind has combed the rock into long ridges, all pointing one way. The fairway is the lanes between them. Carry one ridge or two.'),
9:('Through the cleft','The centre bunker','One in the middle of the landing area. Right of it, beside the wall, you can see the flag through the cleft.','Off the rim to the canyon floor, then through a narrow way in the rock to a temple cut from the cliff. The green is tucked left behind the wall, so come at it from the right.')}
seg=lambda P:float(sum(np.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]) for i in range(len(P)-1)))
YD=.9144
for h in H:
    h['pin']=tuple(h['line'][-1])
    h['yds']=[]
    for t in h['tees']:
        # drop corners already passed by a forward tee
        L=h['line'];best=min(seg([t]+list(L[k:])) for k in range(1,2));h['yds'].append(round(best/YD))
    h['yd']=h['yds'][0];h['direct']=round(seg([h['line'][0],h['pin']])/YD);h['byd']=round(seg(h['bold'])/YD) if h['bold'] else None
if __name__=='__main__':
    for h in H: print(h['n'],h['name'],h['par'],h['yds'],'direct',h['direct'],'bold',h['byd'])
    print(sum(h['yd'] for h in H),sum(h['par'] for h in H))
