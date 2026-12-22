# python3 paint.py : what the bare ground is made of, 1 m a pixel (no golf: the page mows that itself) -> data/albedo.npy (linear RGB)
import numpy as np
from land_lib import fbm,ss
F=np.float32;T={n:np.load(f'data/{n}.npy').astype(F) for n in('turf','lav','crk','vent','dK','dSea','cinder','dC','dRf','col')};Z=np.load('data/Z1.npy')
y,x=np.mgrid[-60:1660,-200:2400].astype(F);gy,gx=np.gradient(Z);nz=1/np.sqrt(1+gx*gx+gy*gy)
n1=fbm(x/31,y/31,4);n2=fbm(x/6.5+9,y/6.5,4);n3=fbm(x/2.1,y/2.1,3);n4=fbm(x/90+7,y/90,3);V=lambda *v:np.array(v,F)
C=V(.052,.047,.050)*(.62+.75*n2)[...,None]                                    # ash
def mix(m,c):
    global C;m=np.clip(m,0,1)[...,None];C=C*(1-m)+c*m
ins=np.clip(ss(-10,20,T['dC'])+ss(-3,10,T['dRf']),0,1)
mix(ss(.46,.58,n1+.15*(n2-.5)),V(.021,.021,.026)*(.6+.9*n3)[...,None])        # fresh ropy lava
mix(ss(.55,.70,n4+.2*(n2-.5))*.55,V(.095,.050,.034))                          # rust
old=(1-ins)*ss(4,16,Z)*ss(.40,.56,n4*.45+n1*.4+n2*.2)*ss(6,30,T['lav']);mix(old*.9,V(.050,.066,.020)*(.5+.9*n2)[...,None])   # moss and grass on the old slopes
mix(ins*ss(.62,.72,fbm(x/24+40,y/24,3))*.35,V(.075,.080,.035))
rc=np.hypot(x-1450,y-602);mix(T['cinder'],V(.155,.044,.026)*(.55+.8*n2)[...,None]);mix(ss(58,46,rc)*.7,V(.20,.055,.028)*(.6+.7*n3)[...,None])
st=np.clip(ss(.80,.45,nz)+T['col']*.8,0,1)*(1-T['cinder']);bed=fbm(Z/7.+.02*x,Z*0+3.,3);r=V(.060,.056,.060)*(.55+.8*n2)[...,None];rb=ss(.56,.70,bed+.12*(n1-.5))[...,None]*.75;mix(st,r*(1-rb)+V(.125,.050,.030)*(.6+.7*n2)[...,None]*rb)
b=ss(9,4,Z)*ss(80,40,T['dSea']);mix(b*(1-st*.8),V(.026,.025,.029)*(.8+.4*n3)[...,None]);C*=(1-.45*ss(1.9,.5,Z)*ss(80,40,T['dSea']))[...,None]
hot=np.minimum(np.minimum(T['crk'],T['vent']*1.4),np.where(T['dK']>-1,T['dK'],-T['dK']*.2));mix(ss(9,1.5,hot+6*(n2-.5))*ss(-1,2.5,T['turf'])*.75,V(.30,.235,.055)*(.5+.9*n2)[...,None])   # sulphur
mix(ss(5,0,T['lav']+5*(n2-.5)),V(.030,.016,.014));mix(ss(11.2,10.4,rc),V(.075,.045,.030)*(.4+1.1*n2)[...,None])
np.save('data/albedo.npy',C.astype(F));print('albedo',C.mean((0,1)),C.max())
