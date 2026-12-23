# the game's own hardware, better made: floodlight masts, the giant hoop, cars
from hk import *
def mast(B_,x,f,y,h,aim,e=0,cols=3,rows=2,col=(1,.93,.80)): # a tapered steel mast with a rack of LED heads
    B_['steel'].lathe(Tr(x,f,y),[(.62,-.3),(.62,.5),(.42,.55),(.36,h*.5),(.24,h)],14,col=(.34,.35,.37));B_['steel'].lathe(Tr(x,f,y),[(.80,-.5),(.80,.35),(.001,.36)],14,col=(.45,.44,.42));p=Vector((x,f,y+h));d=(Vector(aim)-p);yaw=math.atan2(d.x,d.y);tl=math.atan2(-d.z,math.hypot(d.x,d.y));Q=Tr(*p)@Rz(-yaw)
    for r in range(rows):
        B_['steel'].rod(Q@Vector((-cols*.8,0,.2-r*1.35)),Q@Vector((cols*.8,0,.2-r*1.35)),.10,(.3,.31,.33),8)
        for c in range(cols):
            H=Q@Tr((c-(cols-1)/2)*1.5,.25,.2-r*1.35)@Rx(-tl);B_['dark'].box(H@Tr(0,-.1,-.45),1.22,.30,.92,(.09,.09,.10));[B_['dark'].box(H@Tr(-.5+i*.2,-.33,-.4),.03,.18,.8,(.13,.13,.14)) for i in range(6)];B_['lamp'].q([H@Vector(v) for v in((.52,.06,-.37),(-.52,.06,-.37),(-.52,.06,.38),(.52,.06,.38))],[(0,0),(1,0),(1,1),(0,1)],col);[B_['dark'].box(H@Tr(0,.09,-.37+.25*i),1.04,.03,.035,(.05,.05,.05)) for i in range(4)]
    [B_['steel'].rod(Vector((x+.40-.1*i/30,f,y+3+i*(h-4)/30)),Vector((x+.62-.1*i/30,f,y+3+i*(h-4)/30)),.018,(.4,.4,.42),5) for i in range(30)]
    if e:spot(tuple(p+d.normalized()*1.2),aim,col,e,78,.9,.9)
def hoop(B_,x,f,rim,ground,arm=3.2,pole=True,board=None,net=False):
    """the game's: a rim 0.85 m round, its board 6.3 by 3.7 behind it"""
    r=C['HOOP']['r'];bf=f+r+.45;O=(.95,.17,.012)
    B_['orange'].path([(x+r*math.cos(a),f+r*math.sin(a),rim) for a in np.linspace(0,6.28319,49)],.075,O,8);B_['orange'].box(Tr(x,f+r+.22,rim-.10),.75,.5,.16,O);[B_['orange'].rod((x+s*.30,bf,rim-.7),(x+s*.45,f+r*.75,rim-.05),.04,O,6) for s in(-1,1)]
    n=16;Z=[0,.42,.85,1.25,1.6];W=[1,.86,.74,.64,.60] # the game hangs its own net: it sways
    for k in range(4 if net else 0):
        for i in range(n):
            for s in(0,1):a,b=(i+.5*(k%2))/n*6.283,(i+.5*(k%2)+(.5 if s else -.5))/n*6.283;B_['net'].rod((x+r*W[k]*math.cos(a),f+r*W[k]*math.sin(a),rim-Z[k]),(x+r*W[k+1]*math.cos(b),f+r*W[k+1]*math.sin(b),rim-Z[k+1]),.030,(.92,.92,.88),4)
    M=Tr(x,bf,rim-.6);w,h=6.3,3.7
    if board:quad(M@Tr(0,-.02,0),w,h,board,'board')
    B_['steel'].box(M@Tr(0,.10,0),w,.18,h,(.62,.62,.60));[B_['steel'].box(M@Tr(s*w/2,.05,-.06),.20,.30,h+.12,(.30,.31,.33)) for s in(-1,1)];[B_['steel'].box(M@Tr(0,.05,z),w+.2,.30,.20,(.30,.31,.33)) for z in(-.12,h-.06)]
    if pole:
        P=bf+arm;B_['steel'].lathe(Tr(x,P,ground),[(.95,-.4),(.95,.5),(.50,.55),(.50,1.2),(.40,1.3),(.36,rim-ground+2.6),(.001,rim-ground+2.7)],18,col=(.17,.18,.20))
        for s in(-1,1):B_['steel'].path([(x+s*.2,P,rim+2.2),(x+s*1.2,(P+bf)/2,rim+2.3),(x+s*1.6,bf+.2,rim+2.2)],.14,(.17,.18,.20),8);B_['steel'].path([(x+s*.2,P,rim-1.6),(x+s*1.2,bf+.2,rim+.1)],.12,(.17,.18,.20),8)
        B_['orange'].lathe(Tr(x,P,ground+.6),[(.60,0),(.62,.1),(.62,2.0),(.60,2.1)],18,col=(.62,.10,.012))
def boardart(d,im): # what is painted on the backboard
    W,H=im.size;d.rectangle((0,0,W,H),fill=(236,232,220));q=W/6.3
    d.rectangle((q*.12,q*.12,W-q*.12,H-q*.12),outline=(214,74,16),width=int(q*.16));cx=W/2;b=H-q*.62;d.rectangle((cx-q*.95,b-q*1.45,cx+q*.95,b),outline=(214,74,16),width=int(q*.14));f=font(int(q*.95));t='H O R S E';w=d.textlength(t,font=f);d.text((cx-w/2,q*.38),t,font=f,fill=(28,34,52))
def car(B_,M,col,kind='sedan'):
    """rounded in every direction: a hull and a cabin, each a run of cross sections"""
    L,wd={'sedan':(4.7,.91),'suv':(4.8,.97),'pickup':(5.4,.98)}[kind];X=np.linspace(-L/2,L/2,41);u=(X+L/2)/L # nose at +x
    if kind=='sedan':zs=np.interp(u,[0,.04,.20,.55,.72,.95,1],[.72,.93,.98,.96,.93,.76,.55]);cab=[(.14,.0),(.27,.40),(.40,.49),(.55,.47),(.72,.0)]
    elif kind=='suv':zs=np.interp(u,[0,.03,.3,.7,.95,1],[.80,1.04,1.06,1.04,.94,.70]);cab=[(.02,.0),(.06,.55),(.30,.68),(.55,.66),(.74,.0)]
    else:zs=np.interp(u,[0,.02,.40,.42,.72,.95,1],[.95,1.06,1.06,1.08,1.08,1.0,.75]);cab=[(.395,.0),(.42,.62),(.52,.68),(.60,.64),(.74,.0)]
    zb=np.interp(u,[0,.05,.95,1],[.42,.26,.26,.36]);W=wd*np.interp(u,[0,.03,.12,.88,.97,1],[.80,.93,1,1,.90,.70]);P=M
    sec=[[(-.90,0),(-.99,.18),(-1,.55),(-.97,.86),(-.86,.985),(-.45,1.015),(0,1.02),(.45,1.015),(.86,.985),(.97,.86),(1,.55),(.99,.18),(.90,0)]]
    V=[[P@Vector((X[i],a*W[i],zb[i]+(zs[i]-zb[i])*b)) for a,b in sec[0]] for i in range(41)]
    BC=B_['paint']
    for i in range(40):
        for j in range(12):BC.q((V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1])[::-1],[(0,0)]*4,col)
    for i,o in((0,1),(40,-1)):[BC.q((V[i][0],V[i][j],V[i][j+1],V[i][j+1])[::o],[(0,0)]*4,col) for j in range(1,12)]
    uc=np.linspace(cab[0][0],cab[-1][0],25);hc=np.interp(uc,[q[0] for q in cab],[q[1] for q in cab]);hc=np.convolve(np.pad(hc,2,'edge'),[.1,.2,.4,.2,.1],'valid');hc[0]=hc[-1]=0;zc=np.interp(uc,u,zs)-.02
    S=[(-.88,0),(-.80,.5),(-.72,.90),(-.60,1.0),(0,1.04),(.60,1.0),(.72,.90),(.80,.5),(.88,0)];V=[[P@Vector((uc[i]*L-L/2,a*wd*(1-.06*(i in(0,24))),zc[i]+hc[i]*b)) for a,b in S] for i in range(25)];top=hc.max()
    for i in range(24):
        for j in range(8):
            roof=j in(3,4) and hc[i]>top*.80 and hc[i+1]>top*.80 or j in(2,5) and hc[i]>top*.6 or (j in(0,1,6,7) and i in(10,11) and hc[i]>.2);(BC if roof else B_['carglass']).q((V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1])[::-1],[(0,0)]*4,col if roof else (.012,.014,.017))
    for a in(-.30,.31):
        for s in(-1,1):
            Q=P@Tr(a*L,s*(wd-.10),.34)@Rx(s*math.pi/2);B_['dark'].lathe(Q@Tr(0,0,-.14),[(.42,.20),(.42,.245),(.001,.247)],20,col=(.006,.006,.007));B_['dark'].lathe(Q,[(.34,-.10),(.345,.10),(.29,.125),(.23,.12)],20,col=(.022,.022,.024));B_['steel'].lathe(Q,[(.23,.10),(.21,.125),(.06,.10),(.001,.12)],10,col=(.45,.46,.48))
    for s in(-1,1):B_['tail'].box(P@Tr(-L/2+.05,s*wd*.68,zs[1]-.24),.10,.34,.14,(.8,.02,.012));B_['carglass'].box(P@Tr(L/2-.10,s*wd*.66,zs[-2]-.13),.16,.36,.13,(.55,.56,.58))
    if kind=='pickup':B_['dark'].box(P@Tr(-L*.31,0,1.0),L*.33,1.62,.075,(.02,.02,.022))
def gmats():
    m=dict(led=emi('led',5.5),dark=vc('dark',.5,.3,.2),steel=vc('steel',.38,.75,.3),flag=vc('flagc',.8,0,.1),lamp=emi('lampf',60,False),orange=vc('orange',.35,0,.15),net=vc('net',.9),paint=vc('cpaint',.28,.35,.05,0,1.),carglass=vc('carg',.05,0,0,0),tail=emi('tail',1.2,False));n=N('flagt');p=n.n('BsdfPrincipled');n.l(at(n),p.inputs['Base Color']);t=n.n('BsdfTranslucent');n.l(at(n),t.inputs[0]);x=n.n('MixShader');x.inputs[0].default_value=.45;n.l(p.outputs[0],x.inputs[1]);n.l(t.outputs[0],x.inputs[2]);n.l(x.outputs[0],n.out.inputs[0]);m['flag']=n.m;m['pole']=vc('polem',.4,0,.12);return m
SMOOTH=('paint','carglass','steel','led','orange','brass','bulb','iron','flag','ball','clay','tank')
