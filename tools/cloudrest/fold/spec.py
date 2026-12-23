# Cloudrest, land first. x east, y north, metres; the river's surface is z = 0, the sea of cloud lies at -22.
import numpy as np
YD=.9144
def spline(P,n=10,closed=True):
    P=np.array(P,float);N=len(P);o=[]
    for i in range(N if closed else N-1):
        g=lambda k:P[(i+k)%N] if closed else P[min(max(i+k,0),N-1)]
        a,b,c,d=g(-1),g(0),g(1),g(2)
        for t in np.arange(n)/n: o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    if not closed: o.append(P[-1])
    return np.array(o)
RB=[(-330,1),(-40,-1),(250,1),(540,-1)]
# ---- the ribbon: one bed of stone folded back and forth. limbs A B C D E, hinges alternately south and north
X_={'A':-640,'B':-330,'C':-40,'D':250,'E':540};SG={'A':-1,'B':1,'C':-1,'D':1,'E':-1}
def limb(k,y): return X_[k]+SG[k]*55*np.asarray(y,float)/500
def ribbon_line():
    P=[(-760,1500),(-745,1000),(limb('A',600),600)]
    P+=[(limb('A',y),y) for y in(400,200,0,-200,-400,-500)]+[(-575,-575),(-535,-632),(-485,-652),(-435,-632),(-396,-575)]
    P+=[(limb('B',y),y) for y in(-500,-400,-200,0,200,400,480)]+[(-272,545),(-245,602),(-187,630),(-128,602),(-100,545)]
    P+=[(limb('C',y),y) for y in(480,400,200,0,-200,-400,-500)]+[(20,-560),(50,-622),(106,-650),(162,-622),(192,-560)]
    P+=[(limb('D',y),y) for y in(-500,-400,-200,0,200,400,500)]+[(312,565),(342,622),(396,648),(450,622),(480,565)]
    P+=[(limb('E',y),y) for y in(500,400,200,0,-200,-400,-600)]+[(622,-900),(700,-1500)]
    return P
RIVER=[(-1000,40),(-820,-14),(-700,8),(-620,-6),(-540,-34),(-440,-38),(-350,-24),(-290,-20),(-235,-8),(-175,22),(-110,34),(-45,24),(10,30),(70,36),(130,16),(190,-10),(250,-16),(330,-26),(420,-30),(490,-26),(540,-20)]
RIV_R=[(540,-20),(566,-26),(592,-27),(640,-24)];RIV_L=[(540,-20),(556,4),(575,27),(600,33),(640,34)]
LIPX=626.
def ax(o,to):
    o=np.array(o,float);u=np.array(to,float)-o;u/=np.hypot(*u);v=np.array([u[1],-u[0]])
    return lambda s,t=0:tuple((o+u*s+v*t).round(2).tolist())
# ---- outlines
def _pl(c,x,y,a): k,s=np.cos(np.radians(a)),np.sin(np.radians(a));return [(float(c[0]+p*k-q*s),float(c[1]+p*s+q*k)) for p,q in zip(x,y)]
def scar(c,L,W,a,seed,isles=(),k='scar',fing=4,sk=.22):   # sand the land let go: ragged, bays and capes, fingers of grass
    g=np.random.default_rng(seed);t=np.linspace(0,2*np.pi,260,endpoint=False);r=np.ones_like(t)
    for n,m in((2,.10),(3,.13),(4,.10),(5,.07),(7,.045),(9,.03),(13,.018)): r+=m*g.uniform(.6,1.2)*np.cos(n*t+g.uniform(0,6.28))
    for _ in range(fing): b=g.uniform(0,6.28);w=(t-b+np.pi)%(2*np.pi)-np.pi;r-=g.uniform(.18,.36)*np.exp(-(w/g.uniform(.09,.16))**2)
    x=L/2*r*np.cos(t);y=W/2*r*np.sin(t)*(1+sk*np.cos(t));return dict(k=k,p=_pl(c,x,y,a),isles=_pl(c,[i[0] for i in isles],[i[1] for i in isles],a))
def pot(c,rx,ry,a,seed): return dict(scar(c,2*rx,2*ry,a,seed,(),'pot',1),k='pot')
def poly(k,p,isles=()): return dict(k=k,p=[tuple(map(float,q)) for q in p],isles=list(isles))
RT=lambda x,y:(-672.-x,-20.-y)      # the vault was drawn in the next bend north; this turns it to the bend it stands in now
NO={1:1,3:2,4:3,5:4,6:5,7:6,2:7,8:8,9:9}    # working number -> hole number
# the tips tee of each hole (by working number) and its height: in the data on every hole, switched off in the game
TIPS={1:(-421,523),2:(-464.5,-277),3:(52,633),4:(549,570),5:(395,361),6:(235.5,-119),7:(-186,-56.5),8:(-556,7),9:(39,-83)}
# ---- the holes. line: usual way. w: (distance along the line, half width left, right)
H=[
dict(n=1,name='The Pass',par=4,line=[(-412,502),(-322,302),(-168,212)],tees=[(-412,502),(-404,484),(-396,458),(-386,428)],
 w=[(96,18,16),(118,26,26),(150,31,31),(185,31,34),(215,28,36),(245,26,33),(285,27,28),(325,30,24),(352,20,18)],
 bk=[scar((-303,324),38,18,-66,3,[(-6,2)]),scar((-190,236),25,12,20,5),scar((-166,184),20,13,-30,9)]),
dict(n=2,name='The Vault',par=3,line=[RT(-196,278),RT(-184,476)],tees=[RT(-196,278),RT(-186,296),RT(-202,316),RT(-190,346)],w=None,
 polys=[[RT(*q) for q in [(-206,428),(-222,440),(-226,462),(-214,452),(-196,440),(-172,440),(-156,452),(-146,464),(-142,446),(-156,430),(-180,424)]]],
 bk=[scar(RT(-187,452),27,14,182,11,[],'mouth',3),scar(RT(-138,478),18,9,250,14)]),
dict(n=3,name='The Mirrors',par=5,line=[(62,614),(168,398),(62,232),(126,92)],tees=[(62,614),(82,562),(98,532),(112,500)],
 w=[(140, 20, 20), (168, 30, 27), (208, 35, 30), (253, 33, 33), (288, 24, 30), (323, 21, 26), (368, 30, 27), (413, 36, 30), (448, 31, 30), (488, 24, 26), (528, 26, 28), (556, 22, 24)],
 bk=[scar((183,364),46,12,-60,21,(),'paddy',2),scar((64,176),50,11,8,24,(),'paddy',2),scar((92,92),24,11,72,26,(),'paddy',2),scar((166,104),17,9,60,27,(),'paddy',1)]),
dict(n=4,name='The Curtains',par=4,line=[(552,548),(614,336),(589,152)],tees=[(552,548),(556,528),(562,502),(570,474)],
 w=[(84,18,16),(110,24,22),(150,26,28),(200,27,30),(235,26,31),(280,25,27),(320,24,25),(360,20,24),(388,17,20)],
 bk=[dict(scar((631,297),92,10,-87,31,(),'scar',3),lo=67.2),scar((615,243),28,12,-104,33),scar((566,196),19,12,30,35),scar((612,140),24,10,-80,37)]),
dict(n=5,name='The Lip',par=4,line=[(406,338),(430,62),(592,3)],tees=[(406,338),(397,308),(408,268),(400,236)],
 w=[(116,20,20),(145,29,29),(190,33,32),(235,35,34),(270,34,48),(303,30,38),(343,27,25),(383,22,19),(413,20,14)],
 bk=[scar((388,74),58,19,-62,41,[(6,-2)],'bar',4),scar((440,21),46,12,-20,42,(),'bar',3),scar((615,13),36,7,-86,45,(),'scar',3),scar((557,19),18,8,40,46,(),'bar',2)]),
dict(n=6,name='The Wafer',par=3,line=[(234,-142),(217,-287)],tees=[(234,-142),(233,-155),(231,-168),(229,-181)],w=None,polys=[],bk=[]),
dict(n=7,name='The Parting',par=4,line=[(-186,-66),(-186,-388)],tees=[(-186,-66),(-187,-86),(-185,-108),(-187,-132)],w=None,bold=[(-186,-66),(-186,-388)],
 routes=[[(-186,-66),(-108,-262),(-186,-388)],[(-186,-66),(-262,-274),(-186,-388)]],
 polys=[[(-178,-148),(-196,-148),(-198,-200),(-195,-260),(-199,-310),(-196,-352),(-176,-352),(-173,-310),(-178,-260),(-174,-200)],
  [(-130,-170),(-96,-166),(-82,-200),(-78,-250),(-84,-300),(-102,-338),(-128,-362),(-160,-374),(-166,-362),(-146,-336),(-136,-300),(-142,-260),(-138,-210)],
  [(-240,-190),(-268,-186),(-286,-214),(-292,-262),(-288,-306),(-266,-340),(-238,-364),(-212,-374),(-206,-362),(-226,-334),(-238,-300),(-234,-250)]],
 bk=[scar((-148,-318),30,16,60,51),scar((-219,-312),24,17,110,52),scar((-101,-316),17,11,20,53),scar((-284,-300),21,11,80,54),pot((-168,-362),4.6,3.8,20,55),pot((-206,-358),5.4,4.0,70,56),scar((-219,-398),18,9,110,57)]),
dict(n=8,name='The Gates',par=5,line=[(-534,4),(-300,8),(-60,-14),(44,-22)],tees=[(-534,4),(-518,14),(-498,6),(-470,16)],
 polys=[[(-440,-10),(-446,16),(-430,36),(-395,42),(-352,32),(-318,36),(-286,47),(-250,56),(-214,66),(-186,54),(-198,36),(-218,16),(-240,7),(-268,1),(-300,-3),(-340,-6),(-390,-18),(-424,-22)],
  [(-176,2),(-196,-10),(-214,-30),(-196,-44),(-160,-44),(-120,-34),(-84,-32),(-46,-32),(-14,-34),(6,-30),(10,-10),(-8,2),(-44,6),(-88,14),(-124,16),(-150,6)]],
 bk=[scar((-274,18),27,13,12,62,[(1,0)],'scar',3),scar((-50,-13),27,11,-6,63,[(-4,1)],'scar',3),scar((40,-46),36,15,8,65,[(5,0)]),scar((30,6),25,12,-24,66,(),'bar',2)]),
dict(n=9,name='The Raked Court',par=4,line=[(48,-102),(122,-286),(104,-446)],tees=[(48,-102),(58,-120),(52,-142),(66,-164)],
 w=[(94,16,18),(125,26,26),(165,29,27),(200,27,25),(235,23,24),(270,24,22),(300,21,20),(322,16,17)],
 bk=[scar((147.5,-317),38,12,-86,71),scar((97,-347),32,14,80,72),
  poly('rake',[(74,-424),(74,-476),(137,-476),(137,-462),(92,-462),(88,-424)]),poly('rake',[(122,-416),(139,-416),(139,-438),(124,-436)])]),
]
# greens: lobes (forward, right, half length, half width, turn) in the frame of the shot in, joined smoothly
G={1:dict(l=[(-9,-7,10,9,20),(3,2,11,9.5,-10),(8,12,8,8,0)],z=25.6),
2:dict(l=[(-7,-23,9,7.5,20),(5,-17,9,10,0),(12,-3,8,13,0),(8,12,9,9,0),(-4,21,9,7,-15)],z=44.5),
3:dict(l=[(-3,-24,8.5,10,15),(3,-10,8,11,0),(4,5,8.5,11,0),(-2,20,10,10,-20)],z=6.6),
4:dict(l=[(-14,6,11,8,10),(-1,7,10,9,0),(9,0,9,11,0),(11,-14,8.5,9,0)],z=72.),
5:dict(l=[(-15,0,9,6.5,0),(-3,1,10,10,0),(8,-3,9,14,0),(10,8,8,8,0)],z=4.6),
6:dict(l=[(-22,0,11,7.6,0),(-8,.6,11,6.4,0),(7,-.6,11,6.4,0),(21,.4,11.5,8.4,0)],z=101.),
7:dict(l=[(-2,-15,12,10,-25),(-2,15,11,10.5,25),(11,1,9,14,0)],z=19.),
8:dict(l=[(-13,-9,9.5,9.5,0),(-2,0,10,10.5,20),(8,11,10,11,0),(12,-4,7.5,10,0)],z=5.2),
9:dict(l=[(-9,2,12,8.5,0),(4,3,10,9,0),(11,-8,9,12,0)],z=22.5)}
# greenside sand, set out in each green's own frame: S metres past the middle of the green, T to its right (as the shot comes in)
def _gs():
    for h in H:
        g=G[h['n']];a=np.array(h['line'][-2] if h['n']!=7 else (-186,-300),float);p=np.array(h['line'][-1],float);u=(p-a)/np.hypot(*(p-a));v=np.array([u[1],-u[0]])
        F=lambda S,T:tuple((p+u*S+v*T).tolist())
        def A(turn): t=np.radians(turn);d=u*np.cos(t)+v*np.sin(t);return float(np.degrees(np.arctan2(d[1],d[0])))   # turn: degrees right of the shot
        def add(S,T,L,W,turn,seed,dep,k='scar',fing=2): h['bk'].append(dict(scar(F(S,T),L,W,A(turn),seed,(),k,fing),dep=dep,gs=1))
        n=h['n'];B=h['bk']
        if n==1: B[1]['dep']=2.;B[2]['dep']=2.4;add(-5,14.5,11,7.5,35,101,4.2,'pot',1);B.append(scar((-350,291),28,12,-52,111))
        if n==3: B[2]['dep']=1.5;B.append(scar((127,298),30,9,-24,112,(),'paddy',1));h['bk'][3]=dict(scar(F(3,-39),17,8,A(8),27,(),'paddy',1),dep=1.5)
        if n==4: B[3]['dep']=3.0
        if n==5:
            B[2]=dict(scar((613.2,2),27,6,-88,45,(),'scar',1),dep=1.5,lo=3.3)
            add(-9,14.5,17,7,12,103,1.8,'scar',2)
        if n==7:
            h['bk']=B[:4];add(-20,-18.5,21,11,62,104,3.8);add(-19.5,17.5,15,10,-55,105,4.6,'pot',1);add(4,32,14,8,0,106,4.2);add(26,1,26,8,90,107,3.2,'scar',3)
        if n==2: h['bk']=[dict(scar(F(-14,0),25,14,A(90),11,(),'mouth',3),dep=4.2),dict(scar(F(3,34),15,8,A(-10),14),dep=2.2)]
        if n==8:
            for b in B[2:4]: b['dep']=2.2
            add(10,-24,10,8,40,108,1.9,'pot',1)
        if n==9: B[3]=poly('rake',[(117.5,-414),(134.5,-414),(134.5,-436),(119.5,-434)])
_gs()
seg=lambda P:float(sum(np.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]) for i in range(len(P)-1)))
def ribbon(line,w):
    L=np.array(line,float);d0=np.r_[0,np.cumsum(np.hypot(*np.diff(L,axis=0).T))];
    # round the corners of the line so the fairway flows
    s_=np.linspace(0,d0[-1],160);C=np.c_[np.interp(s_,d0,L[:,0]),np.interp(s_,d0,L[:,1])];K=np.exp(-.5*(np.arange(-30,31)*(d0[-1]/159)/20)**2);K/=K.sum();E=np.pad(C,((30,30),(0,0)),'reflect',reflect_type='odd');C=np.c_[np.convolve(E[:,0],K,'valid'),np.convolve(E[:,1],K,'valid')]
    q=lambda s:np.array([np.interp(s,s_,C[:,0]),np.interp(s,s_,C[:,1])]);A=[];B=[]
    for s,l,r in w: a=q(max(s-12,0));b=q(min(s+12,d0[-1]));u=(b-a)/np.hypot(*(b-a));v=np.array([u[1],-u[0]]);A.append(q(s)-v*l);B.append(q(s)+v*r)
    return [tuple(p) for p in spline(A+B[::-1],6,True)]
for h in H:
    h['pin']=h['line'][-1];h['bold']=h.get('bold');h['routes']=h.get('routes')
    h['fw']=h['polys'] if 'polys' in h else [ribbon(h['line'],h['w'])]
    L=lambda t:(seg([t]+list(h['routes'][0][1:])) if h['routes'] else seg([t]+list(h['line'][1:])))
    h['tips']=round(seg([TIPS[h['n']]]+list((h['routes'][0] if 0 else h['line'])[1:]))/YD)
    h['yds']=[round((seg([t]+list(h['line'][1:])))/YD) for t in h['tees']];h['byd']=None
    g=G[h['n']];a=np.array(h['line'][-2] if h['n']!=7 else (-186,-300),float);p=np.array(h['pin'],float);u=(p-a)/np.hypot(*(p-a));h['u']=u.tolist();h['gz']=g['z'];h['no']=NO[h['n']]
if __name__=='__main__':
    for h in H: print(h['n'],h['name'],h['par'],h['yds'],'direct',round(seg([h['tees'][0],h['pin']])/YD))
    print(sum(h['yds'][0] for h in H),[sum(h['yds'][i] for h in H) for i in range(4)],sum(h['par'] for h in H))
