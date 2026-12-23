import cv2,numpy as np
A='/home/claude/vibegolf/assets/'
L=lambda f,n=1024:(cv2.resize(cv2.imread(A+f),(n,n),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255)**2.2
o={'0':L('aerie/tex/cs_d.webp'),'1':L('king/tex/rock_d.webp'),'2':L('karst/tex/rock_d.webp'),'3':L('karst/tex/sand_d.webp'),'4':L('king/tex/moss_d.webp'),'5':L('canyon/tex/turf_d.webp'),'6':L('king/tex/grav_d.webp')}
w=np.array([.35,.5,.15],np.float32)
for k in '012346': o[k]=np.clip(o[k]*(.40/(o[k]@w).mean()),0,1.5)
o['5']=np.clip(o['5']*(.42/o['5'][...,1].mean()),0,1.4)
H,Wd=1024,4096;r=np.random.default_rng(8);LT=r.random((256,256)).astype(np.float32)
def vn(u,v): u=np.mod(u,256);v=np.mod(v,256);fu=np.floor(u);fv=np.floor(v);du=u-fu;dv=v-fv;du=du*du*(3-2*du);dv=dv*dv*(3-2*dv);return cv2.remap(LT,(fu+du).astype(np.float32),(fv+dv).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def fb(u,v,n=8):
    a=0;t=0
    for i in range(n): a=a+vn(u*2.03**i+i*17.3,v*2.03**i+i*9.1)*.56**i;t+=.56**i
    return a/t
# late afternoon: the sun in the south-south-west, 33 degrees up
az=np.radians(99);el=np.radians(40.);sun=np.array([np.cos(el)*np.cos(az),np.cos(el)*np.sin(az),np.sin(el)])
ph=(np.arange(Wd)+.5)/Wd*2*np.pi;th=(np.arange(H)+.5)/(2*H)*np.pi;PH,TH=np.meshgrid(ph,th);dx=np.sin(TH)*np.sin(PH);dy=np.sin(TH)*np.cos(PH);dz=np.cos(TH)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None];V=lambda *a:np.broadcast_to(np.array(a,np.float32),(H,Wd,3))
c=dx*sun[0]+dy*sun[1]+dz*sun[2];g=.5+.5*c
clr=mix(V(1.05,1.16,1.24),V(.22,.42,.80),ss(0,.70,dz).astype(np.float32));clr=mix(clr,V(2.0,1.7,1.25),(np.exp(-dz*3.2)*g**4*.8).astype(np.float32))
k=1/(dz+.10);d0=fb(dx*k*1.1+3,dy*k*1.1+5);d1=fb((dx*k+sun[0]*.12)*1.1+3,(dy*k+sun[1]*.12)*1.1+5);dn=ss(.545,.66,d0)
lt=np.clip(.62+(d0-d1)*6,0,1);cl=mix(V(.80,.90,1.02),V(2.5,2.25,1.9),(lt*(.6+.4*g**2)).astype(np.float32));sky=mix(clr,cl,(dn*.88*ss(.02,.16,dz)).astype(np.float32))
ci=ss(.48,.8,fb(dx*k*.5+9,dy*k*2.4+1))*ss(.1,.4,dz);sky=mix(sky,V(1.7,1.7,1.7),(ci*.35).astype(np.float32))
sky=sky+(np.exp(-(1-c)*900)*8+np.exp(-(1-c)*40)*.8)[...,None]*np.array([1.,.82,.55])
o['sky']=np.clip(sky,0,9).astype(np.float32);o['sun']=sun;np.savez('data/tex.npz',**o);cv2.imwrite('out/sky.jpg',np.clip((sky[::2,::2,::-1]*.5)**(1/2.2)*200,0,255))
