# the pieces of a build, each filling the game's own box, posed from the game's own physics
from cast import *
def woodm(name,a,b,moss=0):
    n=N(name);p=atv(n);g=n.noise(1.6,5,n.scale(p,(5,5,.35)),.62);r=n.noise(9,3,n.scale(p,(4,4,.12)));c=n.mix(n.ramp(g,.32,.68),a,b);c=n.mix(n.math('MULTIPLY',n.ramp(r,.52,.66),.55),c,n.mix(1,c,(.42,.36,.32),'MULTIPLY'));c=n.mix(1,c,at(n),'MULTIPLY')
    if moss:c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.9,5,p),.42,.58),moss),c,(.13,.17,.035))
    c=n.mix(ao(n,.6),n.mix(1,c,(.38,.33,.30),'MULTIPLY'),c);return n.bsdf(c,.78,bump=n.math('ADD',g,n.math('MULTIPLY',r,.8)),bs=.55,bd=.06)
def icem(name,deep,pale,tr,rough=.10,crack=.4):
    n=N(name);p=atv(n);f=n.noise(.55,5,p,.6);c=n.mix(n.ramp(f,.35,.68),deep,pale);v=n.n('TexVoronoi',feature='DISTANCE_TO_EDGE');n.l(n.scale(p,(.55,.55,.40)),v.inputs['Vector']);ck=n.math('SUBTRACT',1,n.ramp(n.math('ADD',v.outputs[0],n.math('MULTIPLY',n.noise(2.5,4,p),.10)),.012,.034));c=n.mix(n.math('MULTIPLY',ck,crack),c,(.80,.92,.98))
    fr=n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',n.noise(1.3,4,p),.6)),1.05,1.35);c=n.mix(fr,c,(.86,.92,.97));m=n.bsdf(c,n.mix(fr,(rough,)*3,(.7,.7,.7)),bump=n.math('ADD',n.noise(1.6,4,p),n.math('MULTIPLY',ck,.5)),bs=.22,bd=.12);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['IOR'].default_value=1.31;b.inputs['Transmission Weight'].default_value=tr;b.inputs['Subsurface Weight'].default_value=.5;b.inputs['Subsurface Radius'].default_value=(.35,.9,1.4);b.inputs['Subsurface Scale'].default_value=1.0;b.inputs['Coat Weight'].default_value=.3;b.inputs['Coat Roughness'].default_value=.05;return m
def snowm(name='packsnow',c1=(.80,.86,.94),c2=(.94,.96,.99)):
    n=N(name);p=atv(n);c=n.mix(n.ramp(n.noise(.9,5,p),.35,.65),c1,c2);m=n.bsdf(n.mix(1,c,at(n),'MULTIPLY'),.75,bump=n.noise(3.2,6,p,.65),bs=.8,bd=.10);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Subsurface Weight'].default_value=.35;b.inputs['Subsurface Radius'].default_value=(.3,.5,.8);b.inputs['Subsurface Scale'].default_value=.5;return m
def concm(name,a=(.27,.258,.235),b=(.42,.40,.365),x=False):
    n=N(name);p=atv(n);t=n.img(TEX+'concrete_wall_008_d.jpg',p,1/3.6);s=n.ramp(n.noise(.8,5,n.scale(p,(1,1,.35))),.35,.7);c=n.mix(s,a,b);c=n.mix(.5,c,n.mix(1,c,hsv(n,t,.5,.3,2.7),'MULTIPLY'));c=n.mix(1,c,at(n),'MULTIPLY');h=bw(n,t)
    if x:v=n.n('TexVoronoi',feature='DISTANCE_TO_EDGE');n.l(n.scale(p,(.50,.50,.34)),v.inputs['Vector']);k=n.math('SUBTRACT',1,n.ramp(n.math('ADD',v.outputs[0],n.math('MULTIPLY',n.noise(2,5,p),.16)),.075,.115));c=n.mix(k,c,(.030,.027,.024));h=n.math('SUBTRACT',h,n.math('MULTIPLY',k,2))
    c=n.mix(ao(n,.8),n.mix(1,c,(.50,.46,.42),'MULTIPLY'),c);return n.bsdf(c,.88,bump=h,bs=.5,bd=.07)
def rustm(name,col,rust=.5,rough=.42,metal=0):
    n=N(name);p=atv(n);r=n.ramp(n.noise(1.1,7,n.scale(p,(1,1,.55)),.68),.72-.28*rust,.80-.20*rust);c=n.mix(r,n.mix(1,at(n),col,'MULTIPLY'),n.mix(n.noise(4,4,p),(.13,.045,.016),(.30,.115,.038)));return n.bsdf(c,n.mix(r,(rough,)*3,(.9,.9,.9)),n.math('MULTIPLY',n.math('SUBTRACT',1,r),metal) if metal else 0,bump=n.math('ADD',n.math('MULTIPLY',r,.6),n.noise(5,4,p)),bs=.3,bd=.03)
class Kit:
    """batches: one per material; piece functions write into them in the piece's own frame"""
    def __init__(s,th):
        s.th=th;s.b={};s.rk=None;s.rg=np.random.default_rng(8);W1,W2=(.20,.105,.045),(.42,.25,.12)
        s.m={'iron':rustm('iron',(.075,.078,.085),.35,.45,.5),'rope':texmat('rope','rough_wood',2,.6,1.6,(.55,.42,.26),.7,.9,.5,.03,local=True),'glow':glow('kglow',(1,.55,.16),18)}
        if th=='mine':s.m.update(wood=woodm('wood',W1,W2),rot=woodm('rot',(.20,.17,.095),(.36,.32,.19),.75),dark=woodm('dark',(.075,.045,.028),(.17,.105,.062)),crate=woodm('cratew',(.40,.23,.085),(.66,.43,.19)),frame=woodm('cframe',(.24,.125,.045),(.40,.23,.09)),red=woodm('redw',(.32,.022,.014),(.52,.045,.024)),paint=vcmat('paint',.55,0,.5),stone=texmat('stonep','rock_boulder_dry',1/3,.45,1.35,(.40,.39,.38),.35,.92,.9,.16,local=True))
        if th=='ice':s.m.update(wood=icem('ice',(.050,.30,.74),(.27,.60,.95),.35),rot=icem('thin',(.36,.68,.95),(.62,.86,1.0),.5,.06,.5),dark=icem('deep',(.010,.07,.27),(.025,.17,.46),.18,.10,.14),stone=snowm(),crate=icem('lant',(.55,.86,.92),(.85,.97,1),.6,.05),bomb=glow('bomb',(.10,.85,1),7),frost=icem('frost',(.45,.85,.95),(.8,.97,1),.55,.08),paint=vcmat('paint',.5),timber=woodm('icew',(.10,.06,.035),(.24,.15,.09)))
        if th=='yard':s.m.update(wood=concm('conc'),rot=concm('crack',(.24,.225,.20),(.38,.36,.32),True),dark=concm('conc2',(.15,.147,.145),(.24,.235,.228)),stone=rustm('beam',(.030,.105,.235),.42,.5),crate=None,rebar=rustm('rebar',(.20,.09,.05),.9,.8),paint=vcmat('paint',.4,0,.3),gas=rustm('gas',(.62,.050,.016),.2,.3),skip=rustm('skip',(.78,.43,.012),.35,.45),timber=woodm('yw',W1,W2))
        if th=='yard':
            n=N('glaz');g=n.n('BsdfGlass');g.inputs['Color'].default_value=(.90,.98,.98,1);g.inputs['Roughness'].default_value=.02;g.inputs['IOR'].default_value=1.2;t=n.n('BsdfTransparent');t.inputs[0].default_value=(.93,.985,.99,1);m=n.n('MixShader');m.inputs[0].default_value=.55;n.l(g.outputs[0],m.inputs[1]);n.l(t.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);s.m['crate']=n.m
    def B(s,k):return s.b.setdefault(k,BX())
    def c(s,a=.78,b=1.15):return s.rg.uniform(a,b)
    def beam(s,M,x,d,h,mat,upright):
        """one structural member: squared timbers side by side, sawn ice, or a cast column, filling the box exactly"""
        th=s.th
        if th=='mine':
            if upright: # a leg: squared logs bolted together with iron
                n=max(1,round(x/1.05));w=x/n
                for i in range(n):q=s.c();s.B(mat).box(M@Tr(-x/2+w*(i+.5),s.rg.uniform(-.04,.04),0),w*.965,d*s.c(.93,1.0),h,(q,q*.98,q*.95),.09,'z',True)
                for z in(-.36,.36) if h>3 else():s.B('iron').box(M@Tr(0,0,h*z),x*1.015,d*1.05,.26,1,.03,'x',True);[s.B('iron').box(M@Tr(-x/2+w*(i+.5),-d*.54,h*z),.17,.12,.17,1,.04,'x',True) for i in range(n)]
            elif h>2.2: # a wall of squared logs, laid like a cabin's
                n=max(2,round(h/1.15));w=h/n
                for i in range(n):
                    q=s.c();s.B(mat).box(M@Tr(s.rg.uniform(-.08,.08),0,-h/2+w*(i+.5)),x*s.c(.985,1),d*s.c(.92,1.0),w*.95,(q,q*.98,q*.95),.12,'x',True)
                for u in(-.40,.40):s.B('iron').box(M@Tr(x*u,0,0),.3,d*1.04,h*.98,1,.03,'z',True)
            else: # a deck: two long bearers under cross planks
                n=max(2,round(x/.95));w=x/n;hp=h*.42
                for i in range(n):q=s.c();s.B(mat).box(M@Tr(-x/2+w*(i+.5),0,h/2-hp/2+s.rg.uniform(-.025,.02)),w*.95,d*s.c(.965,1.0),hp,(q,q*.98,q*.95),.05,'y',True)
                for y in(-.40,0,.40):q=s.c(.7,.95);s.B(mat).box(M@Tr(0,d*y,-h/2+(h-hp)/2),x*.99,d*.13,h-hp,(q,q,q),.05,'x',True)
        elif th=='ice':
            if upright:
                n=max(1,round(h/2.6));z=-h/2
                for i in range(n):hh=h/n;s.B(mat).box(M@Tr(s.rg.uniform(-.03,.03),0,z+hh/2),x*s.c(.96,1),d*s.c(.95,1),hh*.985,1,.13,'z',True);z+=hh
            else:
                n=max(2,round(x/3.4));w=x/n
                for i in range(n):s.B(mat).box(M@Tr(-x/2+w*(i+.5),0,0),w*.985,d*s.c(.97,1),h,1,.12,'x',True)
                q=x*.96;s.B('stone').box(M@Tr(0,0,h/2+.07),q,d*.94,.20,1,.09,'x',True,.02) # a dusting of snow on the slab
                for i in range(int(x/.55)):l=s.rg.uniform(.15,.75);u=s.rg.uniform(-.48,.48)*x;s.B('frost').lathe(M@Tr(u,-d*.47,-h/2)@Rx(math.pi),[(.085,-.03),(.055,l*.45),(.004,l)],6)
        else:
            if upright:
                q=s.c(.88,1.08);s.B(mat).box(M,x,d,h,q,.07,'z',True);[s.B(mat).box(M@Tr(0,0,h*z),x*1.006,d*1.01,.05,.62,.01,'z',True) for z in((-.25,.02,.28) if h>3 else(0,))]
                for a in(-.38,-.12,.14,.39):[s.B('rebar').rod(tuple(M@Vector((x*a,d*b,h/2-.1))),tuple(M@Vector((x*a+s.rg.uniform(-.05,.05),d*b,h/2+.0))),.045,1,5) for b in(-.3,.3)]
            else:
                q=s.c(.92,1.08);s.B(mat).box(M,x,d,h,q,.06,'x',True);[s.B(mat).box(M@Tr(x*u,0,-h*.02),.06,d*1.006,h*1.01,.60,.01,'x',True) for u in(-.25,.25)]
                for sg in(-1,1):
                    for b in(-.36,-.12,.12,.36):l=s.rg.uniform(.25,.95);p0=M@Vector((sg*x*.49,d*b,-h*.12));s.B('rebar').path([tuple(p0),tuple(M@Vector((sg*(x*.5+l*.6),d*b,-h*.12+.03))),tuple(M@Vector((sg*(x*.5+l),d*b+.05,-h*.12+s.rg.uniform(-.3,.25))))],.05,1,5)
    def piece(s,p,M,k):
        sx,sy,sz=p['size'];m=p['m'];st=p.get('str');th=s.th;U=sy>sx*.45 or sy>3.2
        if m=='timber':
            mat={'rotten':'rot','tough':'dark'}.get(st,'wood');s.beam(M,sx,sz,sy,mat,U)
            if st=='tough':
                for q in(-.3,.3):s.B('iron').box(M@Tr(0,0,sy*q),sx*1.05,sz*1.07,.46*k,1,.05,'x',True);[s.B('iron').box(M@Tr(sx*u,-sz*.55,sy*q),.24,.14,.24,1.3,.05,'x',True) for u in(-.36,0,.36)]
            if st=='rotten' and th=='yard' and U: # the red cross that says one hit will do
                w=min(sx,sy)*.40
                for a in(-1,1):
                    q=M@Tr(0,-sz*.512,0)@Ry(a*.80)
                    for j in range(7):s.B('paint').box(q@Tr(s.rg.uniform(-.03,.03),0,(-1+j/3)*w*.92),w*.27*s.c(.8,1.1),.02,w*.34,(.62,.012,.010),.004,'z',True)
            if p.get('hang') is not None:[s.B('rope').rod(tuple(M@Vector((sx*q,0,sy/2))),tuple(M@Vector((sx*q,0,sy/2+p['rope']))),.13*k,1,8) for q in(-.4,.4)]
        elif m=='stone' and not p.get('ball'):
            if th=='mine':s.rock(M,(sx,sz,sy),'stone')
            elif th=='ice':
                ny=max(1,round(sy/1.5));nx=max(1,round(sx/2.4))
                for j in range(ny):
                    o=(j%2)*.5;e=[-sx/2]+[(-sx/2+(i+o)*sx/nx) for i in range(1 if o==0 else 0,nx+1) if -sx/2+.3<(-sx/2+(i+o)*sx/nx)<sx/2-.3]+[sx/2]
                    for a,b in zip(e,e[1:]):q=s.c(.93,1.03);s.B('stone').box(M@Tr((a+b)/2,0,-sy/2+(j+.5)*sy/ny),(b-a)*.965,sz*s.c(.94,1),sy/ny*.95,(q,q,q),.14,'x',True,.018)
            else: # rolled steel: a stack of deep beams with web stiffeners
                if sy>sx*1.3 or sy<1.6:L_,h_,R_=(sy,sx,Ry(math.pi/2)) if sy>sx*1.3 else (sx,sy,Matrix());n=1
                else:L_,h_,R_=sx,sy/max(1,round(sy/2.6)),Matrix();n=max(1,round(sy/2.6))
                for j in range(n):
                    Q=M@R_@Tr(0,0,0 if n==1 else -sy/2+(j+.5)*h_);t=.22;[s.B('stone').box(Q@Tr(0,0,z*(h_/2-t/2)),L_,sz,t,1,.03,'x',True) for z in(-1,1)];s.B('stone').box(Q,L_*.995,sz*.16,h_-t,.8,.02,'x',True)
                    ns=max(2,round(L_/1.7));[s.B('stone').box(Q@Tr(-L_/2+.12+(L_-.24)*i/(ns-1),0,0),.12,sz*.94,h_-t,.9,.02,'x',True) for i in range(ns)]
        elif m=='stone':
            if th=='yard':s.B('iron').sph(M,sx/2,1,30,18);s.B('iron').lathe(M,[(.3,sx*.48),(.3,sx*.6),(.01,sx*.6)],12)
            else:s.rock(M,(sx,sx,sx),'stone',True)
        elif m=='crate':
            if th=='mine':
                b=.30*k
                for a in range(3): # boards inside a stout frame, braced
                    pass
                s.B('crate').box(M,sx*.93,sz*.93,sy*.93,.75,.03,'x',True);n=5
                for sg in(-1,1):
                    for j in range(n):q=s.c(.8,1.15);z=-sy*.44+(j+.5)*sy*.88/n;s.B('crate').box(M@Tr(0,sg*sz*.47,z),sx*.9,sz*.03,sy*.88/n*.93,q,.02,'x',True);s.B('crate').box(M@Tr(sg*sx*.47,0,z),sx*.03,sz*.9,sy*.88/n*.93,q,.02,'y',True)
                    for t in(-1,1):s.B('frame').box(M@Tr(0,sg*(sz/2-b*.35),t*(sy/2-b/2)),sx,b*.7,b,s.c(),.03,'x',True);s.B('frame').box(M@Tr(sg*(sx/2-b*.35),0,t*(sy/2-b/2)),b*.7,sz*.98,b,s.c(),.03,'y',True);s.B('frame').box(M@Tr(t*(sx/2-b/2),sg*(sz/2-b*.35),0),b,b*.72,sy*.99,s.c(),.03,'z',True)
                    L_=math.hypot(sx,sy)*.80;s.B('frame').box(M@Tr(0,sg*(sz/2-b*.30),0)@Ry(math.atan2(sx,sy)),b*.9,b*.4,L_,s.c(),.03,'z',True)
                for j in range(5):q=s.c(.8,1.1);s.B('crate').box(M@Tr(0,-sz*.44+(j+.5)*sz*.88/5,sy*.475),sx*.95,sz*.88/5*.93,sy*.04,q,.02,'x',True)
            elif th=='ice':
                s.B('crate').box(M,sx*.94,sz*.94,sy*.94,1,.16,'z',True);s.B('glow').sph(M@Tr(0,0,-sy*.12),(sx*.10,sx*.10,sy*.16));[s.B('stone').box(M@Tr(0,0,z*sy*.46),sx,sz,sy*.10,1,.08,'x',True) for z in(-1,1)]
            else:
                n=5
                for j in range(n):s.B('crate').box(M@Tr(0,(j/(n-1)-.5)*sz*.78,.05),sx*.94,.09,sy*.93,1,.01,'z',True)
                for u in(-.47,.47):[s.B('timber').box(M@Tr(sx*u,0,sy*v),sx*.06,sz,sy*.07,1,.02,'y',True) for v in(-.46,0,.46)];[s.B('timber').box(M@Tr(sx*u,sz*v,0),sx*.055,sz*.07,sy*.99,1,.02,'z',True) for v in(-.46,.46)]
                for v in(-.46,.46):[s.B('timber').box(M@Tr(0,sz*v,sy*w),sx,sz*.07,sy*.07,1,.02,'x',True) for w in(-.46,.46)]
        elif m=='keg':
            if th=='mine':
                r=sx*.5;pr=lambda t:r*(.82+.18*math.cos(t*1.5));n=16
                for i in range(n):
                    a0,a1=[(i+e)*2*math.pi/n for e in(.03,.97)];z=np.linspace(-1,1,9);V=[];q=s.c(.85,1.1)
                    for t in z:
                        for a,rr in((a0,1),(a1,1),(a1,.86),(a0,.86)):V.append(M@Vector((pr(t)*rr*math.cos(a),pr(t)*rr*math.sin(a),t*sy*.5)))
                    s.B('red').raw(V,[[4*j+i_,4*j+(i_+1)%4,4*j+4+(i_+1)%4,4*j+4+i_] for j in range(8) for i_ in range(4)]+[[3,2,1,0],[32,33,34,35]],q,L=[(v.x,v.y,v.z) for v in V])
                for t in(-.86,-.42,.42,.86):s.B('iron').lathe(M@Tr(0,0,t*sy*.5),[(pr(t)*1.0,-.13),(pr(t)*1.035,-.12),(pr(t)*1.035,.12),(pr(t)*1.0,.13)],28)
                s.B('frame').lathe(M@Tr(0,0,sy*.46),[(r*.84,0),(.001,.01)],24,.8);s.B('paint').lathe(M,[(pr(0)*1.012,-.42),(pr(.05)*1.014,.42)],28,(.80,.56,.10));s.B('rope').path([tuple(M@Vector(v)) for v in((0,0,sy*.46),(.1,0,sy*.60),(.35,-.1,sy*.66),(.5,-.2,sy*.58))],.07*k,1,6);s.B('glow').sph(M@Tr(.52,-.21,sy*.57),.14*k)
                for a in(-.32,.32):s.B('iron').box(M@Tr(0,-pr(0)*1.03,0)@Ry(a*2.4),.12,.03,.72,1,.01,'z',True) # a burnt X
            elif th=='ice':
                s.B('bomb').sph(M,sx*.30,1,16,10);s.B('frost').raw(*s.gem(M,sx*.44));rg=s.rg
                for i in range(15):
                    u=Vector(rg.standard_normal(3)).normalized();Q=M@Tr(*(u*sx*.34))@u.to_track_quat('Z','Y').to_matrix().to_4x4();l=sx*rg.uniform(.20,.38);s.B('frost').lathe(Q,[(sx*.10,0),(sx*.085,l*.5),(.004,l)],6)
            else:
                for x,y in((-.25,-.20),(.25,-.20),(0,.22)):
                    Q=M@Tr(x*sx,y*sx,-sy*.5);r=sx*.215;s.B('gas').lathe(Q,[(r*.9,0),(r,.08),(r,sy*.68),(r*.86,sy*.76),(r*.45,sy*.83),(.001,sy*.84)],22);s.B('iron').lathe(Q@Tr(0,0,sy*.82),[(r*.30,0),(r*.30,sy*.10),(r*.5,sy*.10),(r*.5,sy*.13),(.001,sy*.13)],12);s.B('paint').lathe(Q@Tr(0,0,sy*.44),[(r*1.01,0),(r*1.01,sy*.10)],22,(.80,.78,.70))
                for z in(-.30,.12):s.B('skip').path([tuple(M@Vector((.50*sx*math.cos(a),.50*sx*math.sin(a),sy*z))) for a in np.linspace(0,6.283,26)],.09*k,1,6)
        elif m=='load':
            r=sx*.5
            if th=='yard':s.B('skip').box(M@Tr(0,0,-sy*.05),sx*.98,sz*.8,sy*.8,1,.10,'x',True)
            else:
                s.B('iron').lathe(M@Tr(0,0,-sy*.5),[(.001,.02),(r*.60,0),(r*.70,.12),(r*.95,sy*.66),(r*1.02,sy*.68),(r*1.02,sy*.76),(r*.90,sy*.76),(r*.86,sy*.60)],28,1.2);[s.B('iron').lathe(M@Tr(0,0,-sy*.5+sy*z),[(r*(.70+.30*z)*1.0,-.12),(r*(.70+.30*z)*1.05,-.1),(r*(.70+.30*z)*1.05,.1),(r*(.70+.30*z)*1.0,.12)],28,.8) for z in(.18,.45)]
            for i in range(16):a=s.rg.uniform(0,6.28);q=r*.62*math.sqrt(s.rg.random());s.rock(M@Tr(q*math.cos(a),q*math.sin(a),sy*(.20+.10*s.rg.random())),(r*.5,)*3,'stone',True)
            top=M@Vector((0,0,sy/2+p['rope'])) if p.get('hung',True) else None;hk=M@Vector((0,0,sy*.62));s.B('iron').path([tuple(M@Vector((r*.95*math.cos(a),0,sy*.22+sy*.42*math.sin(a)))) for a in np.linspace(0,math.pi,14)],.10*k,1,7)
            if top is not None:s.B('rope').rod(tuple(hk),tuple(M@Vector((0,0,sy/2+p['rope']))),.15*k,1,9)
        elif m=='cart':
            q=s.B('iron') ;h=sy
            for sg in(-1,1):q.box(M@Tr(0,sg*sz*.44,h*.10),sx*.96,.14,h*.74,1.3,.03,'x',True);q.box(M@Tr(sg*sx*.45,0,h*.10),.14,sz*.86,h*.74,1.3,.03,'y',True);q.box(M@Tr(0,sg*sz*.46,h*.46),sx*1.0,.22,.20,.8,.04,'x',True);[q.box(M@Tr(u*sx,sg*sz*.47,h*.10),.16,.14,h*.74,.8,.03,'z',True) for u in(-.3,0,.3)]
            q.box(M@Tr(0,0,-h*.24),sx*.94,sz*.84,.14,1,.03,'x',True)
            for a in(-1,1):
                for b in(-1,1):q.lathe(M@Tr(a*sx*.30,b*sz*.40,-h*.34)@Rx(math.pi/2),[(.001,-.12),(h*.24,-.12),(h*.24,.02),(h*.29,.03),(h*.29,.10),(.001,.10)],22,.9)
            for i in range(22):s.rock(M@Tr(s.rg.uniform(-.38,.38)*sx,s.rg.uniform(-.34,.34)*sz,h*(.36+.22*s.rg.random())),(sx*.22,)*3,'stone' if th!='ice' else 'wood',True)
        elif m=='goblin':s.who.append((M,p))
    who=None
    def gem(s,M,r):
        P=[(0,0,1)]+[(math.cos(a)*.89,math.sin(a)*.89,.45) for a in np.arange(5)*1.2566]+[(math.cos(a)*.89,math.sin(a)*.89,-.45) for a in np.arange(5)*1.2566+.628]+[(0,0,-1)];F=[[0,1+i,1+(i+1)%5] for i in range(5)]+[[1+i,6+i,1+(i+1)%5] for i in range(5)]+[[1+(i+1)%5,6+i,6+(i+1)%5] for i in range(5)]+[[11,6+(i+1)%5,6+i] for i in range(5)];return [M@(Vector(p)*r) for p in P],F
    _rk={}
    def rock(s,M,sz,mat,round_=False):
        key=(round_,int(s.rg.integers(5)))
        if key not in s._rk:
            if round_:o=rockm(key[1]+3,s.m['iron'],3,14,.55,.88)[0];v=np.array([q.co for q in o.data.vertices]);v/=np.abs(v).max(0)*2
            else:
                bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.subdivide(number_cuts=13);bpy.ops.object.mode_set(mode='OBJECT');v=np.array([q.co for q in o.data.vertices]);r2=np.random.default_rng(key[1])
                u=np.abs(v)*2;w=np.sort(u,1);e=ss(.80,1.0,w[:,1])*ss(.80,1,w[:,2]);nn=sum(vnoise(v[:,a]*9+i*7,v[:,b_]*9+v[:,3-a-b_]*5,q,60+key[1]*7+i,4) for i,(a,b_,q) in enumerate(((0,1,4),(1,2,4),(0,2,3))))/1.7;v=v*(1-.055*e[:,None]-.030*np.maximum(0,nn+.4)[:,None])
            s._rk[key]=(v,[list(f.vertices) for f in o.data.polygons]);bpy.data.objects.remove(o)
        v,F=s._rk[key];V=v*np.array(sz);A=np.array(M);q=s.c(.85,1.1);s.B(mat).raw(V@A[:3,:3].T+A[:3,3],F,q,V+s.rg.uniform(-40,40,3))
    def done(s):
        for k,b in s.b.items():
            sm={'iron':38,'rope':60,'red':30,'gas':40,'glow':80,'bomb':80,'skip':35,'paint':30}.get(k,0)
            if b.v:b.obj('k_'+k,s.m[k],sm)
def pieceM(J,q): # the piece's frame from the game's pose: pad u,h,w -> blender x,d,y
    P=np.array([[1,0,0],[0,0,1],[0,1,0]],float);A=np.eye(4);A[:3,:3]=P@np.array(q['r']).reshape(3,3)@P;p=J['pad'];A[:3,3]=[p['x']+q['p'][0],p['d']+q['p'][2],p['y']+q['p'][1]];return Matrix(A.tolist())
def build(J,key,th):
    K=Kit(th);K.who=[];k=J['S']['k']
    for p,q in zip(J['S']['pieces'],J[key]):
        if q['a']:K.piece({**p,'hung':q['h']},pieceM(J,q),k)
    pd=J['pad']
    for g in J['S'].get('ground') or []:M=Tr(pd['x']+g['pos'][0],pd['d'],pd['y']+g['pos'][1]);K.rock(M@Ry(-(g.get('rot') or 0)),(g['size'][0],g['size'][2],g['size'][1]),'stone') if th!='yard' else K.beam(M,g['size'][0],g['size'][2],g['size'][1],'dark',True)
    # splinters where pieces have broken
    if key=='fall':
        rg=np.random.default_rng(4)
        for p,a,b in zip(J['S']['pieces'],J['hit'],J['fall']):
            if a['a'] and not b['a'] and p['m']!='goblin':
                sx,sy,sz=p['size'];M=pieceM(J,a);mt={'crate':'crate','keg':'red' if th=='mine' else 'frost' if th=='ice' else 'gas'}.get(p['m'],{'rotten':'rot','tough':'dark'}.get(p.get('str'),'wood') if p['m']=='timber' else 'stone')
                for i in range(int(26+4*min(12,sx*sy/2))):
                    u=np.array([rg.uniform(-.55,.55)*sx,rg.uniform(-.5,.5)*sz,rg.uniform(-.5,.5)*sy]);v=M@Vector(u);sp=rg.uniform(.3,2.6);y=max(pd['y']+.10,v.z-rg.uniform(0,.75)*sy);c=(v.x+rg.normal()*sp,v.y+rg.normal()*sp*.8,y+abs(rg.normal())*sp*.5);R_=Matrix.Rotation(rg.uniform(0,6.28),4,Vector(rg.standard_normal(3)));Q=Tr(*c)@R_;l=rg.uniform(.35,1.7)
                    if th=='mine' and p['m']!='stone':K.B(mt).box(Q,rg.uniform(.10,.32),rg.uniform(.06,.2),l,K.c(.9,1.4),.02,'z',True)
                    else:K.rock(Q,(l*.8,l*.6,l*.5),mt,True) if mt!='crate' else K.B(mt).box(Q,l,.06,l*.6,1,.01,'x',True)
    fn=CAST[th];pr=[];rg=np.random.default_rng(2)
    for i in range(min(3,len(K.who))):o=fn(i);pr.append(o)
    lo=[min(v.co.z for v in max(o,key=lambda q:len(q.data.vertices)).data.vertices) for o in pr] # onto its feet
    for i,(M,p) in enumerate(K.who):
        for o in pr[i%len(pr)]:d=o.copy();link(d);d.matrix_world=M@Tr(0,0,-p['size'][1]/2-lo[i%len(pr)]*k*1.08)@Rz(rg.uniform(-.35,.35))@Matrix.Scale(k*1.08,4)
    for o in sum(pr,[]):o.location=(0,-5000,-3000)
    K.done();return K
