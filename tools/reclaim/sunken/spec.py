# The Reclaim, land first: nine holes. x east, y north, metres. Street level is about 0.
# fairway rows: x,y,left,right along play. zones: which surface (G ground, D deck)
import numpy as np, json
arc=lambda a,r=115.:(-200+r*np.cos(np.radians(a)),850+r*np.sin(np.radians(a)))
def ring(a0,a1,w):   # clockwise: inside of the loop is on the right
    A=np.linspace(a0,a1,len(w));return [(*arc(a),l,r) for a,(l,r) in zip(A,w)]
H=[
dict(n=1,name='The Avenue',par=4,line=[(96,890),(335,858),(478,862)],bold=[(96,890),(335,921),(478,862)],
 fw=[[(200,860,8,9),(232,859,13,14),(280,858,12,14),(335,858,12,13),(362,860,17,16),(395,862,18,17),(430,861,14,14),(458,861,10,10)],
     [(200,915,9,9),(235,918,17,17),(285,921,22,21),(335,921,22,21),(375,917,20,20),(408,906,14,14),(428,893,9,9)]],
 green=[(478,862,14,12,.2),(486,869,9,8,0)],
 bk=[[(356,884,2.6,8,1.5),(384,883,2.4,7,1.5)],[(459,848,5,3.2,.3),(467,845,3.6,2.8,.3)]],
 tees=[(96,890),(128,866),(152,868),(178,866)]),
dict(n=2,name='The Corner',par=4,line=[(530,862),(757,860),(765,706)],bold=[(530,862),(765,706)],
 fw=[[(612,862,10,10),(645,862,17,17),(690,862,20,19),(730,858,22,20),(758,842,23,21),(767,812,19,20),(767,780,16,17),(766,750,14,15),(766,728,11,11)]],
 green=[(765,706,14,13,0),(759,698,9,8,0)],
 bk=[[(747,722,3.2,6,0),(746,711,2.6,4,0)],[(741,812,3,7,0)]],
 tees=[(530,862),(538,850),(604,868),(640,846)]),
dict(n=3,name='The Station',par=3,line=[(836,752),(958,818)],bold=None,fw=[[(938,807,9,9),(948,812,13,13),(960,819,14,14)]],
 green=[(960,819,13,12,.5),(967,826,9,8,0)],bk=[[(951,833,3,6,-.9)]],
 tees=[(836,752),(882,717),(909,732),(940,749)]),
dict(n=4,name='The Long Fall',par=5,line=[(1056,872),(1006,650),(983,552),(977,452),(925,378)],bold=[(1056,872),(996,610),(925,378)],
 fw=[[(1040,800,10,10),(1034,772,16,17),(1027,740,17,17),(1019,712,17,17),(1005,650,18,18),(990,590,18,18),(983,552,18,18),(980,505,18,18),(977,455,17,17),(969,432,17,17),(954,412,16,16),(940,396,12,12)]],
 green=[(925,378,14,12,.8),(918,370,9,8,0)],
 bk='wells',tees=[(1056,872),(1050,846),(1044,826),(1052,790)]),
dict(n=5,name='The Heap',par=4,line=[(880,285),(690,266),(548,302)],bold=None,
 fw=[[(800,276,9,9),(770,272,14,14),(735,267,17,17),(690,265,17,17),(655,271,16,16),(622,283,15,15),(592,293,13,13),(570,299,10,10)]],
 green=[(548,303,14,12,.1),(541,309,9,8,0)],
 bk=[[(742,240,8,3.4,.15),(728,238,4,3,.1)],[(662,298,8,3.4,-.35),(649,302,4,3,-.3)],[(586,270,7,3.4,-.4),(597,266,4,3,-.3)]],
 tees=[(880,285),(866,276),(842,284),(824,268)]),
dict(n=6,name='Rooftops',par=4,line=[(516,262),(290,281),(150,164)],bold=[(516,262),(338,202),(150,164)],
 fw=[[(425,294,9,9),(395,293,16,17),(360,292,18,18),(330,287,15,13),(300,282,12,10),(270,281,12,10),(240,287,17,15),(205,289,17,16),(165,280,15,15),(130,262,13,13),(113,236,11,11),(114,212,10,10),(118,194,8,8)],
     [(382,216,9,9),(366,211,20,20),(338,202,21,21),(310,193,21,21),(292,187,11,11)],
     [(269,150,10,10),(259,147,17,17),(240,141,17,17),(225,136,10,10)]],
 green=[(150,164,15,13,.3),(158,157,9,8,0)],bk=[[(301,208,4,3.4,.3),(305,177,3.6,3.4,.3)],[(140,184,5,3.0,.2),(149,186,3.2,2.6,.2)]],
 tees=[(516,262),(500,268),(455,292),(436,300)]),
dict(n=7,name='The Gap',par=3,line=[(60,556),(60,722)],bold=None,fw=[],green=[(60,722,14,17,0),(63,711,11,8,0)],bk=[],
 tees=[(60,556),(112,604),(-44,748),(-18,752)]),
dict(n=8,name='The Loop',par=4,line=[arc(-75),arc(-110),arc(-145),arc(-180),arc(-215),arc(-245),arc(-265)],bold=[arc(-75),arc(-265)],
 fw=[ring(-108,-258,[(8,8),(13,13),(23,16),(26,18),(25,19),(22,19),(20,18),(18,17),(16,16),(14,14),(11,11)])],
 green=[(*arc(-266),15,13,.1),(-218,971,9,8,0)],
 bk=[[(*arc(-196,92),3.2,10,.28)],[(*arc(-222,91),3,8,.73)],[(*arc(-247,91),2.8,7,1.17)]],
 tees=[arc(-75),arc(-79,122),arc(-92,124),arc(-104,122)]),
dict(n=9,name='The Old Ground',par=5,line=[(-150,1070),(130,1088),(352,1089)],bold=None,
 fw=[[(-2,1078,9,9),(25,1080,17,17),(70,1084,20,21),(115,1087,22,23),(155,1088,22,22),(182,1088,17,18),(196,1088,11,11)],
     [(174,1076,8,8),(194,1052,8,8),(214,1036,8,8),(238,1035,8,8),(254,1047,9,9)],
     [(246,1040,8,8),(258,1056,13,11),(268,1074,17,18),(284,1086,19,19),(305,1088,17,17),(328,1089,13,13)]],
 green=[(352,1089,16,14,0),(362,1098,10,9,0)],bk=[[(333,1104,3.6,6,.3),(336,1113,3,4,.2)],[(334,1072,3.4,5,-.3)],[(172,1067,8,4,.3),(184,1072,4.4,3.4,.3)]],
 tees=[(-150,1070),(-117,1068),(-105,1064),(-93,1071)])]
for h in H:
    if h['bk']=='wells':
        h['bk']=[];h['wells']=[(1011.5,655,5,5),(1003,634,5,5),(989.5,600,5,5),(973,520,5,5),(988,488,5,5),(971,470,5,5)]
    L=h['line'];g=np.array(L[-1],float);u=g-np.array(L[-2],float);u/=np.hypot(*u);h['gd']=u.tolist()
    tot=lambda P:float(sum(np.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]) for i in range(len(P)-1)))
    h['yds']=[]
    for i,t in enumerate(h['tees']):
        if h['n']==8: h['yds'].append(round(np.radians([190,186,173,161][i])*115/.9144))
        elif h['n']==7: h['yds'].append(round(tot([t,L[-1]])/.9144))
        else: h['yds'].append(round(tot([t]+[tuple(p) for p in L[1:]])/.9144))
    h['yd']=h['yds'][0]
    h['byd']=round(tot(h['bold'])/.9144) if h['bold'] else None
    B=lambda a,b:float(np.arctan2(b[1]-a[1],b[0]-a[0]));aim=(h['bold'] or L)[1];h['tb']=[B(t,L[1]) for t in h['tees']];h['tb'][0]=B(L[0],L[-1] if h['n']==2 else L[1])
    if h['n']==8: h['line']=[tuple(arc(a)) for a in np.linspace(-75,-265,24)]
# the tips tee (Skyline): planned, switched off. Each stands on ground or a deck that is already there; [x, y, pad height]
TIPS={1:(64,891,0),2:(515,852,0),3:(822,745,0),4:(1069,879,0),5:(902,303,0),6:(545,272,.8),7:(60,538,0),8:(-147,733,.5),9:(-182,1066,0)}
# where auto-aim plays to, and what the hole is about
TG={1:[('High road',338,858),('Low road',338,921,1)],2:[('The corner',752,856)],3:[],4:[('The near end',1016,700),('On the tower',1000,632),('At the bend',977,470),('Go for it',0,0,2)],
 5:[('Up the spine',664,267),('Past the tower',612,285)],6:[('The quay',246,286),('First roof',308,193,1),('The near quay',368,291)],7:[],8:[('Round the ramp',*arc(-196,116)),('Further round',*arc(-222,116)),('Into the bend',*arc(-150,117))],9:[('The billboard',118,1087),('At the creek',170,1088)]}
GO={2,4,8,9}   # the green is the bold target
TXT={1:('Either side of the flatiron','The step-down','Two bunkers set into the face of the crack, past the building.','The avenue split down the middle and the left half dropped 7 metres. A flatiron building still stands on the crack with its nose at the tee, so you have to pick a side: the narrow high road, level with the green, or the wide low road and a shot back uphill.'),
2:('Down in a sunken street','The inside of the corner','One long bunker against the wall, then two more by the green for a drive that comes in from the street.','The subway fell in and took the street with it. Lay up to the square corner and turn right, or go straight at the green, under a skyscraper standing on its columns.'),
3:('The old station','The bail-out side','One long bunker beside the green, on the side you would bail out to.','A great station hall lost its roof and its floors are left as ledges. A short iron from the top of the end wall to a green on the old platform, 22 metres below.'),
4:('Across the river on a fallen skyscraper','The light wells','Six square light wells sunk into the side of the tower and filled with sand, left and right, so you aim between them. Four more stand beside the green.','The biggest tower in town fell across the gorge and stayed there. Drive onto it, dip through the sag where its back broke, then turn off the end to the green.'),
5:('Up the heap','The staircase','Three groups cut into the shoulders, each one higher than the last, so you can read the climb.','A tower came straight down and left a hill. Climb 33 metres up its spine to the green. A building is still buried in the right shoulder: stay left or in the middle.'),
6:('Quay or rooftops','A little too good','Two small bunkers at the far end of the first roof, for the shot that was a little too good.','A whole neighbourhood filled with water. The quay is dry all the way round, with a building leaning in on its right. Or hop across two rooftops to a green on a third.'),
7:('Over the broken bridge','None','No sand: the gap does the job.','The middle of the bridge fell in the river. Hit from one broken end to the other, 45 metres above the water. A lower deck catches a ball that comes up short.'),
8:('Round the old ramp','The staggered string','Three bunkers along the inside edge. Each one is a line you can choose to carry.','A looping highway ramp climbed round this hollow, and the hollow flooded. The fairway bends 190 degrees; every yard of water you dare to cross is a yard off your second shot.'),
9:('Off the overpass, past the billboard','The gates','Bunkers either side of the way into the stadium, so the run-up has to be straight.','A freeway overpass snapped in mid-air. Drive off the end of it between a tall building and a billboard, then go for a green in the old stadium over a creek that has broken open, or go round it.')}
if __name__=='__main__':
    for h in H: print(h['n'],h['name'],h['par'],h['yds'],h['byd'])
    print(sum(h['yd'] for h in H),sum(h['par'] for h in H))
    json.dump(H,open('holes.json','w'))
