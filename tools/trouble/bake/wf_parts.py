# lofted shapes for the helicopter, the tanker and the bucket
from build import *
def loft(bb,M,secs,n=28,col=(1,1,1),ex=2.4,cols=None): # super-ellipse rings (y, cz, w, h)
    k=len(bb.v)
    for y,cz,w,h_ in secs:
        for i in range(n):a=i*2*math.pi/n;c_,s_=math.cos(a),math.sin(a);bb.v.append(tuple(M@Vector((w*abs(c_)**(2/ex)*(1 if c_>0 else -1),y,cz+h_*abs(s_)**(2/ex)*(1 if s_>0 else -1)))))
    for j in range(len(secs)-1):
        for i in range(n):bb.f.append((k+j*n+i,k+j*n+(i+1)%n,k+(j+1)*n+(i+1)%n,k+(j+1)*n+i));bb.c.append(cols(j,i) if cols else col)
def foil(bb,M,a,b_,ca,cb,th,col): # a wing panel from a to b
    k=len(bb.v);pr=[(0,0),(.08,.5),(.3,.62),(.7,.34),(1,0),(.7,-.2),(.3,-.36),(.08,-.3)]
    for p_,c_ in((a,ca),(b_,cb)):[bb.v.append(tuple(M@Vector((p_[0],p_[1]-u*c_,p_[2]+v*c_*th*2)))) for u,v in pr]
    for i in range(8):bb.f.append((k+i,k+(i+1)%8,k+8+(i+1)%8,k+8+i));bb.c.append(col)
    bb.f+=[tuple(range(k+7,k-1,-1)),tuple(range(k+8,k+16))];bb.c+=[col]*2
def tanker(M):
    q=B();WHT,RD2=(.88,.87,.84),(.60,.03,.015);loft(q,M,[(11,.1,.05,.05),(10.6,.1,.55,.5),(9.6,.15,1.1,1.1),(8,.2,1.45,1.55),(4,.2,1.55,1.65),(-3,.2,1.55,1.65),(-7,.5,1.15,1.25),(-11,1.0,.5,.6),(-12.4,1.15,.1,.2)],24,WHT,2,lambda j,i:RD2 if (15<=i<=20 and 2<=j<=6) or j<1 else (.02,.03,.04) if j==2 and 4<=i<=7 else WHT)
    for s_ in(-1,1):foil(q,M,(s_*1.2,2.4,1.5),(s_*13.5,1.2,2.2),3.6,1.7,.13,WHT);foil(q,M,(s_*11.2,1.5,2.08),(s_*13.6,1.2,2.22),2.0,1.7,.15,RD2);foil(q,M,(s_*.3,-9.6,1.5),(s_*4.8,-10.4,1.6),2.4,1.2,.11,WHT);[loft(q,M@Matrix.Translation((s_*e,2.8,1.35)),[(2.0,0,.05,.05),(1.7,0,.4,.4),(1.0,0,.55,.6),(-2,0,.45,.5),(-3.4,.1,.1,.15)],16,WHT,2) for e in(4.2,8.2)]
    foil(q,M@Matrix.Rotation(-math.pi/2,4,'Y'),(1.4,-8.6,0),(6.2,-10.8,0),4.2,1.9,.10,RD2);loft(q,M,[(5,-1.5,.2,.1),(3.8,-1.6,1.1,.6),(-2.5,-1.6,1.1,.6),(-4,-1.4,.2,.1)],16,RD2,3)
    for x,y in((-1.6,-.5),(1.6,-.5),(0,8)):wheel(q,M@Matrix.Translation((x,y,-2.1))@Matrix.Rotation(math.pi/2,4,'Z'),.5,.35,(.5,.5,.5));rod(q,tuple(M@Vector((x,y,-2.1))),tuple(M@Vector((x*.7,y,-.9))),.09,(.5,.5,.5))
    return smooth(q.obj('tanker',vcmat('paint',.30,0,.22)),40)
