# ---------- the court: flagstones heaved and drowned at the edges
def slab(M,w,d,h,mat_b):mat_b.mbox(M,w,d,h)
F1,F2=W(FLAG),W(SB);s_=6.1;ne=int(HW_*2/s_)+4;HB=(3*PITCH+13)/2
for i in range(-ne//2-2,ne//2+3):
    for j in range(-ne//2-2,ne//2+3):
        x,d=i*s_,CD+j*s_;q=float(court_d(np.array(x),np.array(d)))
        if max(abs(x),abs(d-CD))<HB+2.2:continue
        nn_=float(vnoise(np.array([x]),np.array([d]),26,41)[0]);e=ss(-26,14,q+nn_*12)
        if q>16 or rr.random()<.72*float(ss(.35,1,e)):continue
        tl=1.0+11*float(e);dz=-3.4*float(e)**1.5*rr.uniform(.6,1.2)+rr.uniform(-.09,.09);M=T(x+rr.uniform(-.1,.1),d+rr.uniform(-.1,.1),BY-1.5+dz-.12,rr.uniform(-.02,.02)*(1+8*float(e)))@Matrix.Rotation(math.radians(rr.gauss(0,tl*.42)),4,'X')@Matrix.Rotation(math.radians(rr.gauss(0,tl*.42)),4,'Y');(F1 if rr.random()<.7 else F2).mbox(M,s_-.16,s_-.16,1.5)
F1.done(.16,2);F2.done(.16,2);q=W(EM);q.box(0,CD,BY-6,2*HW_-14,2*HW_-14,5.45);q.done(1,1)
# the board itself: one clear slab, nine tiles, plain until somebody claims one
bs=W(mossy('mossy_rock',.075,(.62,.62,.54),.72,key='bd',streak=.2));bs.box(0,CD,BY-1.6,2*HB+2.2,2*HB+2.2,1.37);bs.box(0,CD,BY-1.4,2*HB,2*HB,1.3);bs.done(.22,2)
def polish(tex,k,a,b,nm,rough=.22):
    n=N(nm);p=n.pos();i=n.img(TX(tex),p,k);v=n.ramp(n.noise(.16,8,p,.7),.44,.56);v2=n.math('SUBTRACT',1,n.ramp(n.math('ABSOLUTE',n.math('SUBTRACT',n.noise(.22,6,p,.6),.5)),.0,.013 if nm in('tb','tr') else .022));c=n.mix(v,a,b);c=n.mix(n.math('MULTIPLY',v2,.22 if nm=='tr' else .55),c,(.80,.76,.66) if nm!='tw' else (.42,.40,.36));c=n.mix(.25,c,n.mix(1,i,(1.2,1.2,1.2) if nm=='tw' else (.12,.12,.13) if nm=='tb' else (.55,.10,.06) if nm=='tr' else (.08,.45,.22),'MULTIPLY'));m=n.bsdf(c,rough,bump=n.noise(2.2,5,p),bs=.08,bd=.05);return m
TM=[polish('marble_01',.08,(.80,.77,.68),(.66,.62,.52),'tw',.25),polish('granite_tile_03',.08,(.006,.006,.008),(.018,.018,.022),'tb',.13),polish('granite_tile_03',.08,(.42,.060,.030),(.27,.030,.018),'tr',.2),polish('marble_01',.08,(.035,.27,.13),(.015,.15,.075),'tg',.2)]
PLN=mossy('monastery_stone_floor',.07,(1.25,1.18,1.02),.84,key='plain') if False else mossy('mossy_sandstone',.11,(2.35,2.22,1.95),.92,key='plain',streak=.12);IN=pm('inlay',(.72,.50,.20),.3,1,var=.25);JM=mossy('mossy_rock',.1,(.42,.42,.34),.66,key='jo')
for q_ in range(5):
    for sd,h in SIDES.items():
        with layer(f'f{q_}_{sd}'):
            jo=W(JM);o=q_-1
            for i,(x,d) in enumerate(SPOT):
                jo.box(x,d,BY-.12,h+1.5,h+1.5,.10)
                if o<0:
                    q=W(PLN);q.box(x,d,BY-.2,h,h,.45);q.done(.16,2);ck=W(pm('crack',(.05,.055,.03),1));cr=random.Random(i*7+3);pt=Vector((x-h/2*cr.uniform(.2,.9),d-h/2,BY+.255));a=cr.uniform(.9,1.4)
                    for _ in range(14):
                        a+=cr.uniform(-.55,.55);a=min(2.3,max(.6,a));q2=pt+Vector((math.cos(a),math.sin(a),0))*1.0
                        if abs(q2.x-x)>h/2 or abs(q2.y-d)>h/2:break
                        ck.beam(pt,q2,.10*cr.uniform(.5,1.5),.012);pt=q2
                    ck.done(0)
                else:q=W(IN);q.box(x,d,BY-.2,h+.02,h+.02,.44);q.done(.05,1);q=W(TM[o]);q.box(x,d,BY-.2,h-1.1,h-1.1,.62);[q.box(x+s*(h/2-.12),d,BY-.2,.34,h,.56) for s in(-1,1)];[q.box(x,d+s*(h/2-.12),BY-.2,h,.34,.56) for s in(-1,1)];q.done(.07,2)
            jo.done(0)
for sx in(-1,1): # stone balls on their plinths at the board's corners
    for sd in(-1,1):x,d=sx*(HB+5.2),CD+sd*(HB+5.2);q=W(ST);q.box(x,d,BY-.5,4.6,4.6,2.0,4);q.box(x,d,BY+1.5,3.6,3.6,.7,4);q.done(.2,2);lathe((x,d,BY+2.1),[(1.0,0),(1.2,.3)]+[(1.75*math.sin(t),2.1-1.75*math.cos(t)) for t in np.linspace(.6,math.pi,14)],SB,32)
# ---------- the pieces
PC_={}
for o in imp('chess_set'):
    if o.type=='MESH':
        o.hide_render=True;k=o.name.replace('piece_','')
        bpy.context.view_layer.update();me=o.data.copy();me.transform(o.matrix_world);v=np.array([q.co for q in me.vertices]);a,b=v.min(0),v.max(0);me.transform(Matrix.Translation((-(a[0]+b[0])/2,-(a[1]+b[1])/2,-a[2])));PC_[k]=(me,(b-a)[2])
print(sorted(PC_))
MM_=[]
def piece(k,mat,p,h,rot=0,tilt=(0,0),cutz=None,keep='low',sub=2,seed=1,rough=.0028):
    me,H=PC_[k];me=me.copy();S=h/H;me.transform(Matrix.Scale(S,4));bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=h*.0006)
    if cutz: # snapped off, never clean
        ed=[e for e in bm.edges if abs((e.verts[0].co.z+e.verts[1].co.z)/2-cutz*h)<h*.12];bmesh.ops.subdivide_edges(bm,edges=ed,cuts=3,use_grid_fill=True);r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,cutz*h),plane_no=(.28,.15,1),clear_outer=keep=='low',clear_inner=keep!='low');ce=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
        try:
            f=bmesh.ops.contextual_create(bm,geom=ce)['faces'];g=bmesh.ops.triangulate(bm,faces=f)['faces'];bmesh.ops.subdivide_edges(bm,edges=list({e for q in g for e in q.edges}),cuts=3,use_grid_fill=True)
        except Exception as e:print('cut',e)
    else:bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=sub,use_grid_fill=True)
    bm.normal_update();v=np.array([q.co for q in bm.verts]);nn=np.array([q.normal for q in bm.verts]);dn=h*rough*(vnoise(v[:,0]+v[:,2]*.7,v[:,1]+v[:,2]*.5,h*.16,seed)*1.0+.5*vnoise(v[:,0]-v[:,2]*.4,v[:,1]+v[:,2],h*.05,seed+5))-h*.007*np.clip(vnoise(v[:,0]+v[:,2],v[:,1]-v[:,2],h*.13,seed+9)-1.35,0,1.)
    if cutz:dn=dn+h*.018*vnoise(v[:,0],v[:,1],h*.05,seed+3)*(np.abs(v[:,2]-cutz*h)<h*.09)
    for q,a in zip(bm.verts,nn*dn[:,None]):q.co+=Vector(a)
    bm.to_mesh(me);bm.free();me.materials.clear();me.materials.append(mat);me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool));o=link(bpy.data.objects.new('pc_'+k,me));o.matrix_world=Matrix.Translation(p)@Matrix.Rotation(math.radians(rot),4,'Z')@Matrix.Rotation(math.radians(tilt[0]),4,'X')@Matrix.Rotation(math.radians(tilt[1]),4,'Y');MM_.append(o);return o
K=lambda s,c:[k for k in PC_ if k.startswith(s) and c in k][0]
piece(K('king','white'),MW,(-112,250,BY-6),88,20,(-5,9),seed=2);piece(K('queen','black'),MB,(116,256,BY-6),82,0,(-4,-7),seed=4,rough=.0012)
piece(K('knight','white'),MW,(-52,300,BY-3),58,150,(3,-6),seed=6);piece(K('bishop','black'),MB,(62,302,BY-3),66,30,(2,5),seed=7)
piece(K('queen','white'),MW,(-66,205,BY+4.2),58,-62,(0,97),seed=8) # on her side, half off the court
piece(K('rook','white'),MW,(47,221,BY-3),36,10,(4,-8),cutz=.58,seed=9);o=piece(K('rook','white'),MW,(47,206,BY+4.5),36,68,(0,96),cutz=.60,keep='high',seed=10)
piece(K('knight','black'),MB,(152,226,BY-10),52,-70,(10,-16),seed=11);piece(K('bishop','white'),MW,(-168,224,BY-14),62,0,(-6,17),seed=12)
for k,(c,x,d,h,r,t,dz) in enumerate((('white',-58,83,17,0,(4,-7),-3.4),('black',60,86,17,0,(-6,8),-3.0),('white',-71,112,17,20,(3,96),2.6),('black',70,194,19,0,(4,3),-2),('white',-84,186,19,0,(-5,-9),-4),('black',-30,214,20,0,(3,5),-1.4),('black',84,150,18,0,(20,16),-7))):piece(K('pawn',c),MW if c=='white' else MB,(x,d,BY+dz),h,r,t,seed=20+k)
# the other three tees are rooks: black across from you, red to your left, green to your right
for x,d,m,r in((0,2*MID+7.4,1,0),(-MID-7.4,MID,2,90),(MID+7.4,MID,3,-90)):
    o=piece(K('rook','white'),PMAT[m],(x,d,WL-3.5),abs(WL-3.5)+1.3,r,seed=40+m,rough=.002)
# ---------- your own rook: worn white stone underfoot, two merlons left standing
n=N('deck');p=n.pos();a=n.img(TX('marble_01'),p,.33);b=n.img(TX('worn_rock_natural_01'),p,.42);c=n.mix(.55,n.mix(1,a,(1.0,1.0,.92),'MULTIPLY'),n.mix(1,b,(1.0,1.02,.94),'MULTIPLY'));vr=n.n('TexVoronoi',feature='DISTANCE_TO_EDGE');vr.inputs['Scale'].default_value=.42;w_=n.n('MixRGB',blend_type='ADD');w_.inputs[0].default_value=.5;n.l(p,w_.inputs[1]);nx=n.n('TexNoise');nx.inputs['Scale'].default_value=1.3;n.l(p,nx.inputs['Vector']);n.l(nx.outputs['Color'],w_.inputs[2]);n.l(w_.outputs[0],vr.inputs['Vector']);ck=n.ramp(vr.outputs[0],.0,.022);mo=n.ramp(n.math('ADD',n.noise(.9,8,p,.7),n.math('MULTIPLY',n.math('SUBTRACT',1,n.ramp(vr.outputs[0],0,.16)),.26)),.67,.80);gr=n.mix(n.noise(9,4,p),(.045,.085,.012),(.17,.23,.045));c=n.mix(ck,(.035,.035,.022),c);c=n.mix(mo,c,gr);DK=n.bsdf(c,n.mix(mo,(.55,)*3,(.95,)*3),bump=n.math('ADD',n.math('ADD',n.math('MULTIPLY',ck,.7),n.math('MULTIPLY',n.noise(7,6,p),.35)),n.math('MULTIPLY',n.math('MULTIPLY',mo,n.noise(34,3,p)),1.1)),bs=.7,bd=.05)
A=np.linspace(0,2*math.pi,221);cy=-8.2;Rk=8.95;lathe((0,cy,-6),[(Rk-1.0,0),(Rk-.6,3.6),(Rk-.02,4.6),(Rk,5.75),(Rk-.10,5.93),(Rk-.28,6),(0,6)],DK,220)
q=W(DK)
for s in(-1,1):
    for a0,a1,h in((21.8,50,1.55),(64,92,1.6)):
        P=[];
        for r_ in(Rk-1.35,Rk-.12):
            for k in range(9):a=math.radians(a0+(a1-a0)*k/8)*s;P.append((math.sin(a)*r_,cy+math.cos(a)*r_))
        v=[(x,y,z+(.05*math.sin(x*7+y*5) if z>0 else 0)) for z in(-.02,h) for x,y in P];f=[]
        for k in range(8):f+=[(k,k+1,k+19,k+18),(k+9,k+10,k+28,k+27),(k+18,k+19,k+28,k+27)]
        f+=[(0,9,27,18),(8,17,35,26)];o=mesh('merlon',v,f,DK);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();b=o.modifiers.new('b','BEVEL');b.width=.09;b.segments=3
mg=scan('moss_01') if False else [];gg=[(o,) for o in parts('grass_medium_01')[:8]]
for g in gg:g[0].hide_render=False
hide(gg)
for k in range(150):
    a=rr.uniform(-1.0,1.0);r_=rr.choice((rr.uniform(Rk-.5,Rk-.15),rr.uniform(3,Rk-.4)));x,y=math.sin(a)*r_,cy+math.cos(a)*r_
    if abs(x)<1.05 and y>-1.6 or abs(x)<.9:continue
    if r_<Rk-.6 and vn1(x,y,1.2,5)<.5:continue
    put(rr.choice(gg),x,y,-.02,rr.uniform(.6,1.3))
for x,y,s in((-3.55,-.35,.62),(3.42,-.45,.55),(-2.9,-.05,.34),(3.0,.08,.3)):put(rr.choice(FE),x,y,-.03,s)
# ---------- the arcade that stood round the court, broken where the roof hit it
HA=150.;sw=W(ST);sv=W(SB);bw_,bh_,bt=4.0,2.6,4.6
def side(rot,seed,gate=False):
    M0=T(0,CD,0,math.radians(rot));bay=21.;N_=int(2*HA/bay)
    for r in range(17):
        z=BY-5+r*bh_;nb=int(2*HA/bw_)
        for i in range(nb):
            u=-HA+(i+.5+(r%2)*.5)*bw_;tp=25+7*vn1(u+seed*200,0,60,51)+4.5*vn1(u+seed*200,0,14,52)-(15*math.exp(-((u+92)/16)**2) if seed==0 else 22*math.exp(-((u-70)/30)**2))
            if gate and abs(u)<30:tp=40
            if z+bh_>BY+tp+rr.uniform(-1.6,1.6):continue
            g=math.floor((u+HA)/bay);uc=-HA+(g+.5)*bay;hw=5.9;sp=BY+8.5
            if gate and abs(u)<30:uc=0;hw=9.5;sp=BY+14
            if gate and 9.5<abs(u)<30:uc=1e3
            zc=z+bh_/2
            if abs(u-uc)<hw+.6 and zc<sp or math.hypot(u-uc,max(0,zc-sp))<hw+.8:continue
            (sw if rr.random()<.75 else sv).mbox(M0@Matrix.Translation((u+rr.uniform(-.08,.08),HA+rr.uniform(-.22,.22)*(1+(rr.random()<.06)*3),z))@Matrix.Rotation(rr.gauss(0,.010),4,'Z'),bw_-.10,bt+rr.uniform(-.25,.25),bh_-.08)
    for g in range(N_): # the arches' own stones
        uc=-HA+(g+.5)*bay
        if gate and abs(uc)<33:continue
        tp=25+7*vn1(uc+seed*200,0,60,51)-(15*math.exp(-((uc+92)/16)**2) if seed==0 else 22*math.exp(-((uc-70)/30)**2))
        if tp<17:continue
        for k in range(11):a=math.pi*(k+.5)/11;sv.mbox(M0@Matrix.Translation((uc+math.cos(a)*6.7,HA-.15,BY+8.5+math.sin(a)*6.7))@Matrix.Rotation(-(a-math.pi/2)*1,4,'Y')@Matrix.Translation((0,0,-1.1)),1.98,bt+.7,2.4)
        [sv.mbox(M0@Matrix.Translation((uc+s*7.4,HA-.2,BY+6.9)),3.6,bt+1.1,1.3) for s in(-1,1)]
    if gate:
        for k in range(15):a=math.pi*(k+.5)/15;sv.mbox(M0@Matrix.Translation((math.cos(a)*10.6,HA-.4,BY+14+math.sin(a)*10.6))@Matrix.Rotation(-(a-math.pi/2),4,'Y')@Matrix.Translation((0,0,-1.5)),2.3,bt+1.6,3.1)
        [sv.mbox(M0@Matrix.Translation((s*22,HA-1.6,BY-5+k*2.7)),7.5-k*.03,6.4,2.6) for s in(-1,1) for k in range(17)];[sv.mbox(M0@Matrix.Translation((k*4.1,HA-.5,BY+40.4)),4.0,bt+2.4,1.7) for k in range(-7,8)];[sv.mbox(M0@Matrix.Translation((k*4.1,HA-.2,BY+42.2)),4.0,bt+.6,2.2) for k in range(-4,5)]
side(0,0,True);side(90,1);side(-90,2);sw.done(.20,2);sv.done(.18,2)
# the temple on the terrace behind the gate
def lz(x,d):return float(land(np.array([x]),np.array([d]))[0])
q=W(ST);q2=W(SB);tx,td=10,392;z0=lz(tx,td)-12
for k in range(6):q.box(tx,td+k*3.0,z0+k*7.2,96-k*13,70-k*9.5,7.3);[q2.box(tx+u,td+k*3.0-(70-k*9.5)/2-.4,z0+k*7.2+5.6,3.7,1.4,1.5) for u in np.arange(-(96-k*13)/2+2,(96-k*13)/2,3.95)]
for k in range(24):q2.box(tx,td-35.5+k*1.52,z0,15,1.9,2.0+k*1.72)
zt=z0+43.2;[q.box(tx+s*13.5+0,td+14,zt,5,18,14) for s in(-1,1)];[lathe((tx+u,td+4.5,zt),[(1.7,0),(1.7,.8),(1.2,1.1),(1.1,11),(1.6,12),(1.7,13)],SB,16) for u in(-8.4,-2.9,2.9,8.4)];q.box(tx,td+12,zt+13,36,24,3.2);q.box(tx,td+13,zt+16.2,30,20,3);q.box(tx-2,td+13,zt+19.2,17,13,9);q.done(.25,2);q2.done(.15,2)
# ---------- the falls: three rivers still coming in
n=N('falls');c=n.n('UVMap').outputs[0];st=n.noise(1,7,n.scale(c,(30,1.1,1)),.72);e=n.n('BsdfPrincipled');e.inputs['Base Color'].default_value=(.90,.95,.95,1);e.inputs['Roughness'].default_value=.6;e.inputs['Emission Color'].default_value=(.75,.88,.90,1);e.inputs['Emission Strength'].default_value=.62;t=n.n('BsdfTransparent');m=n.n('MixShader');sx=n.n('SeparateXYZ');n.l(c,sx.inputs[0]);ed=n.math('MULTIPLY',n.ramp(sx.outputs[0],0,.40),n.ramp(sx.outputs[0],1,.60));n.l(n.math('MULTIPLY',n.ramp(st,.40,.58),ed),m.inputs[0]);n.l(t.outputs[0],m.inputs[1]);n.l(e.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);FM=n.m;FM.pass_index=1
FALL=[]
def fall(th,w,z1=None,z0=None,out=5,sp=1.35):
    R0=float(wallR(np.array([th]))[0]);z1=float(topz(np.array([th]))[0])-1 if z1 is None else z1;z0=WL if z0 is None else z0;P=[]
    for i in range(30):
        u=i/29-.5;row=[]
        for j in range(40):
            v=j/39;r_=R0-12-out*(v**.55)*2.2+1.0*math.sin(i*1.9+j*.12);ww=w*(1+(sp-1)*v);a=th+u*ww/R0;row.append((math.sin(a)*r_,CD+math.cos(a)*r_,z1+(z0-z1)*v**1.0))
        P.append(row)
    P=np.array(P);a_,b_=P.shape[:2];ii=np.arange(a_*b_).reshape(a_,b_);f=np.stack([ii[:-1,:-1],ii[1:,:-1],ii[1:,1:],ii[:-1,1:]],-1).reshape(-1,4);o=mesh('fall',P.reshape(-1,3),f,FM,True);U=np.stack(np.meshgrid(np.linspace(0,1,a_),np.linspace(1,0,b_),indexing='ij'),-1).reshape(-1,2);l=o.data.uv_layers.new(name='UVMap');l.data.foreach_set('uv',U[f.ravel()].ravel().astype(np.float32));FALL.append(P[15,-1])
for th,w in((.36,26),(.47,9),(-.16,15),(-.86,18),(.80,13),(-.70,6),(.10,5)):
    P0=(math.sin(th)*(float(wallR(np.array([th]))[0])-26),CD+math.cos(th)*(float(wallR(np.array([th]))[0])-26));fall(th,w,z0=max(WL,lz(*P0))-1)
# ---------- the forest
def ok(x,d,m=0):
    if max(abs(x),abs(d-CD))<HA+9:return False
    if abs(d-CD)<40+m and abs(x)<172 or abs(x)<40+m and d<HA+CD+14:return False
    if abs(x-tx)<52 and 350<d<436:return False
    if abs(x)<14 and d<360:return False
    return True
nT=0
for i in range(5200):
    a=rr.uniform(-1.6,1.6);r_=rr.uniform(150,335);x,d=math.sin(a)*r_,CD+math.cos(a)*r_
    if not ok(x,d) or d<60 or r_>float(wallR(np.array([a]))[0])-8:continue
    z=lz(x,d)
    if z<WL+.3 or abs(max(abs(x),abs(d-CD))-HA)<7:continue
    q=rr.random();near=r_<215
    if r_>262 and rr.random()<.80:continue
    if r_>262:q=.55+.45*q
    if q<.36:
        h=rr.uniform(13,25) if near else rr.uniform(15,28)
        if d<CD+HA+30 and abs(x)<110:h*=.6
        put(rr.choice(TR),x,d,z-.6,h);nT+=1
    elif q<.52:put(rr.choice(PA),x,d,z-.4,rr.uniform(15,30))
    elif q<.75:put(rr.choice(BU),x,d,z-.4,rr.uniform(3.5,8))
    else:put(rr.choice(FE),x,d,z-.2,rr.uniform(6,12))
for i in range(900 if LITE else 1500): # the rim, and what leans over it
    k=rr.randrange(nt//12,nt-nt//12);x,d,z=RIM[k];o_=rr.uniform(-2,34);t=TH[k];x+=math.sin(t)*o_;d+=math.cos(t)*o_;put(rr.choice(TR if rr.random()<.72 else PA),x,d,z-1.5+o_*.12,rr.uniform(15,34))
for i in range(5200): # ledges
    k=rr.randrange(60,nt-60);j=rr.randrange(8,nv-8);dn=X[k,j+2]*0+(math.hypot(X[k,j+2],D[k,j+2]-CD)-math.hypot(X[k,j],D[k,j]-CD))/(z_:=float(tz[k,j]+30)/nv*2)
    if dn<.85:continue
    p_=(X[k,j],D[k,j],float((-30+(tz[k,j]+30)*VV[k,j])));q=rr.random()
    if rr.random()<.55:continue
    if q<.16:put(rr.choice(TR),p_[0],p_[1],p_[2]-.8,rr.uniform(8,15))
    elif q<.75:put(rr.choice(BU),*p_[:2],p_[2]-.6,rr.uniform(3,7.5))
    else:put(rr.choice(FE),*p_[:2],p_[2]-.3,rr.uniform(6,11))
# ferns and broad leaves where the court has let them in; lily-green edges; fallen stone
for i in range(1500):
    x,d=rr.uniform(-105,105),CD+rr.uniform(-105,105);q=float(court_d(np.array(x),np.array(d)))
    if max(abs(x),abs(d-CD))<HB+4 or q>6 or (abs(x)<30 or abs(d-CD)<30) and rr.random()<.72:continue
    if vn1(x,d,19,71)<.45:continue
    e=float(ss(-26,14,q));k=rr.random();z=BY-.1-3.0*e**1.5
    put(rr.choice(FE if k<.62 else CA if k<.82 else AN),x,d,z,rr.uniform(2.6,5.6))
for i in range(260):
    x,d=rr.uniform(-150,150),CD+rr.uniform(-70,150);q=float(court_d(np.array(x),np.array(d)))
    if q<2 or abs(x)<34 and d>CD or abs(d-CD)<36 and abs(x)<150:continue
    put(rr.choice(RK),x,d,WL-1.2,rr.uniform(1.6,4.4))
for i in range(130):
    x,d=rr.uniform(-140,140),CD+HA-rr.uniform(3,26)
    if abs(x)>16:q=W(ST) if i%2 else W(SB);q.mbox(Matrix.Translation((x,d,max(WL-1.4,lz(x,d)-.6)))@Matrix.Rotation(rr.uniform(0,6),4,'Z')@Matrix.Rotation(rr.gauss(0,.35),4,'X'),bw_*rr.uniform(.6,1),bt*rr.uniform(.6,1),bh_);q.done(.25,2)
# ---------- vines: down the wall, the gate, the cliffs, and round the king and the queen
VP,VN,VK,VS=[],[],[],[];vb=B()
def vine(P,dens,sz,spread=.5,stem=.09):
    P=[Vector(p) for p in P];tube(vb,P,stem,stem*.5,4)
    for a,b in zip(P,P[1:]):
        for _ in range(max(1,int((b-a).length*dens))):q=a.lerp(b,rr.random())+Vector((rr.gauss(0,spread),rr.gauss(0,spread),rr.gauss(0,spread*.6)));VP.append(q);VN.append((rr.gauss(0,.6),-1+rr.gauss(0,.5),rr.gauss(.45,.4)));VK.append(rr.uniform(.55,1.25));VS.append(sz)
def hang(x,d,z,L,dens=3.2,sz=.9,sp=.55):
    n_=max(3,int(L/2.2));P=[(x+rr.gauss(0,.25)*i**.5,d-.2+rr.gauss(0,.15),z-L*i/n_) for i in range(n_+1)];vine(P,dens,sz,sp)
for i in range(190):
    x=rr.uniform(-HA,HA)
    if abs(x)<9:continue
    if vn1(x,0,26,81)<-.1:continue
    tp=40 if abs(x)<30 else 25+7*vn1(x,0,60,51)+4.5*vn1(x,0,14,52)-15*math.exp(-((x+92)/16)**2)
    if tp>7:hang(x,CD+HA-bt/2-.6-(1.4 if abs(x)<30 else 0),BY+tp+.4,rr.uniform(.15,.62)*tp,3.0,.95,.6)
for i in range(420):
    k=rr.randrange(nt//10,nt-nt//10);x,d,z=RIM[k];t=TH[k]
    if any(abs(t-f)<w for f,w in((.36,.05),(-.16,.03),(-.86,.035))):continue
    hang(x-math.sin(t)*3,d-math.cos(t)*3,z,rr.uniform(9,60),1.6,1.9,1.1)
for (x,d,h,r0,tl) in((-112,250,88,14,(.155,.09)),(116,256,82,13.5,(-.12,.07)),(-52,300,58,11,(-.1,-.05)),(62,302,66,10,(.09,-.03))):
    for s in range(5):
        a=rr.uniform(0,6.28);P=[];tw=rr.choice((-1,1))*rr.uniform(.10,.2)
        for i in range(30):
            u=i/29*rr.uniform(.72,.74);zz=u*h;rad=r0*(1-.95*min(1,u/.30)*.52 if u<.3 else .52-(.10*math.sin((u-.3)*6)));P.append((x+tl[0]*zz+math.cos(a)*rad,d-tl[1]*zz+math.sin(a)*rad,BY-4+zz));a+=tw+rr.gauss(0,.06)
        vine(P,2.6,1.05,.7,.22)
P_=np.array(VP);Nn=np.array(VN);Nn/=np.linalg.norm(Nn,axis=1,keepdims=True);v,f=cards(P_,Nn,1.0,RG,.75);sz=np.repeat(np.array(VS)*.62,4)[:,None];v=np.repeat(P_,4,0)+(v-np.repeat(P_,4,0))*sz;mesh('vines',v,f,lf[2] if False else lf[0],col=np.array(VK)[:,None]*np.ones((1,3)));vb.obj('stems',bark,True)
print('trees',nT,'leaves on vines',len(VP),'falls',[tuple(round(float(q)) for q in p) for p in FALL])

# ---------- mist: over the pool, at the foot of every fall
n=N('mist');u=n.n('UVMap').outputs[0];mp=n.n('Mapping');mp.inputs['Location'].default_value=(-.5,-.5,0);n.l(u,mp.inputs[0]);vl=n.n('VectorMath',operation='LENGTH');n.l(mp.outputs[0],vl.inputs[0]);k=n.ramp(vl.outputs['Value'],.5,.0);k=n.math('MULTIPLY',n.math('POWER',k,1.6),n.ramp(n.noise(.03,5,n.pos()),.25,.75));e=n.n('Emission');e.inputs[0].default_value=(1,.95,.82,1);e.inputs[1].default_value=.60;t=n.n('BsdfTransparent');m=n.n('MixShader');oi=n.n('ObjectInfo');n.l(n.math('MULTIPLY',k,oi.outputs['Alpha']),m.inputs[0]);n.l(t.outputs[0],m.inputs[1]);n.l(e.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);n.m.cycles.emission_sampling='NONE'
def puff(x,d,z,w,h,a):
    o=quad(Matrix.Translation((x,d,z))@Matrix.Rotation(math.atan2(-x,d)*-1*-1,4,'Z')@Matrix.Rotation(math.pi/2,4,'X'),w,h,n.m);o.color=(1,1,1,a);o.visible_shadow=False;o.visible_diffuse=False;o.visible_glossy=False
for p_ in FALL:puff(p_[0]*.96,p_[1]-12,p_[2]+12,70,46,.75)
for i in range(16):a=rr.uniform(-1.1,1.1);r_=rr.uniform(175,300);puff(math.sin(a)*r_,CD+math.cos(a)*r_,WL+rr.uniform(8,40),rr.uniform(90,190),rr.uniform(22,44),rr.uniform(.22,.5))
for i in range(9):s=rr.choice((-1,1));puff(s*rr.uniform(88,140),CD+rr.uniform(40,135),WL+rr.uniform(2,5),rr.uniform(50,100),rr.uniform(8,14),rr.uniform(.2,.42))
