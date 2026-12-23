# ---------- the castle on its scarp
FC=Matrix.Rotation(math.pi/2,4,'X');G0=lambda x,d:float(land(np.array([x]),np.array([d]))[0])
SW=W(ash);SD=W(ashd);SL=W(dk)
def rtower(x,d,r,z0,h,roof=None,hoard=False,nl=3,flag=None,mat=ash):
    lathe((x,d,z0),[(r*1.14,0),(r*1.14,3),(r*1.0,7),(r,h-6),(r*1.0,h-5.6),(r*1.16,h-3.2),(r*1.16,h),(r*1.0,h),(r*1.0,h-1)],mat,40,smooth=False)
    m=max(8,int(r*1.16*6.283/3.4))
    for i in range(m*2): # corbels
        a=i/m/2*6.283;SD.mbox(T(x,d,z0+h-5.4,a)@Matrix.Translation((r*1.08,0,0)),1.6,.8,2.3)
    for i in range(m):a=i/m*6.283;SW.mbox(T(x,d,z0+h,a)@Matrix.Translation((r*1.09,0,0)),1.1,1.9,2.2)
    for k in range(nl):
        for j in range(5):
            a=-math.pi/2+(j-2)*.62+(k%2)*.31;SL.mbox(T(x,d,z0+10+k*(h-20)/max(1,nl-1),a)@Matrix.Translation((r*1.0,0,0)),.5,.55,3.4)
    if roof:
        lathe((x,d,z0+h-1),[(r*.98,0),(r*.98,3.4)],mat,36,smooth=False);lathe((x,d,z0+h+2.2),[(r*1.28,-.3),(r*1.18,.5),(r*.86,r*.95),(r*.44,r*2.1),(.25,r*3.3),(0,r*3.35)],roof,40);lathe((x,d,z0+h+2.2+r*3.3),[(.12,0),(.5,.5),(.12,1),(.1,5.5),(0,5.6)],gold,10)
        if flag is not None:banner((x,d,z0+h+2.2+r*3.3+5.3),7.5,2.8,cloth('f%d'%flag,CL[flag]),18,1,int(x*7+d))
def wall(a,b,z0,h,th=4.5):
    a,b=Vector((*a,0)),Vector((*b,0));v=b-a;L=v.length;r=math.atan2(v.y,v.x);M=T(a.x,a.y,z0,r);SW.mbox(M@Matrix.Translation((L/2,0,-14)),L,th,h+14);SD.mbox(M@Matrix.Translation((L/2,0,h-2.2)),L,th+1.8,1.0);n_=int(L/3.6)
    for i in range(n_):
        for s in(-1,1):SW.mbox(M@Matrix.Translation(((i+.5)*L/n_,s*(th/2+.4),h)),2.0,.9,2.2)
        SD.mbox(M@Matrix.Translation(((i+.5)*L/n_,-(th/2+.55),h-3.8)),.8,1.0,1.7)
    for i in range(int(L/9)):SL.mbox(M@Matrix.Translation(((i+.5)*9+1,-(th/2),h*.52)),.5,.3,3.2)
    for i in range(1,int(L/22)):SD.mbox(M@Matrix.Translation((i*22,-(th/2+.8),-14)),3.0,2.6,h+6)
Z=BY+57
C=[(-168,508),(-96,474),(-14,464),(62,472),(132,506),(142,590),(60,640),(-90,640),(-176,590)];hc=[23,21,0,21,23,22,22,22,22]
for i,(x,d) in enumerate(C):
    x2,d2=C[(i+1)%len(C)]
    if i==1:wall((x,d),(-32,463.5),Z,20)
    elif i==2:wall((6,463.5),(x2,d2),Z,20)
    else:wall((x,d),(x2,d2),Z,20)
    if i!=2:rtower(x,d,11.5 if i in(0,4) else 9.6,Z-14,48 if i in(0,4) else 42,tile if i in(0,1,3,4,6,7) else None,flag=(2,0,None,1,3,None,0,1,None)[i],nl=3)
# the gatehouse, its doors open to the road
for s in(-1,1):rtower(-13+s*13.5,459,8.4,Z-15,50,tile,flag=2,nl=3)
SW.mbox(T(-13,462,Z-14),19,15,46);[SW.mbox(T(-13+k*3.2,454.8,Z+32),1.9,.9,2.2) for k in range(-3,4)];SD.mbox(T(-13,454.4,Z+29.6),20,1.6,1.1)
lathe((-13,454.3,Z+2.6),[(0,0),(5.2,0),(5.4,-.1)],dk,36,FC);SL.mbox(T(-13,454.4,Z-9),10.4,.2,11.6);o=stand('large_castle_door',(-13,454.0,Z-8),h=15);q=W(wdk);[q.box(-13+k*1.5,453.9,Z-3+0,.32,.32,10) for k in range(-3,4)];[q.box(-13,453.9,Z+z,10,.32,.32) for z in(-1,1.5,4)];q.done(0)
for s in(-1,1):banner((-13+s*7.9,453.2,Z+27),4.6,17,cloth('gb2',CL[2]),0,.12,3+s,True)
[SL.mbox(T(-13+k*5,454.3,Z+16),.9,.2,4.6) for k in(-1,0,1)]
# the great keep and the hall behind it
kx,kd=4,556;SW.mbox(T(kx,kd,Z-10),54,46,84);SD.mbox(T(kx,kd,Z+70),57.5,49.5,1.6);[SW.mbox(T(kx+k*3.7,kd+s*24.4,Z+74),2.1,.9,2.5) for k in range(-7,8) for s in(-1,1)];[SW.mbox(T(kx+s*28.4,kd+k*3.7,Z+74),.9,2.1,2.5) for k in range(-6,7) for s in(-1,1)];SW.mbox(T(kx,kd,Z+71),57.5,49.5,3)
for sx in(-1,1):
    for sd in(-1,1):rtower(kx+sx*28,kd+sd*24,7.6,Z-10,98 if sd<0 else 104,slate,flag=(0 if sx<0 else 2) if sd<0 else None,nl=5)
for k in(-1,0,1):
    for z in(20,42):
        SL.mbox(T(kx+k*13,kd-23.2,Z+z),3.4,.5,8.5);lathe((kx+k*13,kd-23.45,Z+z+8.5),[(0,0),(1.7,0)],dk,20,FC);SD.mbox(T(kx+k*13,kd-23.4,Z+z-1),5.6,1.2,1);SD.mbox(T(kx+k*13,kd-23.5,Z+z+1),.5,.5,9)
[SD.mbox(T(kx+k*9.5,kd-23.8,Z-10),2.4,2.2,72) for k in(-2,2)]
def gable(x,d,z,w,dp,h,rh,mat,wl,rot=0,over=1.4): # a pitched roof, ridge along x
    M=T(x,d,z,math.radians(rot));wl.mbox(M,w,dp,h);v=[M@Vector(p) for p in((-w/2-over,-dp/2-over,h-.9),(w/2+over,-dp/2-over,h-.9),(w/2+over,0,h+rh),(-w/2-over,0,h+rh),(w/2+over,dp/2+over,h-.9),(-w/2-over,dp/2+over,h-.9))];o=mesh('rf',v,[(0,1,2,3),(3,2,4,5)],mat);m=o.modifiers.new('s','SOLIDIFY');m.thickness=.7;m.offset=0
    return M,[M@Vector(p) for p in((-w/2,-dp/2,h),(-w/2,dp/2,h),(-w/2,0,h+rh-.5),(w/2,-dp/2,h),(w/2,dp/2,h),(w/2,0,h+rh-.5))]
for x,d,w,dp,h,rh,rot in((-84,552,62,24,34,18,4),(82,560,50,22,28,16,-6),(-120,596,40,20,24,14,20),(-60,520,34,15,17,10,8),(66,516,36,15,17,10,-8)):
    M,g=gable(x,d,Z-4,w,dp,h,rh,tile if h<30 else slate,SW,rot);mesh('gb',g,[(0,2,1),(3,4,5)],ash);[SL.mbox(M@Matrix.Translation(((k+.5)*7-w/2+2,-dp/2-.1,h*.45)),1.5,.3,h*.3) for k in range(int((w-3)/7))]
rtower(-52,590,6.4,Z,112,slate,flag=1,nl=5) # the watch turret
SW.done(.16,1);SD.done(.12,1);SL.done(0)
# ---------- the bridge: the king's road over the river, and up to the gate
road=tmat('cobblestone_floor_08',.13,(1.25,1.08,.84),.95,.5,.1,obj=False);BRx=176
def path(P,w,mat,lift=.22):
    c=CubicSpline(np.r_[0,np.cumsum(np.hypot(*np.diff(np.array(P,float),axis=0).T))],np.array(P,float));L=c.x[-1];t=np.linspace(0,L,int(L/2.5));p=c(t);dv=c(t,1);nn=np.stack([-dv[:,1],dv[:,0]],1);nn/=np.linalg.norm(nn,axis=1,keepdims=True);U=np.linspace(-w/2,w/2,5);X=p[:,None,0]+nn[:,None,0]*U;D=p[:,None,1]+nn[:,None,1]*U;H=land(X,D);H=np.maximum(H,H.mean(1,keepdims=True)-.4)+lift;sheet(np.stack([X,D,H],-1),mat);return p
q=W(ashd);a0,a1=(BRx-16,290),(BRx+62,436);v=Vector((a1[0]-a0[0],a1[1]-a0[1],0));L=v.length;Mb=T(*a0,0,math.atan2(v.y,v.x));na=9;dz=BY+3.2;xs=np.linspace(0,L,141);span=L/na;bk=B()
def hb(u):return dz+3.2*math.sin(u/L*math.pi)
for s in(-4.6,4.6):
    for i in range(140):
        for u0,u1 in((xs[i],xs[i+1]),):
            def low(u):k=(u%span)/span;e=abs(2*k-1);return WL-3 if e>.78 else WL+.2+(hb(u)-1.6-WL)*math.sqrt(max(0,1-(e/.78)**2))
            um=(u0+u1)/2;lo=low(um);p=[Mb@Vector((u0,s,lo)),Mb@Vector((u1,s,lo)),Mb@Vector((u1,s,hb(u1)+1.5)),Mb@Vector((u0,s,hb(u0)+1.5))];bk.quad(*[tuple(z) for z in p]);q0=[Mb@Vector((u0,-4.6,lo)),Mb@Vector((u1,-4.6,lo)),Mb@Vector((u1,4.6,lo)),Mb@Vector((u0,4.6,lo))]
            if s>0:bk.quad(*[tuple(z) for z in q0])
bk.obj('bridge',ashd);sheet(np.array([[tuple(Mb@Vector((u,s,hb(u)))) for s in(-4.5,4.5)] for u in xs]),road)
for i in range(1,na):
    for s in(-1,1):q.mbox(Mb@Matrix.Translation((i*span,s*5.6,WL-3))@Matrix.Rotation(math.pi/4,4,'Z'),3.8,3.8,hb(i*span)-WL+4.8)
for s in(-1,1):[q.mbox(Mb@Matrix.Translation((u,s*4.6,hb(u)+1.4)),2.9,.9,.35) for u in np.arange(1.5,L,3)]
q.done(.12,1)
path([(BRx+62,436),(236,452),(222,462),(196,452)],7.5,road);path([(BRx-16,290),(154,272),(158,250),(170,205),(210,160)],8,road)
[path(p,w,road) for p,w in(([(236,452),(280,474),(330,480),(420,470)],7),([(300,474),(310,520),(300,590)],6))]
# the ramp: up the face of the scarp to the gate
q=W(ash);qd=W(ashd);p0,p1=Vector((196,446,BY+7)),Vector((3,447,Z-8));ns=26;v=p1-p0;ra=math.atan2(v.y,v.x);sl=math.hypot(v.x,v.y)/ns
for i in range(ns):
    a=p0+v*((i+.5)/ns);M=T(a.x,a.y,0,ra);q.mbox(M@Matrix.Translation((0,0,BY-3)),sl+.1,9,a.z-BY+3);qd.mbox(M@Matrix.Translation((0,4.9,a.z-1.6)),sl+.1,.9,.8);qd.mbox(M@Matrix.Translation((0,4.9,a.z-.9)),sl+.1,.8,1.2);[q.mbox(M@Matrix.Translation(((k-.5)*sl/2,4.9,a.z+.3)),sl/2*.55,.9,1.5) for k in(0,1)]
    if i%5==2:qd.mbox(M@Matrix.Translation((0,5.2,BY-3)),3.2,2.6,a.z-BY-1)
q.box(-6,449,Z-18,24,12,10);q.done(.1,1);qd.done(.1,1)
# ---------- the town along the road
pl=[pm('plas%d'%i,c,.9,var=.16) for i,c in enumerate(((.66,.56,.40),(.70,.62,.48),(.60,.44,.27),(.64,.58,.50)))];tw=W(wdk);WL_=[W(m) for m in pl];ST=W(ashd);wn=W(pm('pane',(.05,.06,.07),.2))
def housex(x,d,w,dp,st,rot,k):
    z=G0(x,d)-1.0;M=T(x,d,z,math.radians(rot));ST.mbox(M,w,dp,4.2);h=4.2;W_=WL_[k%4];ov=0
    for f in range(st):
        ov+=.45;ww,dd=w+ov*2*.6,dp+ov*2;W_.mbox(M@Matrix.Translation((0,0,h)),ww,dd,3.2);fy=-dd/2-.06
        [tw.mbox(M@Matrix.Translation((0,fy,h+zz)),ww+.1,.22,.34) for zz in(0,2.95)];nb=max(2,int(ww/2.6))
        for i in range(nb+1):tw.mbox(M@Matrix.Translation((-ww/2+i*ww/nb,fy,h)),.32,.22,3.2)
        for i in range(nb):
            cx=-ww/2+(i+.5)*ww/nb
            if (i+f+k)%3:wn.mbox(M@Matrix.Translation((cx,fy,h+1.0)),1.2,.16,1.5);tw.mbox(M@Matrix.Translation((cx,fy-.03,h+1.65)),1.3,.14,.13)
            else:
                for sg in(-1,1):p0=M@Vector((cx-sg*ww/nb/2,fy,h+.2));p1=M@Vector((cx+sg*ww/nb/2,fy,h+3.0));tw.beam(p0,p1,.26,.2)
        for sx in(-1,1):[tw.mbox(M@Matrix.Translation((sx*(ww/2+.05),-dd/2+i*dd/3,h)),.22,.32,3.2) for i in range(4)]
        h+=3.2
    ww,dd=w+ov*1.2,dp+ov*2;rh=dd*.62;v=[M@Vector(p) for p in((-ww/2-.8,-dd/2-.9,h-.7),(ww/2+.8,-dd/2-.9,h-.7),(ww/2+.8,0,h+rh),(-ww/2-.8,0,h+rh),(ww/2+.8,dd/2+.9,h-.7),(-ww/2-.8,dd/2+.9,h-.7))];o=mesh('hr',v,[(0,1,2,3),(3,2,4,5)],tile if k%5 else slate);m=o.modifiers.new('s','SOLIDIFY');m.thickness=.4;mesh('hg',[M@Vector(p) for p in((-ww/2,-dd/2,h),(-ww/2,dd/2,h),(-ww/2,0,h+rh-.3),(ww/2,-dd/2,h),(ww/2,dd/2,h),(ww/2,0,h+rh-.3))],[(0,2,1),(3,4,5)],pl[k%4])
    ST.mbox(M@Matrix.Translation((ww*.3,dd*.12,h)),1.5,1.5,rh+2.6);tw.mbox(M@Matrix.Translation((-ww*.22,-dp/2-.1,0)),1.7,.3,3.4)
rr=random.Random(12);hs=[]
def tryh(x,d,rot,big=1):
    w,dp=rr.uniform(8,12)*big,rr.uniform(8,10.5)*big
    if any(math.hypot(x-a,d-b)<11.5*big for a,b in hs):return
    hs.append((x,d));housex(x,d,w,dp,rr.choice((1,2,2)),rot+rr.uniform(-7,7),rr.randrange(20))
for i in range(130):
    t=rr.random();x=232+t*230+rr.uniform(-6,6);d=446+rr.uniform(-1,1)*30*(1+t*.5)+t*26+(rr.random()**2)*70;ry=float(rd(np.array([x]),np.array([d]))[0])
    if ry<34 or abs(d-(440+36*min(1,t*1.6)))<9:continue
    tryh(x,d,rr.choice((-8,4,14,86)))
for i in range(60):
    x=rr.uniform(-470,-215);d=rr.uniform(380,560)
    if float(rd(np.array([x]),np.array([d]))[0])<40:continue
    if len([1 for a in hs if a[0]<0])>16:break
    tryh(x,d,rr.choice((0,12,80)))
# the church
cx,cd=338,520;cz=G0(cx,cd)-1;q=W(ash);M,g=gable(cx,cd,cz,34,15,15,11,slate,q,-6);mesh('cg',g,[(0,2,1),(3,4,5)],ash);q.box(cx-22,cd-2,cz,11,11,34,-6);q.done(.15,1);v=[(cx-22+a*6.3,cd-2+b*6.3,cz+34) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]+[(cx-22,cd-2,cz+66)];mesh('spire',v,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],slate);[wn.mbox(M@Matrix.Translation((k*6-12,-7.6,4)),1.6,.3,7) for k in range(5)];wn.box(cx-22,cd-7.7,cz+26,2.4,.3,5,-6)
[q.done(.03,1) for q in WL_];tw.done(0);ST.done(.08,1);wn.done(0)
