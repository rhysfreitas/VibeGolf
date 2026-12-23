import sys;sys.path.insert(0,'../../greens');import greens as GRN
from shapely.geometry import Polygon
from scipy.ndimage import distance_transform_edt
import numpy as np,cv2,json,time
from scipy.spatial import cKDTree
from util import *;NH=H;from spec import *
t0=time.time();TAB={};GD=GRN.load('greens.json');GQ={}
def wn(X,Y,cell,seed,oct=4,ridged=False,gain=.5):
    o=np.zeros(X.shape,np.float32);a=1;t=0;am=1
    for k in range(oct):
        G=TAB.setdefault((seed,k),np.random.default_rng(seed*97+k).random((259,259)).astype(np.float32));G[-3:]=G[:3];G[:,-3:]=G[:,:3]
        c=cell/2**k;n=cv2.remap(G,((X/c+37.3*k)%256+1).astype(np.float32),((Y/c+11.7*k)%256+1).astype(np.float32),cv2.INTER_LINEAR if 0 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
        if ridged: n=1-abs(2*n-1);n=n*n;o+=a*n*am;am=np.clip(n*1.6,0,1)
        else: o+=a*(n-.5)
        t+=a;a*=gain
    return o/t
TY=[-60,430,600,740,850,900,980,1060,1120,1180,1300,1450,1590,1730,1930,2040,3000,6000];TZ=[40,42,51,57,61,65,78,92,101,104,108,113,118,123,139,146,190,330]
FX=[-9000,250,400,520,620,700,850,1000,1060,1092,1112,1134,1160,1210,1260,1340,1450,9000];FY=[430,440,436,424,428,436,446,440,410,330,262,300,352,368,352,390,420,430]
front=lambda X,Y:np.interp(X,FX,FY).astype(np.float32)
def macro(X,Y):
    ice=np.interp(Y,TY,TZ).astype(np.float32)+wn(X,Y,160,3,3)*7+wn(X,Y,46,4,2)*1.6
    cx=850+50*np.sin(Y/420.);hwid=np.interp(Y,[-9000,-1500,300,700,1300,1900,3000,7000],[2600,1300,690,560,590,640,1000,2600]);d=np.abs(X-cx)-hwid+wn(X,Y,240,8,4)*150
    r=wn(X,Y,900,11,7,True,.52);m=np.clip(d,0,None);mt=ice*(Y>300)+(1-np.exp(-m/330))*(170+760*r)+np.minimum(m,60)*.5
    return ice,np.where(d>0,mt,-1e3),d
def build(X,Y):
    ice,mt,d=macro(X,Y);sea=np.full(X.shape,-12.,np.float32);z=np.where(Y>front(X,Y),ice,sea);z=np.maximum(z,np.where(mt>-900,np.maximum(mt-0,0.5),-1e3));return z,ice,d
if __name__=='__main__':
    # far
    fr_=10.;fx,fy=-6000.,-7000.;fw,fh=1370,1500;X,Y=np.meshgrid((fx+fr_*np.arange(fw)).astype(np.float32),(fy+fr_*np.arange(fh)).astype(np.float32));z,ic,d=build(X,Y);z.astype(np.float32).tofile('data/ZF.f32');KF=np.where(d>0,1,0).astype(np.uint8);KF[(Y<front(X,Y))&(d<=0)]=5;KF.tofile('data/kindF.u8');print('far',time.time()-t0)
    X,Y=np.meshgrid((X0+R*np.arange(W)).astype(np.float32),(Y0+R*np.arange(NH)).astype(np.float32))
    ice,mt,d=macro(X,Y);T=ice.copy();rock=np.zeros(X.shape,np.uint8);ig=np.zeros(X.shape,bool)
    jx=wn(X,Y,22,21,3);jy=wn(X,Y,22,22,3);XJ=X+jx*16;YJ=Y+jy*16          # torn edges
    z=ice+wn(X,Y,13,23,2)*.5
    # icefall: the ice breaks into tilted blocks
    r=np.random.default_rng(8);n=520;px=r.uniform(300,1420,n);py=r.uniform(905,1135,n);py=py+25*np.sin(px/90);kd=cKDTree(np.c_[px,py*1.5]);w=(slice(int((850-Y0)/R),int((1210-Y0)/R)),slice(0,W));xx=XJ[w]*.35+X[w]*.65;yy=YJ[w]*.35+Y[w]*.65
    D,I=kd.query(np.c_[xx.ravel(),yy.ravel()*1.5],k=2);D=D.reshape(*xx.shape,2);i=I[:,0].reshape(xx.shape);hb=r.uniform(-6,15,n)*(1+.5*(r.random(n)<.18))*ss(898,935,py)*(1-ss(1100,1138,py));tx=r.uniform(-.35,.35,n);ty=r.uniform(-.15,.5,n)
    q_=np.c_[px,py]
    for a,b,wd,lo in(((1030,1200),(962,1006),20,-9),((962,1006),(892,846),24,-12),((1030,1200),(880,950),14,-5)):
        a=np.array(a,float);b=np.array(b,float);t=np.clip(((q_-a)@(b-a))/((b-a)@(b-a)),0,1);m=np.hypot(*(q_-a-t[:,None]*(b-a)).T)<wd;hb[m]=np.minimum(hb[m],lo);tx[m]*=.4;ty[m]*=.4
    top=np.interp(py[i],TY,TZ)+hb[i]+tx[i]*(X[w]-px[i])+ty[i]*(Y[w]-py[i]);e=D[...,1]-D[...,0];bl=top-26*(1-ss(1.,4.5,e));ed=ss(884,905,Y[w]+18*np.sin(X[w]/60))*(1-ss(1130,1158,Y[w]-25*np.sin(X[w]/90)));z[w]=np.where(ed>.5,bl,z[w])
    def crev(P,hw,dep,lip=1.2,jag=1.,wall=2.2):
        P=np.array(P,float);w=win(P,max(hw)+16);x,y=X[w]+jx[w]*14*jag,Y[w]+jy[w]*14*jag;dd,sd,(h,)=pline(P,x,y,hw);k=h-dd;c=np.clip(k/wall,0,1);hh=np.clip(h/4,0,1)
        lp=z[w]+lip*hh*np.exp(-np.maximum(-k,0)/4)*(sd>0);z[w]=np.where(c>0,np.minimum(lp,T[w]+3-(dep*hh+3)*c+wn(x,y,9,31,2)*3*c),lp)
    # moraine ribbon drawn by the 1st's grading below; scenic crevasses in families that bend and fan
    r=np.random.default_rng(3);allf=[np.array(f) for h in H.values() for f in h['fair']+[h['green']]+[np.array(h['tees'])]]
    allp=np.concatenate([np.array(spline(f,4)) if len(f)>4 else f for f in allf]);kt=cKDTree(allp)
    def family(c0,dirn,step,n,L,hw,bend,fan):
        c=np.array(c0,float);a=np.radians(dirn);s=np.array(step,float)
        for k in range(n):
            q=c+s*k+r.normal(0,1,2)*[24,8];aa=a+fan*k+r.normal(0,.14);l=L*r.uniform(.35,1.4);P=[q+np.array([np.cos(aa+bend*t),np.sin(aa+bend*t)])*l*t for t in np.linspace(-.5,.5,9)];h=np.array([0,.45,.8,1,1,.9,.65,.35,0])*hw*r.uniform(.6,1.25)
            if kt.query(P)[0].min()<14+hw: continue
            crev(P,h,26)
    family((330,1880),20,(6,-34),13,120,4,.5,.035);family((700,1900),-14,(8,-36),11,190,5,-.6,-.03);family((1000,1930),-25,(20,-30),6,150,4,-.5,-.04)
    family((760,1360),8,(6,-30),6,210,5,-.7,.0);family((1360,1500),-150,(-4,-36),7,130,5,.6,.07);family((380,1300),12,(5,-32),6,170,5,.5,.02);family((950,1420),-20,(24,-28),4,120,4,.5,.05)
    family((900,800),5,(10,-33),10,240,6,.4,-.02);family((1180,820),-12,(4,-34),12,190,5,-.5,.02);family((400,800),-20,(0,-36),10,130,5,.4,.03);family((700,560),10,(4,-26),5,120,4,.3,0)
    F=f3
    for P,h in(([F(168,24),F(200,25),F(240,25),F(285,27),F(330,24)],[0,3.5,6,8,7]),([F(166,-25),F(200,-23),F(240,-22),F(285,-24),F(322,-22)],[0,3.5,6,8,9]),([F(348,36),F(338,18),F(328,-6),F(326,-40),F(312,-72),F(300,-108)],[0,7,10,11,8,0]),([F(268,26),F(270,6),F(276,-22)],[4,8,5]),([F(298,26),F(301,2),F(302,-30)],[5,8,6]),([F(150,-78),F(200,-76),F(250,-78),F(310,-76),F(350,-60)],[0,5,8,8,0]),([F(180,92),F(240,97),F(310,96),F(380,78)],[0,6,8,0]),([F(352,-20),F(356,-60),F(344,-100)],[0,6,0])): crev(P,h,32,jag=.8)
    RIV=[(1405,1300),(1362,1240),(1352,1180),(1322,1132),(1284,1118),(1260,1140),(1250,1168),(1222,1180),(1190,1164),(1176,1130),(1182,1078),(1150,1058),(1112,1068),(1092,1094),(1090,1126)]
    rs=spline(RIV,8,False);rh=np.interp(np.arange(len(rs)),[0,8,60,95,len(rs)-1],[4,8.5,10.5,9.5,0]);w=win(rs,40);dd,sd,(h,)=pline(rs,X[w]+jx[w]*17,Y[w]+jy[w]*17,rh);k=np.clip((h-dd)/2.6,0,1);fl=T[w]-24;cut=T[w]+1-25*k;riv=(k>=1);z[w]=np.minimum(z[w],np.where(k>0,cut,1e9));z[w]=np.where(riv,np.interp(Y[w],[1050,1300],[78,83]),z[w]);RM=np.zeros(X.shape,bool);RM[w]=riv
    # the nunatak: facets of black rock standing out of the ice
    r=np.random.default_rng(12);
    def spire(cx,cy,zt,sl,ex,nf,rot):
        w=win([(cx-150,cy-150),(cx+150,cy+150)],0);a=X[w]-cx+jx[w]*18;b=Y[w]-cy+jy[w]*18;c,s=np.cos(rot),np.sin(rot);u=(a*c+b*s)/ex;v=-a*s+b*c;q=np.full(u.shape,-1e9,np.float32)
        for k in range(nf): t=2*np.pi*(k+r.uniform(-.25,.25))/nf;q=np.maximum(q,(u*np.cos(t)+v*np.sin(t))*r.uniform(.8,1.3))
        zz=zt-sl*q;zz=zz+wn(X[w],Y[w],26,41,4,True)*9-5;m=zz>z[w];z[w]=np.where(m,zz,z[w]);rock[w]=np.where(m,1,rock[w])
    for a in((1012,1652,238,2.55,1.5,5,1.2),(1040,1704,208,2.0,1.6,5,1.0),(984,1636,186,2.4,1.3,6,.5),(1046,1622,176,1.9,1.4,5,.2),(1075,1770,165,1.7,1.8,5,1.3)): spire(*a)
    crev([(958,1552),(976,1570),(990,1590),(1002,1592)],[0,8,8,0],15,jag=.4,wall=7)
    # the giant crevasse
    GC=[(816,754),(772,739),(704,716),(622,692),(590,664),(578,600),(570,532),(568,486),(604,400),(626,310)];GH=[6,17,25,31,33,29,29,33,36,58];GZ=[56,47,32,23,18,13.5,11,6.5,4,1.5]
    g=np.array([np.array(GC[int(t)])*(1-t%1)+np.array(GC[min(int(t)+1,9)])*(t%1) for t in np.linspace(0,9,73)]);ii=np.linspace(0,len(GC)-1,len(g));w=win(g,120);dd,sd,(h,fz)=pline(g,X[w]+jx[w]*5,Y[w]+jy[w]*5,np.interp(ii,range(10),GH),np.interp(ii,range(10),GZ));fl=wn(X[w],Y[w],17,51,3)*9+wn(X[w],Y[w],5,52,2)*2
    e=dd-h+fl;wz=fz+np.maximum(-e,0)*0+np.where(e>0,np.minimum(e*6,16)+np.clip((e-5)*7,0,99),0)+wn(X[w],Y[w],15,53,2)*.8;inn=(wz<z[w])&(Y[w]>front(X[w],Y[w])-6);z[w]=np.where(inn,wz,z[w]);GCm=np.zeros(X.shape,bool);GCm[w]=inn
    # the front and the bay
    fy_=front(X,Y)+wn(X,Y,38,61,3)*34+np.round(wn(X,Y,24,62,1)*5)*3;fd=Y-fy_;lean=np.clip((fd)*5.5+np.floor(fd/3)*0,-14,200)+wn(X,Y,8,63,2)*5
    sea=np.full(X.shape,-12.,np.float32);z=np.where(fd>0,np.minimum(z,np.maximum(lean,z*0+.4)),sea)
    berg=np.zeros(X.shape,bool);r=np.random.default_rng(17);n=2600;P=np.c_[r.uniform(230,1470,n),r.uniform(-90,470,n)];kd=cKDTree(P);w=(slice(0,int((475-Y0)/R)),slice(0,W));D,I=kd.query(np.c_[X[w].ravel()+jx[w].ravel()*5,Y[w].ravel()+jy[w].ravel()*5],k=2);D=D.reshape(*X[w].shape,2);i=I[:,0].reshape(X[w].shape);e=D[...,1]-D[...,0]
    near=wn(P[:,0:1].astype(np.float32),P[:,1:2].astype(np.float32),150,71,2)[:,0];keep=near+r.uniform(-.13,.13,n)>-.06
    A8=[(1046,286),(1016,288),(984,270),(944,226),(912,196),(884,160),(858,140),(866,104),(900,98),(930,124),(956,150),(980,180),(1010,214),(1032,240)]
    A9=[(866,66),(872,50),(912,52),(960,76),(1040,82),(1100,68),(1180,72),(1250,112),(1276,170),(1280,250),(1262,330),(1160,360),(1120,250),(1112,205),(1090,188),(1050,150),(990,122),(930,108),(892,100)]
    A7=[(622,296),(700,308),(742,326),(800,336),(860,338),(930,336),(968,312),(1010,298),(1040,306),(1052,340),(1040,430),(640,440),(600,380)]
    F1=[(776,316),(806,331),(854,325),(872,292),(850,264),(800,260),(774,288)];F2=[(876,308),(916,323),(950,310),(962,274),(934,250),(894,252),(872,282)]
    big=np.maximum.reduce([psd(p,X[w]+jx[w]*6,Y[w]+jy[w]*6) for p in(A7,A8,A9,F1,F2)]);lone=np.maximum.reduce([psd(p,P[:,0],P[:,1]) for p in(F1,F2)]);pd=np.maximum.reduce([psd(p,P[:,0],P[:,1]) for p in(A7,A8,A9,F1,F2)]);keep&=pd<-11
    hp=r.uniform(.35,1.0,n);sheet=np.where(keep[i]&(e>1.5),hp[i],-12);sheet=np.maximum(sheet,np.where(keep[i]&(e>1.5)&(e<4.5),hp[i]+.5*(wn(X[w],Y[w],5,73,2)+.25),-12))
    big_=np.full(X.shape,-999.,np.float32);big_[w]=np.where(berg[w],99,big)
    bz=.95+wn(X[w],Y[w],30,74,3)*.9+np.exp(-np.abs(big-1.5)/1.6)*.5*(wn(X[w],Y[w],7,75,2)+.4);sheet=np.where(big>0,np.maximum(bz,.45),sheet);sheet=np.where((big<=0)&(big>-7),-12,sheet)
    LD=[(905,322),(909,344),(918,366),(914,392)];ld,_,(lh,)=pline(LD,X[w]+jx[w]*12,Y[w]+jy[w]*12,[10,8.5,7,0]);sheet=np.where(ld<lh,-12,sheet)
    sheet=np.where((big<=0)&(sheet>-5),.15,sheet)
    seaice=(fd[w]<=0)&(sheet>-5);z[w]=np.where((fd[w]<=0)|((fd[w]<9)&(z[w]<sheet)),sheet,z[w])
    # bergs: tilted slabs
    def slab(P,za,g,seed=1):
        P=np.array(P,float);w=win(P,12);s=psd(P,X[w]+jx[w]*9,Y[w]+jy[w]*9);c=P.mean(0);tp=za+g[0]*(X[w]-c[0])+g[1]*(Y[w]-c[1])+wn(X[w],Y[w],20,80+seed,3)*2.5;zz=np.minimum(tp,s*7);m=s>0;big_[w]=np.where(m,99,big_[w]);z[w]=np.where(m,np.maximum(zz,.3),z[w])
    slab([(846,150),(872,162),(888,156),(866,140),(864,116),(884,100),(918,98),(910,86),(874,76),(836,92),(824,124)],20,(-.42,-.12),1)
    slab([(716,196),(752,214),(792,206),(800,176),(764,158),(724,166)],17,(.30,-.22),2);slab([(1010,20),(1046,38),(1090,26),(1084,-14),(1034,-22)],19,(.1,-.38),3);slab([(560,190),(610,206),(634,176),(604,140),(560,150)],24,(-.25,.2),4);slab([(1330,120),(1372,150),(1410,118),(1390,70),(1344,78)],27,(.35,.1),5);slab([(480,60),(520,90),(560,66),(540,24),(496,20)],14,(.2,.3),6)
    # rock walls of the valley
    m=(mt>z)&(d>0);z=np.where(m,np.maximum(mt+wn(X,Y,24,91,4,True)*7,.5),z);rock[m]=1
    z=z.astype(np.float32);z=np.where((rock==1)|(z<-5),z,cv2.GaussianBlur(z,(0,0),.64/R))
    # golf
    fF=np.full(X.shape,-300.,np.float32);fG=fF.copy();fB=fF.copy();fT=fF.copy()
    def grade(polys,pts,B,mode='blend',und=.7,sl=.75,mat=None):
        A=np.concatenate(polys);w=win(A,B+30);s=np.maximum.reduce([psd(p,X[w],Y[w]) for p in polys]);tz=rbf(pts,X[w],Y[w],.02)+wn(X[w],Y[w],48,101,2)*2*und+wn(X[w],Y[w],19,102,2)*.5*und
        if mode=='bank': n_=wn(X[w],Y[w],16,103,4,True)*5-1.5;o=np.maximum(-s-1.5,0);bz=tz-sl*o-np.clip(o/6,0,1)*n_*.8;m=(bz>z[w])|(s>0);nz=np.where(s>-1.5,tz,np.maximum(z[w],bz));
        else: a=ss(-B,-.5,s);nz=z[w]*(1-a)+tz*a;m=s>-B*.6
        z[w]=nz
        if mat is not None: rock[w]=np.where(m,6 if mode=='bank' else mat,rock[w])
        return w,s
    def tees(n,zs=None,r_=4.6):
        for k,t in enumerate(H[n]['tees']+[TIPS[n][:2]]):
            u=np.array(H[n]['line'][1])-np.array(t,float);u/=np.hypot(*u);v=np.array([-u[1],u[0]]);t=np.array(t,float);P=[t+u*a+v*b for a,b in((-6,-4),(5,-4.4),(6,4),(-5,4.6))];w=win(P,26);s=psd(P,X[w],Y[w]);zz=z[w][s>0].mean() if zs is None else (zs+[TIPS[n][2]])[k];a=ss(-11 if n not in(1,6) else -6,-1.,s);z[w]=z[w]*(1-a)+zz*a;
            if k<4: fT[w]=np.maximum(fT[w],s)
            RM[w]&=s<-8
    def S(p,k=.2):
        p=np.array(p,float)
        for _ in range(3): q=np.roll(p,-1,0);p=np.stack([p*(1-k)+q*k,p*k+q*(1-k)],1).reshape(-1,2)
        return p
    for n,q in GD.items():              # greens.json: the outline (null: the old one) and the sand beside it
        P0=S(H[n]['green']);gp=Polygon(P0).buffer(0);q=GQ[n]=GRN.Green(q,own=lambda x,y,P0=P0:-psd(P0,np.asarray(x),np.asarray(y)),seed=n)
        if not q.q.get('keep'): H[n]['sand']=[b for b in H[n]['sand'] if Polygon(b).distance(gp)>16]
        H[n]['green']=GRN.edge(q);H[n]['sand']=list(H[n]['sand'])+GRN.polys(q)
    GRN.save('data/greens.json',GQ);json.dump({n:H[n]['sand'] for n in H},open('data/sand.json','w'))
    G={1:(dict(pts=[(479,1956,150.5),(482,1932,148),(495,1878,143),(512,1858,140.5),(528,1842,139),(548,1870,140),(576,1790,135.6),(560,1735,133),(606,1735,132.4),(600,1690,131.6),(540,1665,131),(484,1592,128),(466,1590,129),(508,1590,126.8),(470,1550,128),(530,1508,125.5),(577,1452,124.6),(560,1440,124.6),(594,1462,124.2),(582,1430,124.9)],B=60,mode='bank',mat=1),[151,147,144.4,142.4]),
     2:(dict(pts=[(652,1418,115),(700,1450,115.5),(760,1475,116.5),(752,1494,117),(806,1490,120.8),(790,1530,124.4),(846,1506,125),(835,1562,131),(872,1520,130.6),(866,1578,135),(915,1565,141.5),(905,1592,142),(930,1590,146.2),(944,1590,149.3),(953,1604,149.8),(966,1600,149.9),(958,1622,150.4)],B=34),[116.6,116.8,117.4,118]),
     3:(dict(pts=[(*f3(56,0),119.5),(*f3(84,0),116),(*f3(120,0),114),(*f3(130,50),114.5),(*f3(170,-50),112.4),(*f3(212,50),111),(*f3(212,72),112.6),(*f3(212,0),111.6),(*f3(250,0),110.6),(*f3(250,-60),110.8),(*f3(290,-48),109.4),(*f3(300,60),108),(*f3(350,50),107),(*f3(385,2),106.4),(*f3(388,-30),106.4),(*f3(406,-10),106.9),(*f3(418,-30),107.4),(*f3(404,-56),107),(*f3(424,-52),107.8)],B=9),[136,131,118.5,116.4]),
     4:(dict(pts=[(1302,1182,111),(1323,1190,112),(1284,1160,104.6),(1262,1136,103.4),(1204,1160,103.6),(1180,1156,103.8),(1158,1140,103.8),(1284,1176,107),(1270,1172,105),(1212,1140,103.2),(1236,1150,102.6),(1120,1108,103.4),(1130,1138,104),(1152,1120,102.9),(1146,1102,102.8),(1134,1118,103.5)],B=11,und=.3),[111.5,107.5,105.2,103.6]),
     5:(dict(pts=[(1039,1225,107),(1030,1200,106),(1010,1154,103.5),(1040,1150,103.5),(1000,1130,101),(1004,1108,97),(1012,1092,93.8),(1000,1072,90.4),(946,1062,87.6),(940,1034,85.8),(985,1034,87.2),(998,1000,84.4),(962,1006,84),(930,1000,82.6),(950,978,82.4),(976,976,83.2),(944,956,81.4),(966,952,82),(922,972,78.2),(906,966,75.8),(860,972,73.5),(908,962,74.6),(880,935,71),(854,930,70),(916,900,67),(880,884,63.4),(892,864,61.2),(892,846,60.6),(906,832,60.3),(878,834,61),(904,858,61)],B=7),[111.5,108.5,106,104.8]),
     6:(dict(pts=[(700,722,31.5),(696,708,31),(660,706,28),(628,685,24.6),(601,706,25.6),(578,690,25.4),(595,672,22.6),(624,652,24.6),(570,620,19),(604,600,19.6),(550,560,15),(588,540,15.4),(536,500,12.8),(580,500,11.6),(556,455,10),(588,460,9.4),(572,415,7.6),(604,400,6.6),(604,360,5.2),(632,364,5),(616,338,4.6),(636,344,4.5)],B=8),[62,60,55.5,49]),
     7:(dict(pts=[(756,350,1.9),(800,352,1.8),(800,378,3.4),(850,352,1.8),(850,384,3.5),(906,352,1.7),(900,380,3),(786,300,1.5),(812,320,2.2),(850,290,1.3),(800,272,1.3),(890,300,1.4),(940,300,2.1),(920,264,1.3),(945,280,1.6),(990,330,2.5),(1003,330,2.3),(1018,332,2.6),(1000,316,2.0),(1000,344,2.6)],B=5,und=.35),[13,7,4.6,3.6]),
     8:(dict(pts=[(936,172,.95),(918,159,1.0),(906,148,1.25),(888,132,2.0),(874,120,2.6),(896,120,2.3),(880,146,2.35)],B=6,und=.15),[3.4,3,2.6,2.2]),
     9:(dict(pts=[(1040,102,1.4),(1096,84,1.4),(1090,130,2.6),(1106,152,2.2),(1135,165,1.7),(1150,120,1.5),(1170,200,1.6),(1200,120,2),(1230,150,2.6),(1236,200,2.3),(1224,262,2.5),(1240,276,3.),(1244,254,2.6),(1224,274,2.9)],B=9,und=1.35),[10,5.6,3.6,2.6])}
    for n in H:
        k,zs=G[n]
        if n==4:
            for q in BR: w,b=grade([np.array(q)],k['pts'],5,und=.2);RM[w]&=b<-1.;fF[w]=np.maximum(fF[w],b-1.5)
        if n==3: grade([np.array([f3(-30,-9),f3(-30,8),f3(12,8),f3(33,10),f3(33,-3),f3(10,-7)])],[(*f3(-22,0),138.2),(*f3(0,0),136),(*f3(-8,8),136.4),(*f3(10,-6),135.4),(*f3(24,4),131),(*f3(32,8),130.6),(*f3(30,0),130.4)],50,mode='bank',mat=1,sl=.85)
        if n==5: grade([S([(1026,1238),(1050,1234),(1048,1160),(1030,1118),(996,1120),(996,1160)])],k['pts'],16)
        if n in(2,3): w,_=grade([S([(640,1408),(640,1424),(720,1476),(790,1520),(800,1490),(730,1450)] if n==2 else [f3(-9,-9),f3(-9,9),f3(60,12),f3(150,30),f3(150,-30),f3(60,-9)])],k['pts'],38 if n==2 else 30)
        if n==2: grade([S(H[2]['fair'][0],.1)],k['pts'],74)   # the snow tail's sides ease away, so a wide miss still has a shot
        if n==6: grade([np.array([(604.3, 341.6), (576.0, 351.7), (575.0, 369.6), (587.4, 388.2), (603.5, 390.0), (616.8, 375.5)])],[(602.3, 346.9, 3.0), (613.4, 372.6, 3.2), (591.2, 351.7, 1.6), (593.1, 366.1, 1.7), (599.5, 380.8, 1.9), (582.1, 370.9, 1.3)],7,und=.15)   # solid ice round the bunker by the green
        polys=[S(p,.1) for p in H[n]['fair']]+[S(H[n]['green'])]+([np.array([(468,1966),(490,1968),(500,1908),(512,1868),(498,1846),(480,1876),(474,1910)])] if n==1 else [np.array([(908,1568),(918,1590),(932,1606),(944,1600),(946,1584),(938,1572),(922,1562)])] if n==2 else []);grade(polys,**k)   # 2: the bank up to the green, not a pit in front of it
        if n==6:   # keep the crevasse floor open beyond the grass line
            pass
        for p in H[n]['fair']: w=win(p,25);fF[w]=np.maximum(fF[w],psd(S(p,.1),X[w],Y[w]))
        w=win(H[n]['green'],25);fG[w]=np.maximum(fG[w],psd(S(H[n]['green']),X[w],Y[w]));tees(n,zs)
    fF=np.where(abs(fF)<20,fF+wn(X,Y,24,110,3)*5*(1-ss(-9,-1,fG)),fF)
    LK=np.zeros(X.shape,bool);w=win(LD,20);LK[w]=pline(LD,X[w]+jx[w]*12,Y[w]+jy[w]*12,[10,8.5,7,0])[0]<pline(LD,X[w]+jx[w]*12,Y[w]+jy[w]*12,[10,8.5,7,0])[2][0];z=np.where(LK,-12,z);fF=np.where(LK,-20,fF)
    # smooth greens
    q=cv2.GaussianBlur(z,(0,0),1.65/R);a=ss(-1,1.5,fG);z=z*(1-a)+q*a
    for n,(k,shp) in GREENS.items():
        if n in GQ and not GQ[n].plain: continue
        w=win(H[n]['green'],16);x_,y_=H[n]['pin'];zp=z[int(round((y_-Y0)/R)),int(round((x_-X0)/R))];a=ss(-7,-1,fG[w]);q=zp+(z[w]-zp)*k
        for kind,px,py,ang,amp,wd in shp:
            c_,s_=np.cos(np.radians(ang)),np.sin(np.radians(ang));dd=(X[w]-px)*c_+(Y[w]-py)*s_;q=q+(amp*ss(-wd,wd,dd) if kind=='tier' else amp*np.exp(-(dd/wd)**2) if kind=='ridge' else amp*np.exp(-((X[w]-px)**2+(Y[w]-py)**2)/wd**2))
        z[w]=z[w]*(1-a)+q*a
    for n,q in GQ.items():              # a green's own surface (greens.json), and the ground beside it brought up to it for the sand
        w=win(H[n]['green'],26);d=q.sd(X[w],Y[w])
        if not q.plain: zc=float(np.median(z[w][d<-2]));a=ss(9,1,d);z[w]=z[w]*(1-a)+(zc+q.z(X[w],Y[w]))*a
        if q.masks: ij=distance_transform_edt(d>-.6,return_distances=False,return_indices=True);a=ss(13,1.5,q.sdb(X[w],Y[w]))*ss(-.2,1.5,d);z[w]=z[w]*(1-a)+(z[w][ij[0],ij[1]]-.1)*a
    for n in H:                         # sand
        for p in H[n]['sand']: w=win(p,10);s=psd(S(p),X[w],Y[w]);z[w]=np.where(s>-.3,np.maximum(z[w]-ss(-.3,2.6,s)*1.1,np.minimum(z[w],.35)),z[w]);z[w]+=np.exp(-((s+1.2)/1.1)**2)*.25;fB[w]=np.maximum(fB[w],s)
    ed=.9*(wn(X,Y,6,105,2));fF=np.where(fF>-6,fF+ed*0,fF)
    z=z.astype(np.float32)
    # kinds: 0 snow 1 rock 2 glacier ice 3 sea ice 4 melt water 5 water
    gx=cv2.Sobel(z,cv2.CV_32F,1,0,ksize=3)/8/R;gy=cv2.Sobel(z,cv2.CV_32F,0,1,ksize=3)/8/R;s=np.hypot(gx,gy);K=np.zeros(X.shape,np.uint8);K[(rock==0)&(s>.62)]=2;blue=(wn(X*.45+Y*.12,Y,42,107,4)+.12*wn(X*.4,Y,14,108,2))
    K[(rock==0)&(blue>.12)&(Y<1960)&(fd>4)&(s<.5)]=2;K[GCm&(K==0)&(fF<-2)&(blue>-.05)]=2;K[rock==1]=1;K[rock==6]=6;b=(fd<=2)&(z<1.9)&(rock==0)&(z>-5);K[b]=3;K[RM]=4;K[(z<0)]=5
    K[(K==3)&(big_>-900)&(big_<=0)&(z<.3)]=7
    dep=cv2.GaussianBlur(ice,(0,0),1)-z;L=np.zeros(X.shape,np.uint8)
    TP=cv2.dilate(z,np.ones((37,37),np.uint8));TP=cv2.GaussianBlur(TP,(0,0),6.75/R)
    M=np.stack([np.clip(fF,-300,300),np.clip(fG,-300,300),np.clip(fB,-300,300),np.clip(fT,-300,300)],-1);(M*100).clip(-32000,32000).astype(np.int16).tofile('data/mask.i16')
    z.astype(np.float32).tofile('data/Z.f32');K.tofile('data/kind.u8');TP.astype(np.float32).tofile('data/top.f32');GCm.tofile('data/gc.u8');json.dump(dict(near=[X0,Y0,R,W,NH],far=[fx,fy,fr_,fw,fh]),open('data/meta.json','w'))
    json.dump([H[n] for n in H],open('data/holes.json','w'));print('near',z.shape,time.time()-t0)
    sh=np.clip(.55-.35*gx+.25*gy,0,1);C=np.array([[245,240,235],[90,90,95],[235,200,150],[225,215,200],[190,150,40],[90,50,20],[70,75,85],[215,205,190]],np.float32)[K]*sh[...,None];C[(fF>0)|(fT>0)]=C[(fF>0)|(fT>0)]*.6+np.array([120,200,120])*.4;C[fG>0]=(60,190,60);C[fB>0]=(40,40,40)
    o=cv2.flip(cv2.resize(C,None,fx=.37,fy=.37,interpolation=cv2.INTER_AREA),0);cv2.imwrite('out/shade.jpg',o.clip(0,255).astype(np.uint8))
