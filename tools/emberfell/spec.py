# Emberfell, land first: the holes. x east, y north, metres. fw rows: [x, y, half-width left, half-width right] looking along play
import json,numpy as np
H=[
dict(n=1,name='Landfall',par=4,line=[[345,172],[428,338],[322,506]],bold=[[345,172],[385,424],[322,506]],
 fw=[[[388,232,9,9],[408,268,19,17],[424,306,27,28],[426,344,28,42],[412,384,27,50],[388,424,26,36],[360,458,19,16],[338,486,11,11]]],
 green=[[322,506,12,14,.5],[314,517,9,9,.2]],bk=[[[448,300,5,8,.2],[446,312,4,5,0]],[[338,520,4,6,.5]]],
 tees=[[345,172],[356,194],[380,212],[416,232]],tips=[334,144]),
dict(n=2,name='Skylights',par=4,line=[[480,570],[590,395],[668,232]],bold=None,
 fw=[[[518,508,9,9],[536,480,23,23],[556,448,33,33],[576,414,36,36],[598,376,36,36],[620,332,32,32],[640,290,24,24],[655,260,13,13]]],
 green=[[668,232,12,14,.4],[676,221,9,9,0]],bk=[],
 tees=[[480,570],[494,548],[521,534],[550,514]],tips=[464,595]),
dict(n=3,name='The Rift',par=5,line=[[545,806],[772,866],[930,822],[1048,842]],bold=None,
 fw=[[[640,838,10,10],[675,850,18,19],[715,860,21,24],[755,866,22,26],[790,864,19,23],[815,858,10,12]],[[880,840,11,11],[906,828,20,16],[936,820,24,17],[968,822,23,17],[1000,829,17,15],[1026,836,11,11]]],
 green=[[1048,842,14,12,.2],[1058,846,9,9,0]],bk=[[[735,836,9,4.5,.15],[748,838,6,3.6,.1]],[[926,846,8,3.8,.1],[938,847,5,3.2,.1]],[[1036,857,5,3.6,.3]]],
 tees=[[545,806],[574,810],[618,813],[658,809]],tips=[514,798]),
dict(n=4,name='The Crucible',par=3,line=[[1402,430],[1450,602]],bold=None,fw=[],green=[],bk=[],
 tees=[[1402,430],[1415,434],[1396,468],[1398,492]],tips=[1397,413]),
dict(n=5,name='The Plates',par=4,line=[[1594,512],[1762,556],[1938,676]],bold=[[1594,512],[1838,600],[1938,676]],
 fw=[[[1668,528,10,10],[1690,536,20,21],[1725,545,26,27],[1760,556,25,25],[1782,566,17,18]],[[1812,584,18,17],[1836,600,27,26],[1862,618,25,24],[1880,632,15,15]],[[1912,655,14,14],[1928,668,16,16]]],
 green=[[1938,676,13,11,.65],[1946,684,9,9,0]],bk=[[[1752,524,8,4,.25],[1761,527,5,3.4,.2]],[[1846,574,6,4,.6]],[[1926,690,6,3.6,.7]]],
 tees=[[1594,512],[1616,515],[1640,516],[1675,508]],tips=[1565,504]),
dict(n=6,name='High Mark',par=5,line=[[1986,1092],[1812,1218],[1800,1300],[1752,1358],[1690,1380],[1630,1345],[1610,1296]],bold=[[1986,1092],[1812,1218],[1610,1296]],
 fw=[[[1928,1146,10,10],[1900,1166,17,15],[1870,1186,21,18],[1840,1204,23,20],[1814,1226,42,20],[1804,1256,38,17],[1800,1294,24,14],[1784,1328,18,14],[1752,1358,18,14],[1716,1376,18,14],[1680,1378,18,14],[1650,1362,17,13],[1628,1336,14,12]]],
 green=[[1610,1296,11,14,.15],[1606,1284,9,9,0]],bk=[[[1886,1200,14,3.6,-.55],[1868,1211,9,3.2,-.55]],[[1741,1384,13,3.4,-.35]],[[1592,1300,3.6,8,.1]]],
 tees=[[1986,1092],[1964,1108],[1944,1123],[1925,1178]],tips=[2010,1074]),
dict(n=7,name='The Blade',par=4,line=[[1508,1084],[1366,1108],[1296,1060],[1216,962]],bold=[[1508,1084],[1300,1012],[1216,962]],
 fw=[[[1465,1086,11,12],[1440,1084,20,20],[1415,1086,22,21],[1392,1096,17,17],[1372,1106,13,13],[1345,1104,15,38],[1318,1082,20,52],[1300,1050,24,30],[1282,1018,26,26],[1262,992,22,21],[1242,980,15,14]]],
 green=[[1216,962,13,12,.6],[1208,955,9,9,0]],bk=[[[1406,1062,4,12,.5],[1398,1048,3.6,8,.5]],[[1262,1016,6,4,.8]],[[1234,961,5,3.6,.4]]],
 tees=[[1508,1084],[1492,1082],[1474,1062],[1450,1114]],tips=[1537,1084]),
dict(n=8,name='The Forge',par=3,line=[[1746,1110],[1672,1272]],bold=None,fw=[[[1690,1236,9,9],[1681,1252,13,13]]],
 green=[[1672,1272,14,12,2.0],[1666,1284,10,9,0]],bk=[],tees=[[1746,1110],[1742,1128],[1660,1120],[1662,1142]],tips=[1752.6,1095.5]),
dict(n=9,name='The Tongs',par=5,line=[[1450,903],[1648,734],[1788,858]],bold=[[1450,903],[1668,986],[1788,858]],
 fw=[[[1530,980,9,9],[1560,986,15,14],[1600,990,19,18],[1640,990,18,17],[1680,985,16,15],[1716,976,13,12],[1742,964,9,9]],
     [[1512,800,10,10],[1545,775,19,20],[1585,752,24,24],[1625,738,23,24],[1665,730,20,21],[1705,729,17,17],[1740,735,13,13],[1762,744,9,9]]],
 green=[[1788,858,12,14,.4],[1794,868,9,9,0]],bk=[[[1628,990,2.6,2.6,0]],[[1662,979,2.6,2.6,0]],[[1690,989,2.4,2.4,0]],[[1652,749,9,3.8,-.1],[1640,752,6,3.4,-.2]]],
 tees=[[1450,903],[1464,902],[1462,872],[1478,842]],tips=[1430,886]),
]
SETS=['obsidian','basalt','pumice','ash']
# where auto-aim plays to (name, x, y, 1 = the bold line), and what each hole is about
TG={1:[('The wide side',430,346),('Across the bay',386,424,1)],2:[('Past the first two',612,386),('Right of the holes',566,388),('Short of the first',545,464)],3:[('Beside the river',768,862),('Over the step',936,822),('Into the split',712,858)],4:[],
 5:[('The first raft',1755,553),('The second raft',1840,602,1)],6:[('The near horn',1808,1218),('Round the ledge',1722,1375),('Further round',1672,1376),('Into the bend',1791,1314)],7:[('Round the end',1326,1098),('Over the wall',1296,1012,1),('Short of the end',1412,1086)],8:[],
 9:[('The low arm',1648,732),('The high arm',1668,987),('Out on the high arm',1728,969),('Out on the low arm',1744,736),('Onto the low arm',1590,750)]}
GO={6,9}   # the green is the bold target
TXT={1:('Round a bay of black sand','The beach','The beach is the bunker: black sand along the foot of the whole left side.','This is where the lava ran out into the sea and stopped, and the waves have been chewing a bay out of it ever since. Everyone crosses some of it. Play out to the right for plenty of grass, or cut across the water toward the green.'),
2:('Along the roof of a lava tube','None','No sand: the three openings do that job.','Some of the lava went underground. The tube swelled the ground into a long hump and its roof has fallen in three times, right down the middle. The hump sheds a wide shot off either shoulder.'),
3:('Up the split in the mountain','The inside of the bends','Pale ash washed up on the inside of the bends, where a river leaves it.','The crack that drained the lake, with the lava river still running down it. Drive in beside the river, then hit up and over a 15 metre step, with the river crossing right under it.'),
4:('Off the rim, into the cone','None','No sand: the red crater walls feed a near miss back down.','Off the rim of the caldera into the crater of a cinder cone, onto a green shaped like a ring. The middle is the vent. Where the flag is changes the whole hole, and from the wrong side you putt round the ring.'),
5:('Across the broken crust','A pocket on each raft','One small ash pocket at the edge of each raft. It can save you from the crack.','When the lake drained its hard crust broke up like ice on a pond and settled at odd angles. The fairway is three rafts with lava glowing in the cracks. Play to the first, or fly to the second, which leans toward the green.'),
6:('Round the ledge, or over the bay','The wall side','Long thin strips against the wall. They catch a drive that plays too safe.','The lake paused here for years and left a ledge halfway up the wall, and then a bite of the wall fell in. Go round the ledge in three, or straight over the hole in two. The 8th green is down there.'),
7:('Over the blade, or round its end','The safe side','Red cinder at the foot of the wall, for the drive that drifts toward the rock.','A sheet of harder rock stands across the hole, tall at one end and nothing at the other. This one is about height: the straighter you aim at the green, the taller the wall.'),
8:('Over the lava to the lavafall','None','No sand: the lava is enough.','The last of the lava still leaks out of the wall here and falls into the bay. A level shot over it to a green lit by the fall. You played over this green two holes ago.'),
9:('Two arms round the lake','Three pots or one','Three small pots in the middle of the high arm, one long bunker on the inside of the low one.','Two old lava banks hold what is left of the lake like a pair of tongs. The left arm is high and narrow, the right one low and wide, and both get thinner the further out you go. Go for the island in two from the middle of an arm, or walk out to the end of it first.')}
def L(p): return float(sum(np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(p,p[1:])))
for h in H:
    ln=h['line'];h['len']=L(ln);h['yds']=[]
    for t in h['tees']:
        p=[t]+ln[1:];h['yds'].append(round(L(p)/.9144))
    h['yd']=h['yds'][0];h['tipyd']=h['yd']+round(float(np.hypot(h['tips'][0]-h['tees'][0][0],h['tips'][1]-h['tees'][0][1]))/.9144)
if __name__=='__main__':
    json.dump(H,open('holes.json','w'))
    for h in H: print(h['n'],h['name'],h['par'],h['yds'],'tips',h['tipyd'],'bold',round(L(h['bold'])/.9144) if h['bold'] else '')
    print('par',sum(h['par'] for h in H),'yds',sum(h['yd'] for h in H))
