# python3 planmap.py : the whole place from above, out/plan.png
exec(open('land.py').read().split("if __name__=='__main__':")[0])
im=np.zeros((NY,NX,3),np.uint8);im[:]=(236,240,244)
for L in(2,0,1):
    T=layers[L]['T'];gy,gx=np.gradient(gaussian_filter(T,1));s=np.clip(.8+.9*(gx*.5-gy*.6),.45,1.2)[...,None];on=(layers[L]['m']<0)[...,None];c=np.full((NY,NX,3),(196,180,140),float)
    if L<2: c[dF[L]<7]=(140,160,90);c[dG[L]<5]=(140,160,90);c[dF[L]<0]=(110,170,70);c[dG[L]<0]=(160,220,110);c[dT[L]<0]=(90,150,60);c[dB[L]<0]=(255,246,220);c[dR[L]<0]=(80,150,190)
    im=np.where(on,np.clip(c*s,0,255),im*(.6 if L==1 else 1)*0+im).astype(np.uint8)
for h in H: cv2.putText(im,str(h['n']),(int(h['tees'][0][0]-X0),int(h['tees'][0][1]-Y0)),0,1,(200,30,30),2)
cv2.imwrite('out/plan.png',cv2.flip(im,0)[...,::-1])
