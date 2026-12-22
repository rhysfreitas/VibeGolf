# Space battleships, place first: a moon broke up over a cloudy world. Its pieces are strung out in a ring that the two
# fleets fight along; the piece that is left hangs over the ring with a bite out of it. python3 space.py <view> out W H spp
from dl import *
import land,time
from mathutils import noise as mn
sc=reset();random.seed(9);t0=time.time();view=sys.argv[1];Y9=.9144
P={'prow':(24,121,17,12,12,-4),'turret':(13,131,14,13,10,8),'hangar':(2,139,20,10,12,-7),'bridge':(-2,144,12,27,9,5),'mast':(-14,155,13,21,8,7),'engines':(-24,163,18,16,13,-6),'cannon':(0,144,16,11,10,-4)}
P={k:(x,y*Y9,w,h,d,g) for k,(x,y,w,h,d,g) in P.items()}
arg=lambda k,d:float(next((a[len(k)+1:] for a in sys.argv if a.startswith(k+'=')),d))
SUND=Vector((-math.sin(.5),math.cos(.5),-.054)).normalized() # where the sun shows, on the world's edge
# ---- plate: armour in panels, scuffed, darker in its seams
def armour(name,tint,rough=.42,met=.28,k=1/3.2,val=1.2,edge=1.):
    n=N(name);p=n.n('TexCoord').outputs['Object'];a=n.img(TEX+'metal_plate_02_d.jpg',p,k);bw=n.n('RGBToBW');n.l(a,bw.inputs[0]);g=n.ramp(bw.outputs[0],.05,.75);c=n.mix(n.ramp(n.noise(.35,5,p),.35,.75),tint,tuple(x*.6 for x in tint));c=n.mix(.6,c,n.mix(1,c,n.mix(g,(.35,.35,.35),(1.5,1.5,1.5)),'MULTIPLY'))
    vo=n.n('TexVoronoi',distance='CHEBYCHEV');vo.inputs['Scale'].default_value=.33;n.l(n.scale(p,(1,1.0,1.6)),vo.inputs['Vector']);b2=n.n('RGBToBW');n.l(vo.outputs['Color'],b2.inputs[0]);c=n.mix(.55,c,n.mix(1,c,n.mix(b2.outputs[0],(.45,.45,.47),(1.6,1.6,1.6)),'MULTIPLY'))
    st=n.ramp(n.noise(1,5,n.scale(p,(1.3,1.3,.12)),.65),.55,.75);c=n.mix(n.math('MULTIPLY',st,.5),c,n.mix(1,c,(.4,.38,.36),'MULTIPLY'));c=vcol(n,c);r=n.math('ADD',rough-.12,n.math('MULTIPLY',n.noise(1.7,6,p,.7),.34));return n.bsdf(c,r,met,bump=bw.outputs[0],bs=.35,bd=.05)
GM=armour('gm',(.135,.147,.17));DK=armour('dk',(.05,.056,.068),.45,.3);LT=armour('lt',(.30,.32,.35),.38,.25);REDP=armour('redp',(.46,.028,.018),.42,.35);BLUEP=armour('bluep',(.025,.11,.46),.42,.35)
WWIN=glow('wwin',(1,.62,.28),10);CWIN=glow('cwin',(.45,.78,1),9);RLT=glow('rlt',(1,.07,.03),28);RLT.pass_index=4;FIRE=glow('fire',(1,.36,.09),16);HOT=glow('hot',(1,.80,.55),40)
class S: # a batch a material
    M=(('gm',GM),('dk',DK),('lt',LT),('red',REDP),('blue',BLUEP),('w',WWIN),('c',CWIN),('r',RLT),('f',FIRE),('h',HOT))
    def __init__(s):s.b={k:FB() for k,_ in s.M}
    def __getattr__(s,k):return s.__dict__['b'][k]
    def done(s,name='sp',W=None):
        r=[]
        for k,m in s.M:
            b=s.b[k]
            if b.v:
                o=b.obj(name+k,m,k in('gm','dk','lt','red','blue'));r.append(o)
                if k in('gm','dk','lt','red','blue'):o.data.set_sharp_from_angle(angle=math.radians(32))
                if W is not None:o.matrix_world=W
        return r
def bx(b,M,x,y,z,w,d,h,c=None,rot=0,ch=0): # chamfered block: centre x,y, foot z
    k=.55+.75*R();c=c or (k,k,k)
    if not ch:b.box(M@Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z'),w,d,h,c);return
    q=M@Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z');n=len(b.v);o=[(-1,-1),(1,-1),(1,1),(-1,1)];L=[(0,0),(0,h-ch),(ch,h)]
    for i,z_ in L:b.v+=[tuple(q@Vector((sx*(w/2-i),sy*(d/2-i),z_))) for sx,sy in o]
    for j in range(2):b.f+=[(n+j*4+i,n+j*4+(i+1)%4,n+j*4+4+(i+1)%4,n+j*4+4+i) for i in range(4)];b.c+=[c]*4
    b.f.append((n+8,n+9,n+10,n+11));b.c.append(c)
def cyl(b,M,p0,p1,r0,r1=None,n=14,c=(1,1,1)):
    p0,p1=Vector(p0),Vector(p1);d=p1-p0;b.lathe(M@Matrix.Translation(p0)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),[(.001,0),(r0,0),(r1 or r0,d.length),(.001,d.length)],n,c)
I=Matrix.Identity(4)
def greeb(s,fr,w,h,n,depth=.7,b=('gm','gm','dk','lt'),lo=.3,hi=3.,skip=None): # small works over a face: fr's x across, z up, -y out
    for _ in range(n):
        a=lo+(hi-lo)*R()**2;c=lo*.7+(hi*.55-lo*.7)*R()**2;x=(R()-.5)*(w-a);z=R()*max(.01,h-c)
        if skip and skip(x,z):continue
        d=depth*(.15+R()**2);k=.5+.9*R();s.b[b[int(R()*len(b))]].box(fr@Matrix.Translation((x,-d/2,z)),a,d+.05,c,(k,k,k))
def rows(s,fr,w,zs,p=.5,col='w',sx=.36,sz=.20,pitch=.85,skip=None): # lit ports in rows
    for z in zs:
        for i in range(int(w/pitch)):
            x=-w/2+(i+.5)*pitch
            if R()<p and not(skip and skip(x,z)):k=.12+.7*R()**2;s.b[col].box(fr@Matrix.Translation((x,-.05,z)),sx,.12,sz,(k,k,k))
# ---- a capital ship's hull along +x (bow), z up: slab-sided, chined, long and lean
def section(u,L,B_,T_,Bo,ub):
    t=(u+L/2)/L;w=B_/2*(1-.42*land.ss(.55,1.,t)**1.4*1.0)*(1-.22*land.ss(.12,0,t));top=T_-3.4*land.ss(.60,1,t)**1.5;bot=Bo+3.6*land.ss(.5,1,t)+2.0*land.ss(.15,0,t)
    if u>ub:q=(u-ub)/(L/2-ub);w*=(1-q)**.8*.98+.02;top=T_-3.4*land.ss(.6,1,t)**1.5-1.4*q;bot=bot+2.6*q
    m=(top+bot)/2;return [(w*.70,top),(w*.86,top-.9),(w,m+1.4),(w*.98,m-.6),(w*.70,bot+1.3),(w*.34,bot)]
def hull(s,W,L,B_,T_,Bo,ub,n=60,band='red',cut=None):
    us=np.linspace(-L/2,L/2,n+1);F=[];k=.9
    for side in(1,-1):
        for j in range(5):
            for i in range(n):
                a,b_=section(us[i],L,B_,T_,Bo,ub),section(us[i+1],L,B_,T_,Bo,ub);q=[(us[i],side*a[j][0],a[j][1]),(us[i+1],side*b_[j][0],b_[j][1]),(us[i+1],side*b_[j+1][0],b_[j+1][1]),(us[i],side*a[j+1][0],a[j+1][1])]
                if side<0:q=q[::-1]
                if cut and cut(us[i],side,(q[0][2]+q[2][2])/2):continue
                k=.7+.5*R() if i%3==0 or i==0 else k;s.b['dk' if j in(3,4) else 'gm'].quad(*[tuple(W@Vector(p)) for p in q],(k,k,k))
    for i in range(n):
        a,b_=section(us[i],L,B_,T_,Bo,ub),section(us[i+1],L,B_,T_,Bo,ub);s.gm.quad(*[tuple(W@Vector(p)) for p in((us[i],-a[0][0],a[0][1]),(us[i+1],-b_[0][0],b_[0][1]),(us[i+1],b_[0][0],b_[0][1]),(us[i],a[0][0],a[0][1]))]);s.dk.quad(*[tuple(W@Vector(p)) for p in((us[i],a[5][0],a[5][1]),(us[i+1],b_[5][0],b_[5][1]),(us[i+1],-b_[5][0],b_[5][1]),(us[i],-a[5][0],a[5][1]))])
def flank(W,u,L,B_,T_,Bo,ub,side,j=1): # a frame on the flank's plate j: x along, z up, -y out
    a=section(u,L,B_,T_,Bo,ub);b=section(u+.5,L,B_,T_,Bo,ub);p0=Vector((u,side*a[j+1][0],a[j+1][1]));up=Vector((0,side*(a[j][0]-a[j+1][0]),a[j][1]-a[j+1][1]));h=up.length;up/=h;ax=Vector((1,side*(b[j+1][0]-a[j+1][0])/.5,0)).normalized()
    if side<0:pass
    out=ax.cross(up)*(-1 if side>0 else 1);out=out if out.y*side>0 else -out;xx=up.cross(out)*-1 if False else (-out).cross(up);M=Matrix((xx,-out,up)).transposed().to_4x4();M.translation=p0;return W@M,h
def turret(s,M,k=1.,col='red',nb=3,bl=11.5):
    s.dk.lathe(M,[(5.6*k,0),(5.4*k,1.2*k),(4.8*k,1.4*k),(4.6*k,2.0*k)],36);s.lt.lathe(M,[(5.7*k,.35*k),(5.75*k,.6*k),(5.6*k,.7*k)],36);N_=M@Matrix.Translation((0,0,2*k));b=s.gm;n=len(b.v)
    pf=[(-4.4,4.2,0,3.6),(4.0,3.6,0,3.9)] # the gun house: sloped face, tapered roof
    bot=[(-4.7,4.4),(4.7,4.4),(4.3,-4.6),(-4.3,-4.6)];top=[(-3.8,3.6),(3.8,3.6),(3.3,-2.2),(-3.3,-2.2)];b.v+=[tuple(N_@Vector((x*k,y*k,0))) for x,y in bot]+[tuple(N_@Vector((x*k,y*k,3.7*k))) for x,y in top];b.f+=[(n+3,n+2,n+6,n+7),(n+2,n+1,n+5,n+6),(n+1,n,n+4,n+5),(n,n+3,n+7,n+4),(n+7,n+6,n+5,n+4)];b.c+=[(1,1,1)]*5
    for sx in(-1,1):bx(s.dk,N_,sx*4.7*k,.2*k,.6*k,1.0*k,4.6*k,1.6*k,ch=.2*k);s.b[col].box(N_@Matrix.Translation((sx*3.62*k,.7*k,3.72*k)),.8*k,5.0*k,.06)
    greeb(s,N_@Matrix.Translation((0,3.6*k,3.7*k))@Matrix.Rotation(-math.pi/2,4,'X')@Matrix.Rotation(0,4,'Z'),6.6*k,5.5*k,26,.5*k,hi=1.6*k,lo=.2*k);bx(s.lt,N_,0,1.4*k,3.7*k,2.2*k,1.6*k,.8*k,ch=.2*k);s.w.box(N_@Matrix.Translation((0,.57*k,4.1*k)),1.7*k,.06,.18*k,(1,1,1))
    for i in range(nb):
        x=(i-(nb-1)/2)*2.35*k;a=Vector((x,-3.0*k,1.9*k));d=Vector((0,-math.cos(.10),math.sin(.10)));cyl(s.dk,N_,a-d*.6*k,a+d*2.6*k,.78*k,.66*k,18);cyl(s.gm,N_,a+d*2.6*k,a+d*bl*k,.46*k,.36*k,18,(1.4,1.4,1.4));cyl(s.dk,N_,a+d*(bl-.9)*k,a+d*(bl+.5)*k,.56*k,.56*k,18);cyl(s.lt,N_,a+d*(bl*.55)*k,a+d*(bl*.55+.5)*k,.52*k,.52*k,18);s.f.box(N_@Matrix.Translation(a+d*(bl+.52)*k),.34*k,.05,.34*k,(.5,.5,.5))
def aerial(s,M,x,y,z,h,r=.06):cyl(s.dk,M,(x,y,z),(x,y,z+h),r*1.5,r*.5,6);R()<.4 and s.r.box(M@Matrix.Translation((x,y,z+h)),.16,.16,.16)
# ---- her: bow nearer on the right. ship axes: x toward the bow, y to her far side, z up
BOW,STN=Vector((33,104,0)),Vector((-33,156,0));ax=(BOW-STN).normalized();TH=math.atan2(ax.y,ax.x);C0=(BOW+STN)/2;SW=Matrix.Translation(C0)@Matrix.Rotation(TH,4,'Z');L,B_,TP,BO,UB=84,18,6,-8,20
inv=SW.inverted();loc=lambda k:inv@Vector((P[k][0],P[k][1],0));NEAR=-1 # her near flank is -y
FACE=-TH # turn a thing in her to face you
HA=(L,B_,TP,BO,UB);hu=loc('hangar').x;pu=loc('prow').x;eu=loc('engines').x
ZH=(P['hangar'][5]+1.2,P['hangar'][5]+P['hangar'][3]-1.0);hw=P['hangar'][2]*.46
mouth=lambda u,side,z:side<0 and abs(u-hu)<hw and ZH[0]<z<ZH[1]
def deckworks(s,u0,u1,z,w,n):
    for _ in range(n):
        a=.4+3.*R()**2;d=.4+2.2*R()**2;h=.15+1.1*R()**2;x=u0+(u1-u0)*R();y=(R()-.5)*(w-d);k=.5+.9*R();s.b[('gm','dk','gm','lt')[int(R()*4)]].box(Matrix.Translation((x,y,z)),a,d,h,(k,k,k))
def dress(s,u0,u1,side,seed,dens=1.,skip=None):
    u=u0
    while u<u1:
        w=5.+0*R();
        for j,(dp,nn) in enumerate(((.25,4),(.34,13),(.30,6),(.36,9),(.3,4))):
            F_,h=flank(I,u+w/2,*HA,side,j) if j<5 else(None,0);greeb(s,F_,w,h,int(nn*dens),dp,skip=(lambda x,z,F_=F_:mouth((F_@Vector((x,0,z))).x,side,(F_@Vector((x,0,z))).z)) if skip else None)
            if j in(1,2,3):rows(s,F_@Matrix.Translation((0,-.32,0)),w,np.arange(.5,h-.3,.95),.20 if j==1 else .12,'w' if R()<.85 else 'c',skip=(lambda x,z,F_=F_:mouth((F_@Vector((x,0,z))).x,side,(F_@Vector((x,0,z))).z)) if skip else None)
        u+=w
def bandon(s,u0,u1,side,col,z0=.18,z1=.5): # the fleet's stripe along the flank
    for u in np.arange(u0,u1,2.):
        F_,h=flank(I,u+1,*HA,side,1)
        if mouth(u+1,side,(F_@Vector((0,0,h*.35))).z) or mouth(u+1,side,(F_@Vector((0,0,h*z1))).z):continue
        s.b[col].box(F_@Matrix.Translation((0,-.18,h*.60)),1.99,.46,h*.34,(1,1,1));s.lt.box(F_@Matrix.Translation((0,-.20,h*.52)),1.99,.46,.16,(1.6,1.6,1.6))
ENG=-28.5;PRO=17.5
def ends(u):return 'engines' if u<ENG else 'prow' if u>PRO else 'hull'
with layer('hull'):
    s=S();hull(s,I,*HA,cut=lambda u,side,z:mouth(u+.7,side,z) or ends(u+.7)!='hull');dress(s,ENG,PRO,-1,1,1.,True);dress(s,ENG,PRO,1,1,.4);bandon(s,ENG,PRO,-1,'red')
    for f in(ENG,PRO): # bulkheads where she would break
        c=section(f,*HA);s.dk.v+=[(f,y,z) for y,z in c]+[(f,-y,z) for y,z in c[::-1]];n=len(s.dk.v)-12;s.dk.f.append(tuple(range(n,n+12)));s.dk.c.append((.5,.5,.5))
    # stepped armour decks, a trench down the middle, side galleries with their guns
    for x,w,d,z,h in((-7,44,12.4,TP,1.2),(-9,36,9.6,TP+1.2,1.0),(-12,24,7.4,TP+2.2,.9)):
        for side in(-1,1):bx(s.gm,I,x,side*d*.29,z,w,d*.42,h,(1,1,1),ch=.25)
        s.dk.box(Matrix.Translation((x,0,z)),w,d*.2,h*.55,(.5,.5,.5));fr=Matrix.Translation((x,-d*.5+.0,z));rows(s,fr,w-1,[h*.4],.6,sx=.5,sz=.18);deckworks(s,x-w/2+1,x+w/2-1,z+h,d,90)
    deckworks(s,ENG+1,PRO-1,TP,11,120)
    for side in(-1,1):
        for u in np.arange(-25,15,5.):
            F_,h=flank(I,u,*HA,side,1);o=F_@Vector((0,-.9,h+.1));M=Matrix.Translation(o)@Matrix.Rotation(0 if side<0 else math.pi,4,'Z');bx(s.gm,M,0,0,-.9,3.6,2.2,.9,ch=.2)
            if abs(u-hu)>hw+1 or side>0 or True:
                q=M@Matrix.Translation((0,-.2,0))@Matrix.Rotation(-.3 if side<0 else 0,4,'Z');s.lt.lathe(q,[(.95,0),(.9,.5),(.6,.95),(.1,1.05)],14);[cyl(s.dk,q,(xx,-.5,.55),(xx,-3.0,.85),.11,.09,8) for xx in(-.25,.25)]
    for _ in range(34):aerial(s,I,-26+42*R(),(R()-.5)*9,TP+1.0,1.5+4*R()**2)
    for u in np.arange(-24,16,8.):bx(s.dk,I,u,0,BO-2.2,5.,1.0,2.6,(.8,.8,.8));s.r.box(Matrix.Translation((u,-.55,BO-2.0)),.25,.1,.2,(1,1,1))
    s.done('hull',SW)
def scar(s,o,rx,rz,n,out=Vector((0,-1,0))): # torn plate and what still burns within
    for _ in range(n):
        a=R()*6.283;r=.75+.45*R();p=o+Vector((rx*r*math.cos(a),0,rz*r*math.sin(a)))+out*(.4*R());M=Matrix.Translation(p)@Matrix.Rotation(a*1.0+R(),4,'Y')@Matrix.Rotation((R()-.5)*1.6,4,'X')@Matrix.Rotation((R()-.5)*1.2,4,'Z');k=.3+.5*R();s.b['gm' if R()<.5 else 'dk'].box(M,.5+2.4*R(),.12+.1*R(),.5+1.6*R(),(k,k,k))
    for _ in range(n//3):
        p=o+Vector((rx*.8*(2*R()-1),-out.y*.5,rz*.8*(2*R()-1)));q=.12+.4*R();s.f.box(Matrix.Translation(p)@Matrix.Rotation(R()*3,4,'Y'),q*2,.2,q,((k:=.2+R()),k,k))
# 1 the prow
with layer('prow'):
    s=S();hull(s,I,*HA,cut=lambda u,side,z:ends(u+.7)!='prow');dress(s,PRO,40,-1,1,1.1);dress(s,PRO,40,1,1,.4);bandon(s,PRO,39,-1,'red')
    for i in range(4): # ram plates, one over another
        F_,h=flank(I,21.5+i*4.4,*HA,-1,1);bx(s.b['lt' if i%2 else 'red'],F_@Matrix.Rotation(.0,4,'Z'),0,-.35,h*.05,3.9,.5,h*.42,(1,1,1),ch=.08)
    deckworks(s,PRO+1,36,TP-1.4,5,50);cyl(s.gm,I,(38,0,-.9),(56,0,-1.6),1.35,.35,8);cyl(s.dk,I,(36,0,1.6),(52,0,.4),.5,.16,8)
    for y,z,l in((.7,1.,9),(-.8,.2,12),(.2,-2.2,8)):cyl(s.dk,I,(44,y,z-1),(47+l,y*1.6,z-1.4),.10,.03,6)
    for i in range(6):s.r.box(Matrix.Translation((41+i*2.6,-1.0+.13*i,-1.0-.07*i)),.3,.2,.2,(1,1,1))
    s.done('prow',SW)
with layer('prow_x'):
    s=S();scar(s,Vector((PRO+.5,-3,-1)),1.5,5.5,60,Vector((1,-.5,0)));scar(s,Vector((PRO+1.5,1,0)),1.2,4,40,Vector((1,0,0)))
    for _ in range(26):cyl(s.dk,I,(PRO,(R()-.5)*13,-5+9*R()),(PRO+1+4*R()**2,(R()-.5)*13,-5+9*R()),.14,.1,6)
    s.done('prow_x',SW)
# 2 the forward turret, on its barbette, trained on you
tu=loc('turret');TM=Matrix.Translation((tu.x,tu.y*.2,TP))@Matrix.Rotation(FACE,4,'Z')
with layer('turret'):s=S();turret(s,TM,1.08);s.done('turret',SW)
with layer('turret_x'):
    s=S();s.dk.lathe(TM,[(6.0,0),(5.8,1.3),(5.0,1.4),(4.4,.4),(.1,.3)],36,(.6,.6,.6));scar(s,Vector((tu.x,tu.y*.2-2.5,TP+1.5)),4.6,1.4,50);[cyl(s.dk,TM,(x,0,.8),(x*1.6,-6-3*R(),1.6-R()),.46,.4,12,(.5,.5,.5)) for x in(-2,1.6)];s.done('turret_x',SW)
# 3 the hangar: a lit bay through her side
F0=Matrix.Translation((hu,-section(hu,*HA)[2][0],0));Hh_=ZH[1]-ZH[0]
def bay(s,lit):
    w=hw*2;dp=9.;c=lambda *p:tuple(F0@Vector(p));a,b,z0,z1=-w/2,w/2,ZH[0],ZH[1];col=(1,1,1) if lit else (.25,.22,.2);k=s.lt if lit else s.dk
    for q in(((a,0,z0),(b,0,z0),(b,dp,z0),(a,dp,z0)),((a,dp,z1),(b,dp,z1),(b,0,z1),(a,0,z1)),((a,dp,z0),(b,dp,z0),(b,dp,z1),(a,dp,z1)),((a,0,z0),(a,dp,z0),(a,dp,z1),(a,0,z1)),((b,dp,z0),(b,0,z0),(b,0,z1),(b,dp,z1))):k.quad(*[c(*p) for p in q],col)
with layer('hangar'):
    s=S();bay(s,1);w=hw*2
    for x in np.linspace(-w/2,w/2,7):bx(s.gm,F0,x,-.35,ZH[0]-.5,.75,1.1,Hh_+1.0,(1.1,1.1,1.1),ch=.15);s.w.box(F0@Matrix.Translation((x+1.2,4.5,ZH[1]-.16)),1.3,6.5,.1,(1,1,1));cyl(s.dk,F0,(x,8.7,ZH[0]),(x,8.7,ZH[1]),.25)
    for z,h in((ZH[1],1.2),(ZH[0]-1.3,1.3)):bx(s.gm,F0,0,-.5,z,w+2.2,1.7,h,(1,1,1),ch=.25);rows(s,F0@Matrix.Translation((0,-1.42,z)),w,[h*.4],.8,'c',.3,.14,1.)
    bx(s.gm,F0,0,-2.6,ZH[0]-.55,w-.8,3.6,.45,(1,1,1));[s.c.box(F0@Matrix.Translation((x,-4.42,ZH[0]-.4)),.35,.08,.14,(1,1,1)) for x in np.linspace(-w/2+1,w/2-1,12)]
    for x in(-5.6,-1.4,2.9): # fighters on their marks
        M=F0@Matrix.Translation((x,1.8,ZH[0]+.75));b=s.red;n=len(b.v);b.v+=[tuple(M@Vector(q)) for q in((0,-3.2,0),(-.6,1.2,-.3),(.6,1.2,-.3),(0,1.4,.75),(-2.1,1.8,-.1),(2.1,1.8,-.1))];b.f+=[(n,n+2,n+1),(n,n+3,n+2),(n,n+1,n+3),(n,n+4,n+1),(n,n+2,n+5),(n+1,n+2,n+3),(n+1,n+4,n+3),(n+2,n+3,n+5)];b.c+=[(1,1,1)]*8
    s.done('hangar',SW);bpy.context.view_layer.update();[area(tuple(SW@F0@Vector((x,4,ZH[1]-.4))),tuple(SW@F0@Vector((x,4,0))),(1,.72,.42),2600,5,6) for x in(-5,1,6)]
with layer('hangar_x'):
    s=S();bay(s,0);scar(s,F0@Vector((0,-.4,(ZH[0]+ZH[1])/2)),hw*1.02,Hh_*.55,110)
    for _ in range(22):cyl(s.dk,F0,((R()-.5)*hw*2,4*R(),ZH[0]),((R()-.5)*hw*2,-1.2*R(),ZH[1]-R()*3),.16,.12,6)
    s.done('hangar_x',SW);bpy.context.view_layer.update();point(tuple(SW@F0@Vector((2,3,0))),(1,.3,.06),5000,1)
# 4 the bridge tower: a pagoda of decks, each with its gallery lit
bl=loc('bridge');BM=Matrix.Translation((bl.x,bl.y*.4,TP))@Matrix.Rotation(FACE,4,'Z')
with layer('bridge'):
    s=S();z=0;ws=[(11.2,9.2,3.6),(9.8,8.4,2.9),(8.6,7.4,2.8),(7.6,6.6,2.6),(6.6,5.8,2.6),(5.6,5.0,2.3),(7.8,6.0,2.2),(4.6,4.0,1.6)]
    for i,(w,d,h) in enumerate(ws):
        bx(s.gm if i%2 else s.dk,BM,0,0,z,w,d,h,(1.2,1.2,1.2),ch=.3)
        for a in range(4):
            wd=w if a%2==0 else d;of=(d if a%2==0 else w)/2;fr=BM@Matrix.Rotation(a*math.pi/2,4,'Z')@Matrix.Translation((0,-of,z));greeb(s,fr,wd,h,int(wd*3.0),.55,hi=1.8,lo=.18);rows(s,fr@Matrix.Translation((0,-.30,0)),wd-1.2,[h*.55],.85 if i!=6 else 1,'w' if i!=6 else 'c',.55,.34,.72)
        bx(s.lt,BM,0,-.15,z+h-.05,w+1.5,d+1.5,.18,(.9,.9,.9));[cyl(s.dk,BM,(x,-(d+1.4)/2,z+h),(x,-(d+1.4)/2,z+h+.55),.035,n=5) for x in np.linspace(-(w+1.3)/2,(w+1.3)/2,int(w*1.4))];cyl(s.dk,BM,(-(w+1.3)/2,-(d+1.4)/2,z+h+.55),((w+1.3)/2,-(d+1.4)/2,z+h+.55),.035,n=5);z+=h+.13
    for sx in(-1,1):
        bx(s.gm,BM,sx*5.0,0,z-3.6,3.8,2.2,.55,ch=.1);bx(s.dk,BM,sx*6.7,0,z-3.4,1.0,2.6,1.5,ch=.2);s.r.box(BM@Matrix.Translation((sx*7.25,-.2,z-2.6)),.22,.3,.22,(1,1,1));s.lt.lathe(BM@Matrix.Translation((sx*4.6,-3.4,3.7)),[(1.0,0),(.95,.6),(.6,1.0),(.05,1.1)],14);[cyl(s.dk,BM,(sx*4.6+q,-3.8,4.3),(sx*4.6+q,-6.4,4.6),.09,.07,6) for q in(-.22,.22)]
    for x,y,h in((0,0,6.4),(-1.5,.6,4.2),(1.6,-.3,4.8),(-.6,-1.2,3),(.8,1.1,3.4)):cyl(s.dk,BM,(x,y,z),(x,y,z+h),.13,.04,7)
    bx(s.gm,BM,0,0,z+3.2,4.4,.35,.16);bx(s.gm,BM,0,0,z+4.6,3.0,.35,.14);bx(s.lt,BM,0,-.9,z+.9,3.2,.25,1.3);s.r.box(BM@Matrix.Translation((0,0,z+6.4)),.4,.4,.4,(1,1,1));print('bridge top',z+6.4+TP,'box',P['bridge'][5]+P['bridge'][3])
    bx(s.red,BM,0,-ws[0][1]/2-.35,.5,2.6,.2,2.4,(1,1,1));s.done('bridge',SW)
with layer('bridge_x'):
    s=S();bx(s.dk,BM,0,0,0,11,9,2.4,(.6,.6,.6),ch=.3);o=BM@Vector((0,-3,3));
    for _ in range(46):p=((R()-.5)*10,(R()-.5)*8,1+R());cyl(s.dk,BM,p,(p[0]+(R()-.5)*3,p[1]+(R()-.5)*3,2.5+5*R()**1.6),.14,.08,6)
    scar(s,o,5.2,1.8,70);tp=Matrix.Translation((bl.x-9,bl.y*.4-3.0,TP+3.4))@Matrix.Rotation(1.25,4,'Y')@Matrix.Rotation(FACE,4,'Z');zz=0
    for w,d,h in((7.6,6.6,2.6),(6.4,5.6,2.4)):bx(s.gm,tp,0,0,zz,w,d,h,(.6,.6,.6),ch=.3);zz+=h
    s.done('bridge_x',SW)
# 5 the sensor mast
ml=loc('mast');MM=Matrix.Translation((ml.x,ml.y*.4,TP))@Matrix.Rotation(FACE,4,'Z')
with layer('mast'):
    s=S();bx(s.gm,MM,0,0,0,8,8,2.6,(1,1,1),ch=.4);bx(s.dk,MM,0,0,2.6,6,6,1.5,(1,1,1),ch=.3);[ (greeb(s,MM@Matrix.Rotation(a*math.pi/2,4,'Z')@Matrix.Translation((0,-4,0)),8,2.4,22,.5,hi=1.6),rows(s,MM@Matrix.Rotation(a*math.pi/2,4,'Z')@Matrix.Translation((0,-4.3,0)),6,[1.3],.8)) for a in range(4)]
    zs=np.linspace(4,20,9);wd=lambda z:2.8-(z-4)/16*2.1
    for a,b_ in zip(zs,zs[1:]):
        A=[Vector((sx*wd(a),sy*wd(a),a)) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))];B2=[Vector((sx*wd(b_),sy*wd(b_),b_)) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]
        for i in range(4):cyl(s.dk,MM,A[i],B2[i],.20,.18,7,(1.5,1.5,1.5));cyl(s.dk,MM,A[i],B2[(i+1)%4],.08,.08,5);cyl(s.dk,MM,A[(i+1)%4],B2[i],.08,.08,5);cyl(s.dk,MM,B2[i],B2[(i+1)%4],.09,.09,5)
    for z,w in((8.5,9),(13,11.5),(17,8),(20,6)):bx(s.gm,MM,0,0,z,w,.7,.34);[(aerial(s,MM,sx*w*.47,0,z+.3,1.6+R()),s.r.box(MM@Matrix.Translation((sx*w*.49,-.3,z)),.2,.2,.2,(1,1,1))) for sx in(-1,1)]
    d=MM@Matrix.Translation((0,-2.6,14.6))@Matrix.Rotation(math.pi/2-.22,4,'X');s.lt.lathe(d,[(.2,-.2),(2.2,.12),(3.9,.75),(5.1,1.6),(5.2,1.75),(3.9,.95),(2.2,.3),(.05,.0)],40,(1.7,1.7,1.7));[cyl(s.dk,d,(3.6*math.cos(a),3.6*math.sin(a),.9),(0,0,4.),.08,.06,5) for a in(.5,2.6,4.7)];cyl(s.gm,d,(0,0,3.6),(0,0,4.5),.4,.3,10)
    for i in range(12):a=i*6.283/12;cyl(s.dk,d,(.4*math.cos(a),.4*math.sin(a),.05),(5.0*math.cos(a),5.0*math.sin(a),1.66),.05,.05,4)
    bx(s.lt,MM,0,0,20.4,6.4,.3,1.4,rot=.3);cyl(s.dk,MM,(0,0,20),(0,0,26.5),.12,.04,6);s.r.box(MM@Matrix.Translation((0,0,26.5)),.35,.35,.35,(1,1,1));s.done('mast',SW)
with layer('mast_x'):
    s=S();bx(s.dk,MM,0,0,0,8,8,2.4,(.6,.6,.6),ch=.4);scar(s,Vector((ml.x,ml.y*.4-3,TP+2.4)),4,1.2,44);[cyl(s.dk,MM,((R()-.5)*5,(R()-.5)*5,2.4),((R()-.5)*7,(R()-.5)*7,4+3*R()),.18,.12,6) for _ in range(18)]
    p0=Vector((ml.x+2,ml.y*.4-3.5,TP+2.6));[cyl(s.dk,I,p0+Vector((0,a,b)),p0+Vector((13,a*.4-1.5,b*.4-1.6)),.18,.14,6,(1.2,1.2,1.2)) for a,b in((-1,0),(1,0),(0,1.4))];s.done('mast_x',SW)
# 6 the engines
PL_=[]
with layer('engines'):
    s=S();hull(s,I,*HA,cut=lambda u,side,z:ends(u+.7)!='engines');dress(s,-41.5,ENG,-1,1,.9);dress(s,-41.5,ENG,1,1,.4);bandon(s,-41,ENG,-1,'red');bx(s.gm,I,-35.5,0,TP,11.5,12,1.8,(1,1,1),ch=.3);deckworks(s,-41,-30,TP+1.8,10,50)
    for i in range(6):[bx(s.dk,I,-41+i*2.1,side*8.4,-6.8,.55,2.6,14.6,(1.2,1.2,1.2)) for side in(-1,1)];bx(s.dk,I,-41+i*2.1,0,TP+1.6,.5,14,1.0)
    for y in(-4.6,4.6):
        for z in(3.4,-3.6):
            M=Matrix.Translation((-41.5,y,z))@Matrix.Rotation(-math.pi/2,4,'Y');s.dk.lathe(M,[(2.4,-1.5),(2.6,0),(3.5,3.6),(3.75,6.2),(3.45,6.2),(3.1,3.6),(2.2,.6)],36,(1.3,1.3,1.3));[s.lt.lathe(M,[(r,h),(r+.28,h+.1),(r+.28,h+.4),(r,h+.5)],36) for h,r in((1.2,2.85),(3.0,3.3),(5.2,3.62))];PL_.append(SW@M);s.f.lathe(M,[(2.9,2.4),(.01,1.7)],30);s.h.lathe(M,[(1.7,2.3),(.01,2.0)],24)
            [s.dk.box(M@Matrix.Rotation(a*6.283/10,4,'Z')@Matrix.Translation((2.0,0,2.2)),2.0,.12,1.2) for a in range(10)]
    s.done('engines',SW);bpy.context.view_layer.update();[point(tuple(SW@Vector((-48,y,z))),(1,.42,.14),9000,1.2) for y in(-4.6,4.6) for z in(3.4,-3.6)]
with layer('engines_x'):
    s=S();scar(s,Vector((ENG-.6,-3.5,-1)),1.6,6,70,Vector((-1,-.5,0)));scar(s,Vector((ENG-1.6,2,0)),1.2,5,40,Vector((-1,0,0)));[cyl(s.dk,I,(ENG,(R()-.5)*15,-6+11*R()),(ENG-1-5*R()**2,(R()-.5)*15,-6+11*R()),.18,.1,6) for _ in range(34)]
    s.done('engines_x',SW)
n=N('plume');lw=n.n('LayerWeight');lw.inputs[0].default_value=.35;uv=uvn(n);sp=n.n('SeparateXYZ');n.l(uv,sp.inputs[0]);k=n.math('MULTIPLY',n.math('POWER',n.math('SUBTRACT',1,lw.outputs['Facing']),1.6),n.math('POWER',n.ramp(sp.outputs[1],19,0),1.7));e=n.n('Emission');e.inputs[0].default_value=(1,.38,.12,1);n.l(n.math('MULTIPLY',k,5),e.inputs[1]);t=n.n('BsdfTransparent');ad=n.n('AddShader');n.l(e.outputs[0],ad.inputs[0]);n.l(t.outputs[0],ad.inputs[1]);n.l(ad.outputs[0],n.out.inputs[0]);n.m.cycles.emission_sampling='NONE'
with layer('plume'):
    for M in PL_:u=U();u.lathe(M,[(2.7,3.0),(2.9,7),(2.2,14),(.6,22)],28);u.obj('plume',n.m,True,180)
# 7 the main gun, run out through what is left of her side
cl=loc('cannon');CM=Matrix.Translation((cl.x,cl.y,P['cannon'][5]+P['cannon'][3]*.5))@Matrix.Rotation(FACE,4,'Z')
with layer('cannon'):
    s=S();w,h=P['cannon'][2],P['cannon'][3];bx(s.red,CM,0,-1.5,-h*.47,w*.95,4,h*.94,(1,1,1),ch=.8);greeb(s,CM@Matrix.Translation((0,-3.5,-h*.45)),w*.9,h*.85,60,.8,hi=2.4);[bx(s.gm,CM,sx*w*.42,-5,-h*.4,1.4,6,h*.8,(1,1,1),ch=.3) for sx in(-1,1)]
    M=CM@Matrix.Rotation(math.pi/2,4,'X');s.dk.lathe(M,[(3.9,2),(3.9,5),(3.3,5.6),(3.0,15),(3.5,15.4),(3.5,17.4),(2.6,17.4),(2.4,12)],40,(1.4,1.4,1.4));[s.f.lathe(M,[(3.35,z),(3.6,z+.15),(3.6,z+.5),(3.35,z+.65)],40) for z in(6.4,8.6,10.8,13)];s.h.lathe(M,[(2.4,14),(.01,13.6)],30);s.done('cannon',SW);bpy.context.view_layer.update();point(tuple(SW@CM@Vector((0,-19,0))),(1,.4,.15),9000,1)
print('ship',time.time()-t0)
# ---- other ships of both fleets, far along the ring
def far(x,f,y,sc_,rot,col):
    s=S();M=Matrix.Translation((x,f,y))@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(sc_,4)
    hull(s,I,84,15,6,-7,18)
    for x_,w,d,z,h in((-6,46,9,6,2),(-10,26,6.5,8,2.2)):bx(s.gm,I,x_,0,z,w,d,h,ch=.3)
    for i,(w,h,z) in enumerate(((8,3,10.2),(6.6,2.8,13.2),(5.4,2.8,16),(4.4,2.6,18.8))):bx(s.dk,I,-9,0,z,w,w*.8,h);[s.w.box(Matrix.Translation((-9,sg*w*.41,z+h*.5)),w*.8,.1,.4,(.6,.6,.6)) for sg in(-1,1)]
    cyl(s.dk,I,(-9,0,21),(-9,0,29),.2,.06,6);turret(s,Matrix.Translation((12,0,6))@Matrix.Rotation(math.pi/2,4,'Z'),.6,col);turret(s,Matrix.Translation((-26,0,8))@Matrix.Rotation(-math.pi/2,4,'Z'),.6,col)
    for side in(-1,1):
        for u in np.arange(-40,28,4.):
            F_,h=flank(I,u+2,84,15,6,-7,18,side,1);greeb(s,F_,4,h,6,.6);rows(s,F_@Matrix.Translation((0,-.3,0)),4,[h*.3,h*.8],.5,sx=.6,sz=.35);s.b[col].box(F_@Matrix.Translation((0,-.12,h*.5)),4,.4,h*.3,(1,1,1))
    for y_ in(-3.4,3.4):s.f.lathe(Matrix.Translation((-42.2,y_,0))@Matrix.Rotation(-math.pi/2,4,'Y'),[(2.6,.2),(.01,.4)],20);s.dk.lathe(Matrix.Translation((-41,y_,0))@Matrix.Rotation(-math.pi/2,4,'Y'),[(2.8,0),(3.2,3)],20)
    s.done('far',M)
for a in((330,560,50,1.5,2.75,'blue'),(-470,960,100,2.2,.35,'red'),(660,1500,230,2.6,.25,'red'),(-250,640,-24,1.1,2.9,'blue'),(-60,1900,120,2.4,2.6,'blue')):far(*a)
print('fleet',time.time()-t0)
# ---- the broken moon and its ring of pieces
MR=[model('moon_rock_0%d'%i,lambda n:'LOD0' in n)[0] for i in(1,3,4)];RK=[]
for i,o in enumerate(MR):
    m=o.data;c=np.zeros(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',c);c=c.reshape(-1,3);c-=(c.max(0)+c.min(0))/2;c/=np.abs(c).max();m.vertices.foreach_set('co',c.ravel());m.update();o.matrix_world=Matrix.Translation((0,-9000,0));o.parent=None
    for q in m.materials:bs=[x for x in q.node_tree.nodes if x.type=='BSDF_PRINCIPLED'][0];N_=N.__new__(N);N_.m=q;N_.t=q.node_tree;s_=bs.inputs['Base Color'].links[0].from_socket;N_.l(N_.mix(1,s_,(.62,.56,.52),'MULTIPLY'),bs.inputs['Base Color'])
    RK.append(o)
def rock(p,r):o=RK[int(R()*3)];d=o.copy();link(d);d.location=p;d.rotation_euler=(R()*6,R()*6,R()*6);d.scale=(r*(.8+.4*R()),r*(.8+.5*R()),r*(.8+.5*R()));return d
for i_,(d_,y_,r_) in enumerate(((60,21,6),(84,23,7))): # the two that drift across between you (the game moves them): cratered, near round, just the size the ball meets
    with layer(f'rock{i_}'):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1);o=bpy.context.object;m=o.data
        for v in m.vertices:
            p=v.co.copy();k=1+.16*mn.noise(p*1.3+Vector((i_*9,0,0)))+.07*mn.noise(p*3.1+Vector((i_*9,4,0)))
            for c_ in range(14):
                q=Vector((math.sin(c_*2.4+i_)*math.sqrt(max(0,1-(c_/7-1)**2)),math.cos(c_*2.4+i_)*math.sqrt(max(0,1-(c_/7-1)**2)),c_/7-1));rr=.16+.22*((c_*37+i_*11)%10)/10;t_=(p-q).length/rr
                if t_<1.25:k+=rr*(.30*(t_*t_-1) if t_<1 else .10*(1.25-t_)/.25*0+.05*(1-abs(t_-1.05)/.2))
            v.co=p*k*r_*.98*(1+.025*mn.fractal(p*9,1,2,4))
        o.location=(0,d_,y_);bpy.ops.object.shade_smooth();n=N('drift%d'%i_);tc=n.n('TexCoord').outputs['Object'];a=n.img(TEX+'moon_02_d.jpg',tc,.22);b2=n.n('RGBToBW');n.l(a,b2.inputs[0]);m.materials.append(n.bsdf(n.mix(.5,hsv(n,a,.6,.8),n.mix(n.ramp(n.noise(.5,6,tc),.35,.7),(.10,.085,.078),(.27,.235,.21))),.95,bump=n.math('ADD',b2.outputs[0],n.math('MULTIPLY',n.noise(1.6,8,tc,.7),1.3)),bs=1,bd=.35))
        for k in range(6):rock((r_*(1.5+1.2*R())*(1 if k%2 else -1),d_+(R()-.5)*6,y_+(R()-.5)*r_*2.2),.35+.9*R())
# the ring's plane passes over the field of play, tipped: near pieces large, far ones a band across the sky
u1=Vector((1,.18,.12)).normalized();u2=Vector((-.10,.92,.40)).normalized();CEN=Vector((-2200,9000,-5200))
A0,A1=1.05,2.5;RAD=(CEN-Vector((200,1200,340))).length;nrm_=u1.cross(u2).normalized();pr=lambda a,rr,h:CEN+(u1*math.cos(a)+u2*math.sin(a))*rr+nrm_*h
g_=np.random.default_rng(12)
for k in range(34000):
    q=pr(g_.uniform(-.6,3.7),RAD+g_.normal(0,240),g_.normal(0,30));
    if q.y<500 or abs(q.x)>q.y*1.3 or q.length>21000:continue
    rock(q,min(60,2.6/(g_.random()+.03)**.95)*(1+q.length/6000))
for k in range(70):
    x,f,y=(R()-.5)*760,260+R()*700,-50+R()*230;r=.8+4.5*R()**2.5
    if abs(x)<60 and y<70 and f<330:continue
    rock((x,f,y),r)
for x,f,y,r in((-560,900,250,60),(420,830,150,42),(700,1300,330,85),(-300,1250,60,24)):rock((x,f,y),r)
mc=Vector((math.sin(math.radians(20)),math.cos(math.radians(20)),math.tan(math.radians(14.5))))*7000;bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=8,radius=1);mo=bpy.context.object;m=mo.data;c=np.zeros(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',c);c=c.reshape(-1,3)
bite=Vector((-.75,-.35,.35)).normalized();t=c@np.array(bite);nn=lambda s_,k:np.array([mn.fractal(Vector(p)*s_+Vector((k,0,0)),1,2,5) for p in c],np.float32);rough=nn(3.2,3);r=1+.012*nn(6,9);d=np.linalg.norm(c-np.array(bite)*1.12,axis=1);cr=.62+.10*rough;inb=d<cr;pull=np.where(inb,(cr-d)*1.05,0);
c2=c*r[:,None];ctr=np.array(bite)*1.12;dirv=(c-ctr)/d[:,None];c2=np.where(inb[:,None],ctr+dirv*(cr+.03*nn(12,4))[:,None]*np.where(c@np.array(bite)>0,1,1)[:,None],c2);keep=np.linalg.norm(c2,axis=1);m.vertices.foreach_set('co',(c2).astype(np.float32).ravel());m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));mo.scale=(900,)*3;mo.location=mc;m.update()
n=N('moon');tc=n.n('TexCoord').outputs['Object'];a=n.img(TEX+'moon_01_d.jpg',tc,.9);at=n.n('Attribute');at.attribute_name='in';h=n.n('RGBToBW');n.l(a,h.inputs[0]);ci=n.mix(n.ramp(n.noise(5,8,tc,.7),.35,.65),(.16,.075,.045),(.34,.22,.15));c=n.mix(at.outputs[2],n.mix(.6,a,(.36,.34,.33)),ci);gl_=n.math('MULTIPLY',at.outputs[2],n.ramp(n.noise(4,7,tc,.75),.60,.70));cv=0
for sc2,a2 in((2.6,1.),(5.5,.6),(12,.35)):
    vo=n.n('TexVoronoi');vo.inputs['Scale'].default_value=sc2;n.l(tc,vo.inputs['Vector']);d_=vo.outputs['Distance'];r_=n.math('SUBTRACT',n.ramp(d_,.12,.30),n.math('MULTIPLY',n.ramp(d_,.30,.46),.55));cv=n.math('ADD',cv,n.math('MULTIPLY',r_,a2*1.6))
MO=n.bsdf(c,.95,bump=n.math('ADD',cv,n.math('MULTIPLY',n.noise(9,8,tc,.7),1.2)),bs=1,bd=.035,emit=(1,.22,.04),es=n.math('MULTIPLY',gl_,3.5));m.materials.append(MO);at_=m.attributes.new('in','FLOAT','POINT');at_.data.foreach_set('value',land.ss(-.01,.03,(cr-d)).astype(np.float32))
for k in range(420): # what came out of the bite, still leaving it
    a=R()**.7;p=mc+(bite*(700+2600*a)+Vector((R()-.5,R()-.5,R()-.5))*(500+1500*a));rock(p,(20+110*R()**4)*(1.1-a*.6))
print('rocks',time.time()-t0)
# ---- the world below: seas, land and weather, falling away to its edge three and a half degrees under level
PR=600000.;ALT=1150.;HZ=math.sqrt(2*PR*ALT);DIP=math.degrees(math.sqrt(2*ALT/PR))
def cap(lift,m,n):
    a=np.radians(np.linspace(-62,62,500));r=np.r_[np.geomspace(2500,HZ*.7,500),np.linspace(HZ*.7,HZ*1.25,400)[1:]];A,Rr=np.meshgrid(a,r,indexing='ij');z=-ALT+lift-Rr**2/(2*PR);i=np.arange(A.size).reshape(A.shape);return mesh(n,np.stack([(Rr*np.sin(A)).ravel(),(Rr*np.cos(A)).ravel(),z.ravel()],1),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)[:,::-1],m,True)
def rim_(n): # how near the edge a point is, and how near the sun
    g=n.n('NewGeometry');ln=n.n('VectorMath',operation='LENGTH');n.l(g.outputs['Position'],ln.inputs[0]);v=n.n('VectorMath',operation='DOT_PRODUCT');n.l(g.outputs['Incoming'],v.inputs[0]);v.inputs[1].default_value=tuple(-SUND);return n.ramp(ln.outputs['Value'],HZ*.18,HZ*1.0),n.math('POWER',n.ramp(v.outputs['Value'],.60,1),4.)
AIRC=lambda n,su:n.mix(su,(.13,.36,.86),(1.6,.98,.52))
n=N('world');p=n.pos();q=n.scale(p,1/9000.);co=n.noise(.55,12,q,.6);ld=n.ramp(co,.50,.515);bi=n.noise(3.1,9,q,.65);lc=n.mix(n.ramp(bi,.40,.60),(.05,.095,.03),(.28,.20,.10));oc=n.mix(n.ramp(co,.38,.50),(.004,.020,.060),(.012,.10,.15));k,su=rim_(n);c=n.mix(ld,oc,lc);WM=n.bsdf(n.mix(k,c,(.10,.2,.4)),n.math('ADD',.22,n.math('MULTIPLY',ld,.55)),emit=AIRC(n,su),es=n.math('MULTIPLY',n.math('POWER',k,2.4),n.math('ADD',.42,n.math('MULTIPLY',su,1.2))));[(setattr(q.inputs['Specular IOR Level'],'default_value',0),0) for q in WM.node_tree.nodes if q.type=='BSDF_PRINCIPLED'];wo=cap(0,WM,'world') # a sea seen this flat mirrors the sun as one white column: keep it a sheen
n=N('weather');p=n.pos();q=n.scale(p,1/5200.);wv=n.n('TexNoise');wv.inputs['Scale'].default_value=.7;wv.inputs['Detail'].default_value=4;n.l(q,wv.inputs['Vector']);ad=n.n('VectorMath',operation='MULTIPLY_ADD');n.l(wv.outputs[1],ad.inputs[0]);ad.inputs[1].default_value=(1.5,1.5,0);n.l(q,ad.inputs[2]);a=n.noise(1.7,14,ad.outputs[0],.64);b_=n.noise(.42,5,q,.5);kk=n.math('ADD',n.math('MULTIPLY',a,.8),n.math('MULTIPLY',b_,.55));k,su=rim_(n)
CMt=n.bsdf((.93,.94,.96),.9,bump=kk,bs=1,bd=260,alpha=n.ramp(kk,.625,.76),emit=AIRC(n,su),es=n.math('MULTIPLY',n.math('POWER',k,2.4),n.math('ADD',.30,n.math('MULTIPLY',su,1.1))));cl_=cap(34,CMt,'weather')
for o in(cl_,wo):o.visible_shadow=False
print('world',DIP,time.time()-t0)
# ---- your gallery: an open gun deck, its frame, its two twin guns
EZ=4.2;s=S();FL=armour('floor',(.20,.215,.235),.34,.55,1/4.2,1.2);b=FB()
for i in range(-9,9):
    for j in range(-8,3):
        k=.75+.5*R();x,y=i*2+1,EZ-1.02-j*2-3.0;b.box(T(x,EZ-.75-(j+8)*2-1,-.2),1.965,1.965,.2,(k,k,k))
b.obj('floor',FL);s.dk.box(T(0,-7,-.8),44,24,.55,(.3,.3,.3));s.dk.box(T(0,EZ-.1,-3),44,.8,2.9)
hz=FB();hb=FB()
for i in range(56):x=-19.6+i*.7;(hz if i%2 else hb).quad(*[(x+a,f,.012) for a,f in((0,EZ-.72),(.7,EZ-.72),(1.05,EZ-.02),(.35,EZ-.02))])
hz.obj('hzy',flat('hzy',(.78,.42,.03),.5));hb.obj('hzb',flat('hzb',(.02,.02,.022),.5));s.c.box(T(0,EZ+.02,.02),40,.07,.07,(.30,.30,.30))
for i in range(-9,10):s.c.box(T(i*2,EZ-1.0,.0),.5,.06,.02,(.6,.6,.6))
for sx in(-1,1): # guide lamps set in the floor
    for j in range(5):s.w.box(T(sx*3.0,EZ-1.8-j*1.5,.0),.12,.4,.015,(.5,.5,.5))
s.done('gal')
def pillar(sx):
    s=S();M=T(sx*9.5,EZ-.2,0);bx(s.gm,M,0,0,0,2.6,2.2,1.0,(1,1,1),ch=.25);bx(s.gm,M,0,0,1.0,1.9,1.7,8.5,(1,1,1),ch=.1);greeb(s,M@Matrix.Translation((0,-.85,1.1)),1.8,7.2,60,.25,hi=.9,lo=.08)
    for z in(2.4,4.6,6.8):bx(s.lt,M,0,0,z,2.15,1.95,.28,(1,1,1),ch=.05)
    s.c.box(M@Matrix.Translation((-sx*.98,-.3,.9)),.06,.14,6.4,(1.2,1.2,1.2));s.r.box(M@Matrix.Translation((-sx*.5,-1.0,3.5)),.12,.06,.12,(.5,.5,.5));bx(s.b['blue'],M,0,-.90,5.2,1.0,.12,1.3,(1,1,1));s.done('pil')
def pillarx(sx):
    s=S();M=T(sx*9.5,EZ-.2,0);bx(s.gm,M,0,0,0,2.6,2.2,1.0,(.7,.7,.7),ch=.25)
    for _ in range(40):x,y=(R()-.5)*1.8,(R()-.5)*1.6;cyl(s.dk,M,(x,y,.9),(x+(R()-.5)*.9,y+(R()-.5)*.9,1.2+2.0*R()**1.7),.05,.03,5)
    for _ in range(30):s.b['gm' if R()<.6 else 'dk'].box(T(sx*(9.2-2.8*R()**1.5),EZ-.3-2*R(),.05+.4*R()*R(),R()*3)@Matrix.Rotation(R()*2,4,'X'),.2+.8*R(),.08,.2+.6*R(),((k:=.4+.5*R()),k,k))
    for _ in range(10):s.f.box(M@Matrix.Translation(((R()-.5)*1.7,-.9*R(),1.0+R())),.08,.08,.06,(.6,.6,.6))
    s.done('pilx');point((sx*9.2,EZ-1.2,1.6),(1,.38,.1),60,.2)
def beam_(sx,whole=True):
    s=S();M=T(sx*4.9,EZ-.2,6.0);bx(s.gm,M,0,0,0,9.85,1.7,1.15,(1,1,1),ch=.2);greeb(s,M@Matrix.Translation((0,-.85,.05)),9.6,1.0,80,.25,hi=1.2,lo=.08);[bx(s.lt,M,x,0,-.06,.4,1.86,1.28,(1,1,1)) for x in np.arange(-4.4,4.6,2.2)];s.c.box(M@Matrix.Translation((0,.55,-.07)),9.6,.10,.06,(1.2,1.2,1.2))
    for x in np.arange(-3.3,3.4,2.2):s.c.box(M@Matrix.Translation((x,-.1,-.05)),1.1,.35,.05,(1,1,1));area((sx*4.9+x,EZ-.3,5.9),(sx*4.9+x,EZ-1.6,0),(.70,.85,1),46,1.,.35)
    s.done('beam')
def beamx(sx):
    s=S();M=T(sx*8.7,EZ-.4,5.7)@Matrix.Rotation(sx*.95,4,'Y')@Matrix.Translation((-sx*2.9,0,0));bx(s.gm,M,0,0,0,5.8,1.6,1.0,(.7,.7,.7),ch=.2);greeb(s,M@Matrix.Translation((0,-.8,.05)),5.6,.9,40,.22,hi=1.,lo=.08);p=M@Vector((-sx*2.9,0,.5))
    for _ in range(12):cyl(s.dk,I,tuple(p+Vector((.4*(R()-.5),.8*(R()-.5),.5*(R()-.5)))),tuple(p+Vector((-sx*.9*R(),.9*(R()-.5),-1.3*R()))),.03,.02,5)
    s.done('beamx')
def mygun(sx):
    s=S();M=T(sx*5.3,1.25,0,-sx*.06*-1);s.dk.lathe(M,[(1.35,0),(1.3,.14),(1.05,.2),(.95,.45)],36);s.c.lathe(M,[(1.32,.05),(1.36,.08),(1.32,.11)],36,(.6,.6,.6));bx(s.gm,M,0,-.1,.45,1.9,1.9,.75,(1.2,1.2,1.2),ch=.2);[greeb(s,M@Matrix.Rotation(a*math.pi/2,4,'Z')@Matrix.Translation((0,-(.95 if a%2 else 1.05),.47)),1.7,.7,6,.05,hi=.6,lo=.12) for a in range(4)]
    for q in(-1,1):
        bx(s.gm,M,q*.86,-.1,.85,.26,1.6,.95,(1.2,1.2,1.2),ch=.08);s.b['blue'].box(M@Matrix.Translation((q*.86,-.1,1.16)),.275,1.40,.22,(1,1,1));[s.dk.lathe(M@Matrix.Translation((q*1.0,-.1+y_,z_))@Matrix.Rotation(q*math.pi/2,4,'Y'),[(.035,0),(.03,.02),(.001,.022)],8) for y_ in(-.7,-.35,0,.35,.7) for z_ in(.95,1.68)];s.lt.box(M@Matrix.Translation((q*.86,-.1,1.44)),.285,1.40,.03,(1.5,1.5,1.5));greeb(s,M@Matrix.Translation((q*.86,-.1,.9))@Matrix.Rotation(q*math.pi/2,4,'Z')@Matrix.Translation((0,-.13,0)),1.5,.8,0,.025);a=Vector((q*.42,.3,1.42));d=Vector((0,math.cos(.13),math.sin(.13)));cyl(s.dk,M,a-d*1.1,a+d*.55,.27,.25,24);cyl(s.lt,M,a+d*.55,a+d*1.3,.20,.18,24);cyl(s.gm,M,a+d*1.3,a+d*3.3,.125,.11,24,(1.7,1.7,1.7));cyl(s.dk,M,a+d*3.0,a+d*3.55,.17,.17,24);[cyl(s.lt,M,a+d*z,a+d*(z+.07),.155,.155,24) for z in(1.6,1.9,2.2,2.5)];s.c.box(M@Matrix.Translation(a-d*.4+Vector((0,0,.26))),.08,.7,.04,(1,1,1))
    bx(s.dk,M,0,-.75,1.15,.7,.5,.65,ch=.1);s.c.box(M@Matrix.Translation((0,-1.01,1.4)),.46,.03,.26,(.8,.8,.8));s.done('mygun')
def mygunx(sx):
    s=S();M=T(sx*5.3,1.25,0);s.dk.lathe(M,[(1.35,0),(1.3,.14),(1.05,.2),(.8,.3),(.01,.2)],36,(.7,.7,.7))
    for _ in range(36):x,y=(R()-.5)*1.5,(R()-.5)*1.5;cyl(s.dk,M,(x,y,.2),(x+(R()-.5)*.8,y+(R()-.5)*.8,.35+.9*R()**1.6),.05,.03,5)
    for _ in range(16):s.b['gm' if R()<.6 else 'blue'].box(M@Matrix.Translation(((R()-.5)*3.2,(R()-.5)*2.4,.04+.3*R()*R()))@Matrix.Rotation(R()*3,4,'Z')@Matrix.Rotation(R()*1.5,4,'X'),.2+.6*R(),.07,.2+.5*R(),((k:=.4+.6*R()),k,k))
    for _ in range(10):s.f.box(M@Matrix.Translation(((R()-.5)*1.3,(R()-.5)*1.3,.3+.4*R())),.07,.07,.05,(.6,.6,.6))
    cyl(s.gm,M,(-.6,-1.1,.16),(1.5,.9,.16),.125,.11,20);s.done('mygunx');point((sx*5.3,.9,1.),(1,.38,.1),40,.2)
for i,(a,b_) in enumerate(((lambda:pillar(-1),lambda:pillarx(-1)),(lambda:beam_(-1),lambda:beamx(-1)),(lambda:pillar(1),lambda:pillarx(1)),(lambda:beam_(1),lambda:beamx(1)),(lambda:mygun(-1),lambda:mygunx(-1)),(lambda:mygun(1),lambda:mygunx(1)))):
    with layer(f'm{i}'):a()
    with layer(f'm{i}_x'):b_()
s=S()
for sx in(-1,1): # consoles, crates, ammunition
    M=T(sx*7.9,2.6,0,sx*.5);bx(s.gm,M,0,0,0,1.5,.8,.85,(1,1,1),ch=.08);p=M@Matrix.Translation((0,-.15,.85))@Matrix.Rotation(.45,4,'X');s.dk.box(p,1.45,.7,.06);[s.c.box(p@Matrix.Translation((x,-.05,.06)),.38,.42,.01,(.5,.5,.5)) for x in(-.45,0,.45)];greeb(s,M@Matrix.Translation((0,-.4,.05)),1.4,.7,24,.08,hi=.5,lo=.05)
    for q in range(4):c=T(sx*(3.5+q*.32),2.75,0);s.dk.lathe(c,[(.13,0),(.13,.5),(.10,.6),(.02,.78)],16,(1.6,1.6,1.6));s.b['blue'].lathe(c,[(.135,.38),(.135,.46)],16)
s.done('cons');area((0,-2,7),(0,1,0),(.62,.78,1),130,16,6);hitmat();print('gallery',time.time()-t0)
# ---- stars, the milky way, dust; the sun on the rim; the world's own light from below
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;n=N.__new__(N);n.m=None;n.t=w.node_tree;n.t.nodes.clear();tc=n.n('TexCoord').outputs['Generated'];o=n.n('OutputWorld')
def stars(sc_,th,br):vo=n.n('TexVoronoi');vo.inputs['Scale'].default_value=sc_;n.l(tc,vo.inputs['Vector']);b=n.n('RGBToBW');n.l(vo.outputs['Color'],b.inputs[0]);return n.math('MULTIPLY',n.ramp(vo.outputs['Distance'],th,th*.25),n.math('MULTIPLY',n.math('POWER',b.outputs[0],7.),br))
bn=n.n('VectorMath',operation='DOT_PRODUCT');n.l(tc,bn.inputs[0]);bn.inputs[1].default_value=(.55,.12,.80);bd=n.math('SUBTRACT',bn.outputs['Value'],.33);g=n.ramp(n.math('ABSOLUTE',bd),.30,0);cl2=n.noise(5,10,tc,.66);mw=n.math('MULTIPLY',n.math('POWER',g,2.),n.ramp(cl2,.40,.78));nb=n.noise(2.2,9,tc,.6);c=n.mix(n.ramp(nb,.4,.75),(.030,.045,.10),(.22,.085,.055));c=n.mix(1,c,n.mix(mw,(.05,.06,.09),(1.3,1.2,1.25)),'MULTIPLY');st=n.math('ADD',stars(150,.055,26),n.math('ADD',stars(330,.10,7),n.math('MULTIPLY',mw,stars(620,.22,3.))));c=n.mix(1,c,n.mix(n.math('MINIMUM',st,1),(0,0,0),(1,.95,.90)),'ADD');sz=n.n('SeparateXYZ');n.l(tc,sz.inputs[0]);el=n.math('ADD',sz.outputs[2],math.sin(math.radians(DIP)));su=n.n('VectorMath',operation='DOT_PRODUCT');n.l(tc,su.inputs[0]);su.inputs[1].default_value=tuple(SUND);sw_=n.math('POWER',n.ramp(su.outputs['Value'],.55,1),5.);gl2=n.math('POWER',n.ramp(el,.030,0),2.6);c=n.mix(1,c,n.mix(n.math('MULTIPLY',gl2,.85),(0,0,0),n.mix(sw_,(.08,.34,1.3),(2.6,1.6,.9))),'ADD');fl2=n.math('POWER',n.ramp(su.outputs['Value'],.80,1.),26.);c=n.mix(1,c,n.mix(fl2,(0,0,0),(1.6,.95,.5)),'ADD');bg=n.n('Background');n.l(c,bg.inputs[0]);bg.inputs[1].default_value=1;n.l(bg.outputs[0],o.inputs[0])
sun(tuple(-SUND+Vector((0,0,-.16))),arg('sun','9'),(1,.86,.68),.006);f=sun((.55,.72,-.42),arg('fill','3.8'),(.80,.88,1),.25);sun((-.2,.1,1),arg('up','.45'),(.40,.60,1),.9)
bpy.ops.mesh.primitive_uv_sphere_add(radius=170,location=SUND*30000);bpy.context.object.data.materials.append(glow('sund',(1,.90,.74),260));bpy.context.object.visible_diffuse=bpy.context.object.visible_glossy=False
if view in EYES:duelcam(view)
elif view=='tee':duelcam('wide')
elif view=='air':viewcam((-150,-40,90),(20,160,0),60)
elif view=='ship':viewcam((10,30,12),(0,130,8),44)
up_=['prow','turret','hangar','bridge','mast','engines'];S1=set(up_)|{'hull','plume'}|{f'm{i}' for i in range(6)}
if 'mid' in sys.argv:S1={'hull','prow','turret_x','hangar_x','bridge','mast_x','engines','plume','m0_x','m1_x','m2','m3','m4_x','m5'}
if 'late' in sys.argv:S1={'hull','cannon'}|{k+'_x' for k in up_}|{'m0','m1','m2','m3','m4','m5'}
for k,v in LAY.items():
    for o in v:o.hide_render=k not in S1
W,Hh,SPP=int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]);print('built',time.time()-t0,len(bpy.data.objects))
if 'bake' in sys.argv:
    bake('space',OUT,['hull','plume']+up_+[f'm{i}' for i in range(6)],('hull','plume','cannon','rock0','rock1')+tuple(up_)+tuple(k+'_x' for k in up_),tuple(f'm{i}' for i in range(6))+tuple(f'm{i}_x' for i in range(6)),{**{k+'_x':(k,)+(('plume',) if k=='engines' else ()) for k in up_+[f'm{i}' for i in range(6)]},'cannon':up_+['plume']},lift=True,extra=dict(crew=[]));sys.exit()
if __name__=='__main__' and 'nolook' not in sys.argv:render(sys.argv[2],W,Hh,SPP,passes='exr' in sys.argv,exposure=arg('exp','0'));print('done',time.time()-t0)
