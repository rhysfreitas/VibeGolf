# The Lost Chessboard. Giants had a court on the jungle floor. The ground under it was hollow; it fell in, court and all,
# and the rivers above have been falling in after it ever since. What is left: the court as an island in a green pool, the
# arcade that stood round it, the pieces where the last game stopped, and the forest coming down the walls.
from sc import *
from sc import _m
from paths import HERE
vn1=lambda x,d,s,k:float(vnoise(np.array([float(x)]),np.array([float(d)]),s,k)[0])
sc=reset();sc.view_settings.look='AgX - Medium High Contrast';LITE='lite' in sys.argv
world(TEX+'kloofendal_misty_morning_puresky.exr',120,(.98,.97,.90),.66);sun(-118,33,(1,.80,.55),8.2,.9)
rr=random.Random(9);CD=MID;WL=BY-2.6
# ---------- stone, old and wet, moss where it lies level
def mossy(tex,k,tint=(1,1,1),moss=.62,rough=.85,bump=.6,bd=.15,obj=False,wet=0,streak=.55,key=None,mk=.16):
    kk=('mossy',tex,k,tint,moss,obj,key)
    if kk in _m:return _m[kk]
    n=N('mo_'+tex);p=n.pos();c=n.n('TexCoord').outputs['Object'] if obj else p;a=n.img(TX(tex),c,k);a=n.mix(1,a,tint,'MULTIPLY');st=n.ramp(n.noise(1,5,n.scale(p,(.55,.55,.045)),.6),.50,.70);a=n.mix(n.math('MULTIPLY',st,streak),a,n.mix(1,a,(.30,.29,.24),'MULTIPLY'))
    m_=n.img(TX('forrest_ground_01'),p,mk);g=n.mix(n.ramp(n.noise(.35,5,p),.3,.7),(.035,.075,.012),(.13,.19,.030));g=n.mix(.45,g,n.mix(1,m_,(.75,1.15,.40),'MULTIPLY'))
    up=n.math('ADD',n.math('MULTIPLY',nz(n),.62),n.math('MULTIPLY',n.noise(.22,7,p,.66),.95));f=n.ramp(up,moss+.36,moss+.52)
    m=n.bsdf(n.mix(f,a,g),n.mix(f,(rough,)*3,(.95,)*3),bump=n.math('ADD',a if False else n.math('MULTIPLY',bw(n,a),1.0),n.math('MULTIPLY',f,.5)),bs=bump,bd=bd);_m[kk]=m;return m
ST=mossy('large_sandstone_blocks_01',.055,(1.15,1.08,.92));SB=mossy('mossy_sandstone',.10,(1.25,1.18,1.0),.60);FLAG=mossy('mossy_sandstone',.13,(1.12,1.06,.92),.70,mk=.2)
MW=mossy('marble_01',.06,(1.32,1.25,1.08),.66,.5,.35,.12,streak=.75,key='w');MB=mossy('granite_tile_03',.05,(.24,.25,.27),.66,.38,.3,.1,streak=.3,key='b');MR=mossy('granite_tile_03',.05,(.95,.36,.25),.66,.4,.3,.1,key='r');MG=mossy('marble_01',.06,(.28,.68,.45),.66,.35,.3,.1,key='g');PMAT=[MW,MB,MR,MG]
# ---------- leaves
lf=[leafmat('j0',(.055,.13,.018),(.14,.25,.035),.42),leafmat('j1',(.11,.20,.022),(.26,.34,.055),.45),leafmat('j2',(.030,.090,.022),(.085,.16,.035),.38)];bark=tmat('bark_willow_02',1.6,(1.0,.95,.82),.95,.7,.02)
nl=8000 if LITE else 20000;TR=[broad(k+31,lf[k%3],bark,nl,.050 if LITE else .034,.55) for k in range(5)];BU=[bush(k+3,lf[k%3],3000,.16) for k in range(3)]
def palm(seed): # 1 unit tall: a leaning trunk and a crown of real fronds
    g=np.random.default_rng(seed);b=B();P=[(0,0,-.02)]+[(.05*(t**2)*g.uniform(.6,1.8),.03*t*t,t*.80) for t in np.linspace(.1,1,8)];tube(b,P,.020,.013,8);t=b.obj('pt',bark,True);v=[];k=[];top=np.array(P[-1])
    for i in range(17):
        a=i*2.4+g.uniform(-.2,.2);el=g.uniform(-.1,1.15);L=g.uniform(.34,.46);d=np.array([math.cos(a),math.sin(a),0]);s_=np.array([-d[1],d[0],0]);q=lambda u:top+d*L*u*math.cos(el*(1-u*.5))+np.array([0,0,L*(math.sin(el)*u-1.0*u*u*(.35+.35*math.cos(el)))])
        for u in np.linspace(.10,1,30):
            p=q(u);tn=q(min(1.02,u+.03))-p;tn/=np.linalg.norm(tn);w=.115*math.sin(min(1,u*1.15+.12)*math.pi*.93)**.7+.01
            for sg in(-1,1):e=p+s_*sg*w*.82+tn*w*.55-np.array([0,0,w*g.uniform(.25,.6)]);m_=(p+e)/2+np.array([0,0,.006]);x=tn*.0085;v+=[p,m_-x,e,m_+x];k.append(g.uniform(.6,1.2))
    v=np.array(v);return t,mesh('pl',v,np.arange(len(v)).reshape(-1,4),lf[seed%2],col=np.array(k)[:,None]*np.ones((1,3)))
PA=[palm(k) for k in range(3)];hide(TR+BU+PA)
def scan(nm):return [(o,) for o in parts(nm)]
FE=scan('fern_02');CA=scan('calathea_orbifolia_01')[:3];AN=scan('anthurium_botany_01')[:3];RK=scan('rock_moss_set_01')+scan('rock_moss_set_02')
for q in FE+CA+AN+RK:q[0].hide_render=False
hide(FE+CA+AN+RK)
# ---------- the hole in the ground: a pool, a shore, terraces of fallen earth, and the walls
ang=lambda x,d:np.arctan2(x,d-CD)
def wallR(t):return 335+34*vnoise(np.asarray(t)*130+500,np.asarray(t)*0,42,3)+13*vnoise(np.asarray(t)*330+90,np.asarray(t)*0,30,4)
HW_=78.
def court_d(x,d):return np.maximum(np.abs(x),np.abs(d-CD))-HW_
def land(x,d):
    x=np.asarray(x,float);d=np.asarray(d,float);r=np.hypot(x,d-CD);t=ang(x,d);n1=vnoise(x,d,60,2);R0=wallR(t)
    shore=158+20*n1+10*vnoise(x,d,22,6);u=(r-shore)/np.maximum(R0-shore,30)
    z=WL-5+ss(-22,10,r-shore)*7.5+np.clip(u,0,1.3)**1.5*24+ss(.25,.32,u+.06*n1)*3+ss(.55,.62,u+.06*n1)*4+2.2*vnoise(x,d,24,9)*ss(0,.2,u)
    cone=np.exp(-((t-(-.42))/.24)**2);z=z+cone*ss(.05,.9,u)*66 # where the roof came down
    return z
class L_: h=staticmethod(land)
n=N('earth');p=n.pos();a=n.img(TX('forrest_ground_01'),p,.09);b=n.img(TX('forest_floor'),p,.07);g=n.mix(n.ramp(n.noise(.09,6,p),.35,.65),n.mix(1,a,(.62,.95,.34),'MULTIPLY'),n.mix(1,b,(.55,.62,.32),'MULTIPLY'));g=n.mix(.45,g,(.055,.095,.018));rk=n.mix(1,n.img(TX('mossy_rock'),p,.05),(.9,.86,.72),'MULTIPLY');EM=n.bsdf(n.mix(n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.2,6,p),.5),.5)),.55,.74),rk,g),.95,bump=n.math('ADD',n.noise(.5,7,p),n.math('MULTIPLY',a,.5)),bs=.8,bd=.6)
grid('land',np.linspace(-470,470,420 if LITE else 640),np.linspace(20,560,260 if LITE else 380),land,EM)
n=N('pool');p=n.pos();WM=n.bsdf(n.mix(n.ramp(n.noise(.03,4,p),.35,.65),(.010,.060,.042),(.020,.095,.060)),.045,bump=n.math('ADD',n.noise(.22,4,p),n.math('MULTIPLY',n.noise(1.1,3,p),.3)),bs=.16,bd=.3);wb=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];wb.inputs['Emission Color'].default_value=(.02,.15,.095,1);wb.inputs['Emission Strength'].default_value=.20
WM.pass_index=15;mesh('pool',[(-330,-60,WL),(330,-60,WL),(330,420,WL),(-330,420,WL)],[(0,1,2,3)],WM)
# the walls: beds, buttresses, undercuts
TH=np.linspace(-1.75,1.75,900 if LITE else 1500);ZZ=np.linspace(0,1,110 if LITE else 190);TT,VV=np.meshgrid(TH,ZZ,indexing='ij')
topz=lambda t:104+17*vnoise(np.asarray(t)*100+40,np.asarray(t)*0,40,8)+9*vnoise(np.asarray(t)*300,np.asarray(t)*0,30,9)-46*np.exp(-((np.asarray(t)+.42)/.20)**2)
tz=topz(TT);z=-30+(tz+30)*VV;arc=TT*335;Rr=wallR(TT);bz=z+5*vnoise(arc,z,90,15)
led=sum(ss(e-1.5,e+1.5,bz)*w for e,w in((-2,7),(24,10),(47,6),(70,9),(90,4)));cut=sum(np.exp(-((bz-e+5)/4.2)**2)*w for e,w in((24,6),(47,4),(70,7),(90,5)))
Rr=Rr+led-cut+7*vnoise(arc,z*.55,26,16)+3.2*vnoise(arc,z*1.3,9,17)+1.2*vnoise(arc,z,3.4,18)-12*(VV>.985);X=np.sin(TT)*Rr;D=CD+np.cos(TT)*Rr
n=N('cliff');p=n.pos();a=n.img(TX('rock_face_03'),p,.022);b=n.img(TX('mossy_rock'),p,.045);c_=n.mix(.4,n.mix(1,a,(1.75,1.55,1.22),'MULTIPLY'),n.mix(1,b,(1.5,1.4,1.12),'MULTIPLY'));bd=n.noise(1,5,n.scale(p,(.010,.010,.16)),.65);c_=n.mix(1,c_,n.mix(n.ramp(bd,.35,.65),(.62,.57,.48),(1.30,1.22,1.05)),'MULTIPLY');st=n.ramp(n.noise(1,6,n.scale(p,(.085,.085,.008)),.65),.50,.66);c_=n.mix(n.math('MULTIPLY',st,.75),c_,(.055,.060,.040))
f=n.ramp(n.math('ADD',n.math('MULTIPLY',nz(n),.85),n.math('MULTIPLY',n.noise(.07,7,p,.68),.9)),.70,.92);c_=n.mix(f,c_,n.mix(n.noise(.3,5,p),(.035,.080,.012),(.14,.22,.035)));CLM=n.bsdf(c_,.9,bump=n.math('ADD',n.math('MULTIPLY',bw(n,a),1.4),n.noise(.35,7,p,.65)),bs=.9,bd=1.2)
nt,nv=TT.shape;ix=np.arange(nt*nv).reshape(nt,nv);mesh('walls',np.stack([X,D,z],-1).reshape(-1,3),np.stack([ix[:-1,:-1],ix[1:,:-1],ix[1:,1:],ix[:-1,1:]],-1).reshape(-1,4),CLM,True)
RIM=[(X[i,-3],D[i,-3],z[i,-3]) for i in range(nt)]
exec(open(HERE+'chess_court.py').read())
go('chess',5)
