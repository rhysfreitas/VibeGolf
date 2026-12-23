# The golf, laid into the land. x east, y north, metres; low water = 0, high water = 2.4.
import numpy as np, json
yd=lambda m:m/.9144
H=[
dict(n=1,name='The Nail',par=3,line=[(256,410),(157,342)],bold=None,fw=[],green=[(157,342,13.5,12,.4),(152,337,9,9,0)],gz=21.3,gt=.02,
 tees=[(256,410,28),(259,394,26.6),(247,381,24.4),(243,368,22.6),(276,424,28)],bk=[]),
dict(n=2,name='Two Shorelines',par=4,line=[(318,326),(533,322),(706,320)],bold=[(318,326),(584,261),(706,320)],
 fw=[[(396,268,10,10),(440,248,20,20),(495,232,26,24),(530,233,22,23),(560,250,17,18),(590,259,19,18),(620,262,18,16),(646,259,13,12),(667,262,8,8)],[(452,317,7,7),(485,319,14,12),(520,322,18,16),(550,324,20,17),(585,323,16,15),(615,322,13,13),(648,322,9,9)]],
 green=[(706,320,14,11,.1),(714,314,9,9,0)],gz=14.4,gt=.028,tees=[(318,326,23),(334,331,22.6),(404,318,14.8),(432,327,14.8),(288,366,25)],
 bk=[[(576.0,325.0,11.27,10.56,0),(566.1,330.6,7.04,6.34,0.4),(564.7,319.4,6.34,5.63,-0.3),(585.9,332.0,7.04,5.28,0),(587.3,318.7,6.34,5.63,0),(575.3,333.5,7.75,4.23,0)]]),
dict(n=3,name='The Serpent',par=5,line=[(848,409),(1022,412),(1052,520),(1120,592),(1210,574),(1285,640)],bold=[(848,409),(1072,548),(1285,640)],
 fw=[[(920,393,10,10),(955,386,17,16),(995,392,20,18),(1030,418,20,18),(1046,460,18,17),(1048,505,20,19),(1066,552,21,20),(1100,586,20,19),(1140,594,18,17),(1180,582,17,16),(1215,574,16,16),(1245,590,15,15),(1268,618,11,11)]],
 green=[(1285,640,11,10,.9),(1291,647,8,7.5,0)],gz=4.6,gt=.025,tees=[(848,409,21),(863,394,20.4),(890,398,5),(940,372,4.2),(826,411,21.5)],
 bk=[[(1015,372,8,4.5,.5),(1026,380,6,4,.8),(1004,367,5,3.5,.2)],[(1092,612,4,7,1.1),(1104,618,6,4,.4)],[(1268,650,3.6,6,.5)],[(1236,560,6,3.6,.9),(1243,567,4,3,.9)]]),
dict(n=4,name='The Keyhole',par=4,line=[(1455,715),(1618,842),(1530,968)],bold=[(1455,715),(1530,968)],
 fw=[[(1530,752,10,10),(1562,776,18,17),(1594,806,23,20),(1618,842,24,20),(1620,878,20,18),(1602,908,16,16),(1580,930,11,11)],[(1512,902,11,11),(1518,930,14,14),(1524,950,12,12)]],
 green=[(1530,968,15,12,1.2),(1522,976,10,10,0)],gz=5.2,gt=.022,tees=[(1455,715,12),(1466,724,11.4),(1482,742,8),(1536,738,4.4),(1432,706,12)],
 bk=[[(1586,776,5,9,.7),(1577,768,4,6,.7),(1596,785,4,5,.6)],[(1548,944,7,4,-.8),(1556,951,5,4,-.6)],[(1500,972,4,7,0),(1503,960,3.4,4,0)]]),
dict(n=5,name='The Blue Hole',par=5,ring=(1590,1380,150),line=[],bold=[],fw=[],green=[(1601,1529.6,18,13.5,0),(1613,1531,12,11,0)],gz=4.8,gt=.02,
 tees=[(1571,1155,27),(1577,1169,26.4),(1590,1190,4.6),(1580,1212,4.2),(1568,1139,27)],bk=[]),
dict(n=6,name='The Roofless Cave',par=4,line=[(1262,1392),(1238,1200),(1088,1132)],bold=None,
 fw=[[(1257,1345,10,10),(1251,1300,16,16),(1244,1255,20,20),(1236,1213,21,21),(1212,1180,19,19),(1178,1162,16,16),(1145,1149,13,13),(1114,1140,9,9)]],
 green=[(1088,1132,13,11.5,.3),(1080,1127,9,9,0)],gz=50.4,gt=.03,tees=[(1262,1392,6.5),(1260,1372,8),(1257,1346,9.6),(1253,1310,13),(1262,1414,6)],
 bk=[[(1262,1262,3.6,7,.1),(1261,1251,3,4,0)],[(1213,1206,4.4,6,-.6),(1219,1214,3.4,4,-.6)],[(1160,1172,7,3.6,.4),(1169,1175,4,3,.4)],[(1112,1121,6,3.4,.4)]]),
dict(n=7,name='The Skylights',par=4,line=[(1075,1060),(868,1019),(716,1012)],bold=[(1075,1060),(832,940),(716,1012)],
 fw=[[(1014,1036,13,13),(970,1012,32,30),(925,993,43,42),(875,984,48,47),(825,980,43,50),(786,990,30,34),(752,1003,13,15)]],
 green=[(716,1012,15,12,.2),(708,1018,10,9,0)],gz=50.2,gt=.022,tees=[(1075,1060,66),(1070,1072,65),(1040,1062,57.5),(1000,1056,55),(1094,1064,66)],bk=[]),
dict(n=8,name='The Hidden Beach',par=3,line=[(739.5,1075),(632,1190)],bold=None,fw=[[(648,1174,6,6),(640,1183,10,10)]],green=[(632,1190,13.5,12,.5),(625,1186,9,9,0)],gz=3.8,gt=.03,
 tees=[(739.5,1075,51.5),(749,1091,51.3),(741,1150,50.5),(735,1166,50.2),(752,1061,53.5)],bk=[]),
dict(n=9,name='The Hong',par=4,line=[(560,1290),(507,1487),(322,1554)],bold=None,
 fw=[[(531,1375,10,10),(523,1412,19,17),(515,1450,25,21),(507,1487,27,22),(494,1517,21,18),(470,1534,12,12),(445,1537,11,11),(415,1541,13,13),(385,1545,13,13),(358,1549,10,10)]],
 green=[(322,1554,17,14,0),(312,1561,12,11,0)],gz=4.4,gt=.024,tees=[(560,1290,9),(555,1304,8.4),(546,1330,4.6),(533,1366,4.2),(571,1268,11)],
 bk=[[(486,1444,4,9,.2),(483,1457,4,6,.1),(488,1432,3.4,4,.2)],[(531,1503,4,6,.4)],[(344,1535,6,3.6,.2),(335,1532,4,3.4,0)]])]
# the ring's fairway and its lines: right (east) round, left (west) round, and over the hole
cx,cy,R=H[4]['ring'];a0=np.arctan2(1155-cy,1571-cx);P=lambda a,r=R:(cx+r*np.cos(a),cy+r*np.sin(a))
H[4]['fw']=[[(*P(a),16+2.2*np.sin(3*a+1),16+2.2*np.cos(2*a)) for a in np.linspace(0,2*np.pi,41)]]
gA=np.arctan2(1529.6-cy,1601-cx)
H[4]['line']=[(1571,1155)]+[P(a) for a in np.linspace(a0+.30,gA,15)]
H[4]['bold']=[(1571,1155),P(a0-1.62),(1601,1529.6)]
H[4]['bold2']=[(1571,1155),P(a0+1.62),(1601,1529.6)]
import numpy as _n
def rk(a,r,rx,ry,j=0): x,y=P(a,r);return (x,y,rx,ry,a+j)
H[4]['bk']=[[rk(a0-1.0,R-15,3.4,6),rk(a0-.93,R-15.5,3,4)],[rk(a0+1.0,R-15,3.4,6),rk(a0+1.07,R-15.5,3,4)],[rk(gA+.17,R+1,4,6),rk(gA+.25,R+3,3.4,4)],[rk(gA-.42,R+13,3.6,7),rk(gA-.48,R+14,3,4)]]
for h in H:     # sand big enough to matter, and never nearer than 2.8 m to a green
    nb=[]
    for b in h['bk']:
        c=np.array(b[0][:2],float);k=1.42;b=[(c[0]+(x-c[0])*k,c[1]+(y-c[1])*k,rx*k,ry*k,r) for x,y,rx,ry,r in b];g=np.array(h['green'][0][:2],float);gr=h['green'][0][2];v=c-g;d=np.hypot(*v)
        need=max(gr+3+max(min(q[2],q[3]) for q in b)*1.0-d,0) if d<45 else 0;s=v/d*need;nb.append([(x+s[0],y+s[1],rx,ry,r) for x,y,rx,ry,r in b])
    h['bk']=nb
for h in H:
    L=np.array(h['line'],float);h['len']=float(np.hypot(*np.diff(L,axis=0).T).sum());h['yd']=round(yd(h['len']))
    for k in('bold','bold2'):
        if h.get(k): B=np.array(h[k],float);h[k+'yd']=round(yd(np.hypot(*np.diff(B,axis=0).T).sum()))
    g=L[-1];a=L[-2] if h['n']!=5 else np.array((cx,cy));u=(g-a)/np.hypot(*(g-a));h['gd']=[float(u[0]),float(u[1])]
    rest=h['len']-np.hypot(*(L[1]-L[0]));h['ty']=[round(yd(np.hypot(L[1][0]-t[0],L[1][1]-t[1])+rest)) for t in h['tees']]
# ---------- what the game needs besides: the shots to aim at, what the sand does, the tide ----------
_t=lambda *q:[dict(name=a,at=b,**({'bold':True} if len(c) else {})) for a,b,*c in q]
TG={2:_t(('Short of the sand',(533,322)),('Along the cliff',(584,261),1),('The wide beach',(518,233))),
 3:_t(('The first bend',(1018,402)),('Between the bends',(1049,492)),('The second bend',(1072,555),1),('The third bend',(1232,582))),
 4:_t(('Round the wall',(1618,842))),
 5:_t(('Right of the hole',P(a0+1.55)),('Left of the hole',P(a0-1.55)),('Right, short',P(a0+.9)),('Left, short',P(a0-.9)),('Far side, right',P(a0+2.3)),('Far side, left',P(a0-2.3))),
 6:_t(('The turn',(1236,1213)),('The upper cave',(1150,1151))),
 7:_t(('The pocket',(906,1009)),('The southern rim',(832,940),1),('Past the shafts',(798,963))),
 9:_t(('The beach',(507,1487)),('The cave mouth',(474,1531)),('In the cave',(415,1541)))}
TG3HIGH=_t(('The first island',(1004,394)),('The second island',(1070,552),1),('The third island',(1222,576)))
IDEA={1:('No sand','The sea has eaten the rock away under the green. There is nowhere to put a bunker, and nowhere to miss.'),
 2:('The great divide','One bunker cuts the upper fairway in two, from the cliff to the edge. Stay up top and you lay up short of it, with about 185 yards left. Go down to the right and push a drive along the foot of the cliff, and you can have 140 to 150.'),
 3:('Outside the bends','A bunker on the outside of each bend of the sandbar, for the drive that cuts a bay and runs through.'),
 4:('The string','Bunkers on a slant along the inside of the way round. The straighter you cut it, the more of them you carry.'),
 5:('The lip','The bunkers sit on the lip of the blue hole. A ball drifting toward the deep stops in sand first.'),
 6:('The staircase','A bunker at every step of the climb, first one side, then the other.'),
 7:('Only by the green','Three shafts drop through the island to the sea, so there is no sand until the green: one long bunker on its right, and a pot in front.'),
 8:('The beach itself','The whole floor of the sinkhole is sand. It plays, so a miss is a splash shot off the beach.'),
 9:('The long one','One long bunker down the left of the drive, on the side that opens the cave.')}
for h in H: h['targets']=TG.get(h['n'],[]);h['idea']=IDEA[h['n']];h['goGreen']=h['n']==4
SETS=['marlin','manta','turtle','clownfish']
if __name__=='__main__':
    for h in H: print(h['n'],h['name'],h['par'],h['yd'],h.get('boldyd'),h['ty'])
    print('par',sum(h['par'] for h in H),'yds',sum(h['yd'] for h in H))
