import cv2,numpy as np
A='/home/claude/vibegolf/assets/'
L=lambda f,n=1024:(cv2.resize(cv2.imread(A+f),(n,n),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255)**2.2
o={'0':L('king/tex/rock_d.webp'),'1':L('karst/tex/rock2_d.webp'),'2':L('karst/tex/rock_d.webp'),'3':L('karst/tex/sand_d.webp'),'5':L('canyon/tex/turf_d.webp')}
w=np.array([.35,.5,.15],np.float32)
for k in '0123': o[k]=np.clip(o[k]*(.40/(o[k]@w).mean()),0,1.5)
o['5']=np.clip(o['5']*(.42/o['5'][...,1].mean()),0,1.4);o['4']=o['0'];o['6']=o['0']
# ---- the sky: a storm going away east, broken cloud, a low sun over the sea
H,Wd=1024,4096;r=np.random.default_rng(5);LT=r.random((256,256)).astype(np.float32)
def vn(u,v): u=np.mod(u,256);v=np.mod(v,256);fu=np.floor(u);fv=np.floor(v);du=u-fu;dv=v-fv;du=du*du*(3-2*du);dv=dv*dv*(3-2*dv);return cv2.remap(LT,(fu+du).astype(np.float32),(fv+dv).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def fb(u,v,n=9): 
    a=0;t=0
    for i in range(n): a=a+vn(u*2.03**i+i*17.3,v*2.03**i+i*9.1)*.58**i;t+=.58**i
    return a/t
az=np.radians(198);el=np.radians(19.);sun=np.array([np.cos(el)*np.cos(az),np.cos(el)*np.sin(az),np.sin(el)])
ph=(np.arange(Wd)+.5)/Wd*2*np.pi;th=(np.arange(H)+.5)/(2*H)*np.pi;PH,TH=np.meshgrid(ph,th);dx=np.sin(TH)*np.sin(PH);dy=np.sin(TH)*np.cos(PH);dz=np.cos(TH)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
c=dx*sun[0]+dy*sun[1]+dz*sun[2];hc=(dx*sun[0]+dy*sun[1])/np.maximum(np.hypot(dx,dy)*np.hypot(sun[0],sun[1]),1e-5);g=(.5+.5*hc)
mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None];V=lambda *a:np.array(a,np.float32)
clr=mix(np.broadcast_to(V(.95,1.02,1.08),(H,Wd,3)),V(.235,.365,.60),ss(0,.62,dz));clr=mix(clr,V(2.4,1.65,.88),(np.exp(-dz*5.5)*g**3).astype(np.float32)*.9)
def layer(h,sc,sd,off=(0,0)):
    k=h/(dz+.085);return fb((dx*k+off[0])*sc+sd,(dy*k+off[1])*sc+sd*1.7)
s2=np.array([sun[0],sun[1]])/np.hypot(sun[0],sun[1]);cov=-.045*g+.17*(1-g)      # more cloud away from the sun
d0=layer(1,1.45,3.1)+cov;d1=layer(1,1.45,3.1,(s2[0]*.10,s2[1]*.10))+cov;dn=ss(.51,.585,d0);th_=np.clip((d0-.5)*4.2,0,1)
lt=np.clip(.55+(d0-d1)*6.5,0,1);litc=mix(np.broadcast_to(V(1.55,1.38,1.16),(H,Wd,3)),V(3.3,2.35,1.35),(g**4));dk=mix(np.broadcast_to(V(.20,.265,.36),(H,Wd,3)),V(.78,.62,.52),(g**3))
cl=mix(dk,litc,(lt*(1-.72*th_)).astype(np.float32));rim=np.clip(1-abs(dn-.4)*3,0,1)*g**6;cl=cl+rim[...,None]*V(2.6,1.8,.95)*.6
sky=mix(clr,cl,(dn*ss(.02,.12,dz)).astype(np.float32))
# the storm wall, low in the east, with rain under it
e=1-g;wall=ss(.50,.86,e+.22*(fb(PH*3.2,TH*5+2)-.5))*ss(.70,.20,dz+.20*(fb(PH*2.6+4,TH*6)-.5));tw=fb(PH*5.5,TH*9,6);st=mix(np.broadcast_to(V(.115,.165,.24),(H,Wd,3)),V(.42,.49,.58),ss(.42,.72,tw)*.8);rain=ss(.17,.05,dz)*ss(.35,.7,fb(PH*9,TH*1.2+PH*1.5,4));st=mix(st,V(.36,.45,.56),(rain*.7).astype(np.float32));sky=mix(sky,st,(wall*.95*ss(.0,.03,dz)).astype(np.float32))
# a piece of a rainbow opposite the sun
an=np.degrees(np.arccos(np.clip(-c,-1,1)));fade=ss(.0,.06,dz)*ss(.40,.14,dz)*wall
for a,co in((42.2,(1,.16,.10)),(41.5,(.9,.75,.12)),(40.9,(.15,.85,.3)),(40.3,(.2,.3,1.))): sky=sky+(np.exp(-((an-a)/.42)**2)*fade)[...,None]*np.array(co)*.30
sky=sky+(np.exp(-(1-c)*900)*9+np.exp(-(1-c)*70)*1.5)[...,None]*V(1.,.74,.42)*(1-.55*dn[...,None])
o['sky']=np.clip(sky,0,9).astype(np.float32);o['sun']=sun;np.savez('data/tex.npz',**o);cv2.imwrite('out/sky.jpg',np.clip((sky[::2,::2,::-1]*.5)**(1/2.2)*200,0,255))
