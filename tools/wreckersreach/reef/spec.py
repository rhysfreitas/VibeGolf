# Wrecker's Reach, land first. x east, y north, metres; the sea is west, the lagoon east.
import numpy as np
def ax(o,to):
    o=np.array(o,float);u=np.array(to,float)-o;u/=np.hypot(*u);v=np.array([u[1],-u[0]])   # v = right of the line
    return (lambda s,t=0:tuple((o+u*s+v*t).round(2).tolist())),u,v
P={ # tee, pins
1:((150,190),(-132,450)),2:((-160,700),(-176,1196)),3:((-150,1232),(-14,1604)),4:((36,1628),(122,1752)),5:((166,1722),(216,1348)),
6:((240,1318),(264,1134)),7:((306,1150),(196,704)),8:((238,642),(-88,482)),9:((-186,352),(-6,-12))}
a3,u3,v3=ax(*P[3]);a4,u4,v4=ax(*P[4]);a6,u6,v6=ax(*P[6]);a8,u8,v8=ax(*P[8]);a9,u9,v9=ax(*P[9])
# the reef: strike and dip
SD=np.array([np.cos(np.radians(17)),np.sin(np.radians(17))]);DP=np.array([-SD[1],SD[0]])
RIBS=[772,838,905,1020,1108,1196]      # y where each lip crosses x=-190
ribc=[float(np.dot((-190,y),DP)) for y in RIBS]
# gaps in the ribs: (rib, strike position of the middle, half width)
sp=lambda x,y:float(np.dot((x,y),SD))
GAPS=[(k,sp(x,RIBS[k]+(x+190)*.3057),w) for k,x,w in ((0,-212,14),(1,-168,14),(2,-213,14),(3,-166,14),(4,-212,14))]
SHIPS=[(a3(166,-32),u3,106,37,5.0),(a3(270,27),u3,112,40,5.4),(a3(396,-3),u3,96,46,5.0)]    # centre, heading, length, beam, deck above the ground
CUT=[(330,470),(262,500),(190,522),(100,562),(0,622),(-90,652),(-200,640),(-420,600)]
PLUG=((121,551),np.array([.47,.883]),66.,17.)
# bunkers. pot: small, deep, turf-faced, the ground round it tipping in. blow: a scar the wind tore, ragged, with grass running in.
# board: straight sides cut into the harbour floor and lined with ship's timber, flush with the turf
A3=float(np.degrees(np.arctan2(u3[1],u3[0])));A6=float(np.degrees(np.arctan2(u6[1],u6[0])))
def _place(cx,cy,x,y,a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a));return [(float(cx+p*c-q*s),float(cy+p*s+q*c)) for p,q in zip(x,y)]
def pot(cx,cy,rx,ry,a,seed,bean=0.):
    g=np.random.default_rng(seed);t=np.linspace(0,2*np.pi,72,endpoint=False);f=g.uniform(0,6.28,4);b=g.choice([-1,1])*1.57+g.uniform(-.4,.4);w=(t-b+np.pi)%(2*np.pi)-np.pi
    r=1+.055*np.cos(2*t+f[0])+.05*np.cos(3*t+f[1])+.022*np.cos(5*t+f[2])-bean*np.exp(-(w/.62)**2);return dict(k='pot',p=_place(cx,cy,rx*r*np.cos(t),ry*r*np.sin(t),a))
def blow(cx,cy,L,W,a,seed,isles=(),open=None):
    g=np.random.default_rng(seed);t=np.linspace(0,2*np.pi,260,endpoint=False);r=np.ones_like(t)
    for n,m in((2,.08),(3,.10),(4,.07),(5,.07),(7,.055),(9,.045),(13,.035),(19,.025),(29,.016)): r+=m*g.uniform(.6,1.2)*np.cos(n*t+g.uniform(0,6.28))
    for _ in range(4):      # fingers of grass
        b=g.uniform(0,6.28);w=(t-b+np.pi)%(2*np.pi)-np.pi;r-=g.uniform(.16,.34)*np.exp(-(w/g.uniform(.07,.13))**2)
    x=L/2*r*np.cos(t);y=W/2*r*np.sin(t)*(1+.22*np.cos(t));return dict(k='blow',p=_place(cx,cy,x,y,a),isles=_place(cx,cy,[i[0] for i in isles],[i[1] for i in isles],a))
def board(p): return dict(k='board',p=[tuple(map(float,q)) for q in p])
H=[
dict(n=1,name='The Breach',par=4,line=[P[1][0],(12,300),P[1][1]],bold=None,safe=None,tees=[P[1][0],(132,204),(110,216),(84,240)],
 w=[(94,12,14),(112,22,26),(135,25,28),(160,21,21),(178,19,19),(200,22,22),(235,30,31),(275,34,33),(320,30,24),(352,24,16)],
 bk=[blow(9,364,50,17,142,1,[(-7,1),(10,-2)],open=-90),pot(-107,410,6.4,4.6,118,2,.24)]),
dict(n=2,name='The Reef',par=5,line=[P[2][0],(-196,942),P[2][1]],bold=None,safe=None,tees=[P[2][0],(-150,722),(-146,744),(-160,764)],strand=True,
 w=[(96,22,26),(125,32,30),(180,36,38),(260,36,44),(340,36,42),(420,34,36),(462,28,26)],bk=[]),
dict(n=3,name='The Fleet',par=4,line=[P[3][0],a3(166,-32),a3(270,27),P[3][1]],bold=[P[3][0],a3(270,27),P[3][1]],safe=None,tees=[P[3][0],a3(24,8),a3(48,-8),a3(78,4)],
 polys=[[a3(100,2),a3(96,24),a3(130,36),a3(180,30),a3(204,6),a3(218,-6),a3(250,-10),a3(300,-14),a3(330,-4),a3(348,24),a3(368,36),a3(384,34),a3(366,10),a3(340,-24),a3(300,-38),a3(252,-40),a3(222,-30),a3(212,-14),a3(170,-6),a3(130,-6)]],
 bk=[blow(*a3(165,36),46,14,A3,3,[(6,1)]),blow(*a3(252,-45),38,12,A3,4,[]),pot(*a3(334,8),4.4,6.6,A3,5,.2)]),
dict(n=4,name='The Dell',par=3,line=list(P[4]),bold=None,safe=None,tees=[P[4][0],a4(17,6),a4(38,-5),a4(52,9)],w=None,polys=[[a4(120,-10),a4(118,8),a4(134,22),a4(156,24),a4(176,20),a4(190,4),a4(186,-14),a4(168,-22),a4(144,-20)]],bk=[]),
dict(n=5,name='The Chute',par=4,line=[P[5][0],(158,1590),(188,1460),P[5][1]],bold=None,safe=None,tees=[P[5][0],(172,1700),(158,1682),(170,1660)],
 w=[(92,14,16),(130,26,28),(175,30,30),(220,31,29),(262,27,29),(300,24,25),(340,20,20),(362,16,16)],
 bk=[blow(147,1537,30,17,75,6,[(5,-1)]),blow(208,1489,36,19,102,7,[(-7,1)]),blow(180,1428,22,13,20,8,[])]),
dict(n=6,name='The Slide',par=3,line=list(P[6]),bold=None,safe=None,tees=[P[6][0],a6(20,19),a6(34,20),a6(49,20)],w=None,
 polys=[[a6(58,-12),a6(56,13),a6(76,24),a6(104,30),a6(130,24),a6(156,20),a6(182,27),a6(206,18),a6(208,-10),a6(196,-22),a6(160,-18),a6(132,-28),a6(106,-31),a6(80,-20)]],bk=[blow(*a6(171,33),44,17,A6+8,9,[(-6,1)])]),
dict(n=7,name='The Graveyard',par=5,line=[P[7][0],(112,884),P[7][1]],bold=[P[7][0],(196,916),P[7][1]],safe=None,tees=[P[7][0],(292,1122),(278,1094),(262,1066)],
 polys=[[(236,1040),(256,1020),(246,980),(214,944),(196,908),(196,872),(206,836),(222,796),(232,756),(228,716),(206,716),(176,722),(158,760),(136,800),(104,836),(84,880),(92,926),(124,968),(170,1006),(206,1034)]],bk=[]),
dict(n=8,name='The Stopgap',par=4,line=[P[8][0],(94,482),P[8][1]],bold=[P[8][0],(2,540),P[8][1]],safe=None,tees=[P[8][0],(222,626),(204,610),(190,588)],
 polys=[[(128,492),(112,508),(84,516),(62,540),(38,566),(8,578),(-22,570),(-42,540),(-60,516),(-66,496),(-50,474),(-10,466),(40,460),(90,456),(124,466)]],
 bk=[pot(10,500,6.2,4.8,20,10,.22),pot(28,495,5.2,4.4,100,11,0)]),
dict(n=9,name='The Harbour',par=4,line=[P[9][0],a9(224,8),P[9][1]],bold=None,safe=None,tees=[P[9][0],a9(20,-6),a9(42,6),a9(66,-4)],
 polys=[[a9(98,-12),a9(100,16),a9(130,30),a9(180,34),a9(183,30),a9(183,-4),a9(212,-4),a9(214,38),a9(250,44),a9(300,40),a9(340,30),a9(384,24),a9(396,16),a9(396,-18),a9(372,-34),a9(330,-46),a9(270,-50),a9(222,-46),a9(206,-34),a9(180,-36),a9(140,-30)]],
 bk=[board([a9(262,-16),a9(272,-4),a9(292,-2),a9(304,-12),a9(292,-22),a9(274,-24)])]),
]
# ---- greens. Each in its own frame: S along the approach, T right of it, from the pin. f(S,T) is the shape on top of the level.
from scipy.interpolate import splprep,splev
from shapely.geometry import Polygon
def loop(p,n=140): p=np.array(p,float);p=np.r_[p,p[:1]];t,_=splprep(p.T,s=0,per=True);return np.array(splev(np.linspace(0,1,n,endpoint=False),t)).T
def fr(k,frm=None,at=None):
    h=H[k-1];p=np.array(at if at else h['line'][-1],float);a=np.array(frm if frm else h['line'][-2],float);u=(p-a)/np.hypot(*(p-a));v=np.array([u[1],-u[0]]);ang=float(np.degrees(np.arctan2(u[1],u[0])))
    return dict(o=p,u=u,v=v,a=ang,to=lambda S,T:tuple((p+u*S+v*T).tolist()))
s1=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
G_=lambda x,w:np.exp(-(x/w)**2)
FR={1:fr(1,at=(-110,468)),2:fr(2),3:fr(3),4:fr(4),5:fr(5),6:fr(6),7:fr(7),9:fr(9)}
L_=lambda k,p,m=1.:[FR[k]['to'](q[0]*m,q[1]*m) for q in p]
def cut(k,out,*holes):
    g=Polygon(out).buffer(0)
    for b in holes: g=g.difference(Polygon(b['p']).buffer(1.4))
    g=max(g.geoms,key=lambda x:x.area) if g.geom_type!='Polygon' else g
    return list(g.buffer(-1.6).buffer(3.2).buffer(-1.6).exterior.coords)[:-1]
def P_(k,S,T,rx,ry,a,sd,bean=0.): return pot(*FR[k]['to'](S,T),rx,ry,FR[k]['a']+a,sd,bean)
GB={};GREENS={};GF={}
# 1 and 8: one long green, two halves, a pot bitten into the waist, a ridge between
ws=np.array([-150.,440.]);we=np.array([-70.,492.]);wu=(we-ws)/np.hypot(*(we-ws));wv=np.array([wu[1],-wu[0]]);wp=lambda a,b:tuple((ws+wu*a+wv*b).tolist())
waist=pot(*wp(49,15),5.6,4.6,20,41,.2)
GREENS[1]=cut(1,loop([wp(*q) for q in((-6,-4),(2,-17),(18,-21),(34,-16),(48,-9),(62,-13),(78,-19),(94,-14),(100,0),(94,13),(80,18),(66,14),(52,12),(38,15),(22,19),(6,14))]),waist)
GF[1]=lambda X,Y:(lambda a,b:.55*G_(a-49,7.5)*(.6+.4*s1(14,-8,b))+.42*s1(16,9,a)*s1(-2,-9,b)-.17*G_(a-80,12)*G_(b-3,11)+.011*(b*-1)+.25*s1(88,95,a))((X-ws[0])*wu[0]+(Y-ws[1])*wu[1],(X-ws[0])*wv[0]+(Y-ws[1])*wv[1])
GB[1]=[waist];GB[8]=[pot(*wp(101,15.5),5.0,4.0,60,42,.2),pot(*wp(88,22.5),4.2,3.6,10,43,0)]
# 2: long, narrow, turned; the last ledge of the reef lies buried under it as a step
GREENS[2]=list(map(tuple,loop(L_(2,[(-21,-15),(-24,-6),(-16,2),(-4,9),(8,16),(20,21),(28,16),(27,5),(16,-4),(5,-11),(-8,-17)]))))
GF[2]=lambda S,T:.62*s1(3.5,7.5,S-.30*T)+.017*S-.010*T-.22*G_(S+13,7)*G_(T+5,7)
GB[2]=[]
# 3: fills the bow of the ship and narrows to a point; a hatch in the deck, open to the hold
GREENS[3]=list(map(tuple,loop([a3(*q) for q in((380,-17),(379,-6),(382,6),(381,15),(394,17),(410,14),(424,9),(435,1),(436,-4),(426,-12),(410,-18),(394,-20))])))
GF[3]=lambda S,T:.55*s1(9,13,S)+.24*G_(T+1,4.5)*s1(9,2,S)+.013*S
GB[3]=[board([a3(369,2),a3(378,2),a3(378,14),a3(369,14)])]
# 4: a bean-shaped bowl behind the dune
GREENS[4]=list(map(tuple,loop(L_(4,[(-9,-24),(-14,-14),(-8,-4),(-7,5),(-12,15),(-6,25),(6,25),(13,14),(13,0),(12,-14),(4,-25)],.88))))
GF[4]=lambda S,T:.0125*S+.30*G_(T-13,5)*G_(S-2,12)-.18*G_(T+13,8)+.020*np.clip(np.abs(T)-15,0,12)
GB[4]=[]
H[3]['polys']=[list(Polygon(GREENS[4]).buffer(15).exterior.coords)]+H[3]['polys']      # short grass all over the banks, or they hold the ball
# 5: small and crowned, on the skyline, a false front, a blowout eating its left side
b5=blow(*FR[5]['to'](-3,-18.5),27,14,FR[5]['a']+8,51,[])
GREENS[5]=cut(5,loop(L_(5,[(-17,-6),(-17,5),(-8,10),(4,11),(13,7),(15,-2),(10,-10),(0,-11),(-9,-10)])),b5)
GF[5]=lambda S,T:-.00125*((S-1)**2+(T-0)**2*1.25)-.9*s1(-9.5,-18,S)+.010*S
GB[5]=[b5]
# 6: falls away from you, front right to back left; three pots along the low side
GREENS[6]=list(map(tuple,loop(L_(6,[(-24,17),(-26,7),(-17,-2),(-5,-9),(6,-16),(14,-17),(17,-8),(12,2),(3,11),(-10,19)],.86))))
GF[6]=lambda S,T:-.024*(S*.72-T*.69)+.26*G_(S*.69+T*.72-1,4)*s1(-4,-14,S*.72-T*.69)
GB[6]=[P_(6,-16,-12.5,4.6,3.6,40,61,.2),P_(6,-6,-18.5,4.2,3.4,30,62,0),P_(6,4.5,-24.8,4.6,3.8,30,63,.2)]
# 7: the smallest, ringed by pots, one cut into its front
m7=P_(7,-11.6,-1,5.0,4.2,90,71,.18)
GREENS[7]=cut(7,loop(L_(7,[(-13,-12),(-14,0),(-13,11),(-3,14),(8,11),(12,0),(8,-11),(-3,-14)],.86)),m7)
GF[7]=lambda S,T:.018*S+.30*G_(T-8,3.6)*s1(5,-6,S)-.16*G_(T+8,5)+.18*s1(5,10,S)
GB[7]=[m7,P_(7,-2,17.8,4.4,3.6,10,72,.2),P_(7,8.6,-15,4.6,3.6,-30,73,0),P_(7,-8,-16.8,3.8,3.4,0,74,0),P_(7,16,5,5.4,3.4,80,75,.22)]
# 9: an L round a timbered pit; the edge of an old quay runs through it
c9=board([FR[9]['to'](*q) for q in((-19,8),(-19,24),(-5,24),(-5,8))])
GREENS[9]=[FR[9]['to'](*q) for q in Polygon([(-28,-15),(-28,4.5),(-2.5,4.5),(-2.5,25),(14,25),(14,-15)]).buffer(-4).buffer(7).buffer(-3).exterior.coords[:-1]]
GF[9]=lambda S,T:.52*s1(6,9.5,T)+.017*S-.008*T-.20*G_(S+15,8)*G_(T+9,8)
GB[9]=[c9]
GREENS[8]=GREENS[1]
LV={1:7.6,2:7.0,3:7.3+5.05,4:7.7,5:39.9,6:7.5,7:6.8,9:6.5}
for k_,b_ in GB.items(): H[k_-1]['bk']=H[k_-1]['bk']+b_
YD=.9144
seg=lambda P:float(sum(np.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]) for i in range(len(P)-1)))
# the tips (Man-of-War): hole: (metres behind the back tee, right of the line, height of its ground). Levelled in the land; in the data, switched off
TP={1:(-40,2,10.),2:(-14,29,20.),3:(-30,25,11.5),4:(-24,8,15.),5:(-22,-4,16.),6:(-11,0,42.8),7:(-13,6,11.5),8:(-30,30,13.),9:(-30,4,11.)}
TIPS={}
for h in H:
    _t=np.array(h['tees'][0],float);_b=np.array((h['bold'] or h['line'])[1],float);_u=(_b-_t)/np.hypot(*(_b-_t));_s,_r,_z=TP[h['n']];TIPS[h['n']]=(*(_t+_u*_s+np.array([_u[1],-_u[0]])*_r).round(1).tolist(),_z)
def ribbon(line,w):
    L=np.array(line,float);d=np.r_[0,np.cumsum(np.hypot(*np.diff(L,axis=0).T))];q=lambda s:np.array([np.interp(s,d,L[:,0]),np.interp(s,d,L[:,1])]);A=[];B=[]
    for s,l,r in w: a=q(max(s-14,0));b=q(min(s+14,d[-1]));u=(b-a)/np.hypot(*(b-a));v=np.array([u[1],-u[0]]);A.append(q(s)-v*l);B.append(q(s)+v*r)
    return [tuple(p) for p in A+B[::-1]]
for h in H:
    h['pin']=h['line'][-1];h['green']=GREENS[h['n']];h['fw']=h.get('polys') or [ribbon(h['line'],h['w'])]
    h['yds']=[round(seg([t]+list(h['line'][1:]))/YD) for t in h['tees']];h['byd']=round(seg(h['bold'])/YD) if h['bold'] else None;h['tips']=round(seg([TIPS[h['n']][:2]]+list(h['line'][1:]))/YD)
if __name__=='__main__':
    for h in H: print(h['n'],h['name'],h['par'],h['yds'],'tips',h['tips'],'round',round(seg(h['line'])/YD),'direct',round(seg([h['tees'][0],h['pin']])/YD))
    print(sum(h['yds'][0] for h in H),sum(h['tips'] for h in H),sum(h['par'] for h in H))
