import numpy as np,cv2,math
from land_lib import fbm,ss
def sky(elev,az,path,W=3072):
    HH=W//2;u=(np.arange(W)+.5)/W;v=(np.arange(HH)+.5)/HH;U,V=np.meshgrid(u,v);phi=(U-.5)*2*np.pi;lat=(.5-V)*np.pi
    # Blender equirect: centre of the image is -Y?  direction = (sin.. ) handled by explicit formula used in cycles
    x=-np.sin(phi+np.pi/2)*np.cos(lat)*-1;y=-np.cos(phi+np.pi/2)*np.cos(lat)*-1
    # cycles: direction_to_equirect: u=-atan2(dir.y,dir.x)/(2pi)+.5, v=asin(z)/pi+.5
    a=-(U-.5)*2*np.pi;x=np.cos(a)*np.cos(lat);y=np.sin(a)*np.cos(lat);z=np.sin(lat)
    s=np.array([math.cos(az)*math.cos(elev),math.sin(az)*math.cos(elev),math.sin(elev)]);cs=np.clip(x*s[0]+y*s[1]+z*s[2],-1,1);hz=x*math.cos(az)+y*math.sin(az)
    low=ss(18,4,math.degrees(elev));Z=np.clip(z,0,1);t=(hz*.5+.5)
    zen=np.array([.050,.085,.22])*(1-low)+np.array([.030,.038,.115])*low;mid=np.array([.24,.24,.42])*(1-low)+np.array([.21,.13,.26])*low
    hs=np.array([1.25,.62,.26])*(1-low)+np.array([1.35,.47,.13])*low;ho=np.array([.42,.33,.44])*(1-low)+np.array([.33,.19,.30])*low
    k1=ss(0,.30,Z)[...,None];k2=ss(.10,.85,Z)[...,None];h=ho+(hs-ho)*(t**2.6)[...,None];c=h*(1-k1)+mid*k1;c=c*(1-k2)+zen*k2
    c+=np.array([1.3,.55,.17])*(np.exp(-(1-cs)*28)*.8)[...,None]+np.array([1.,.35,.1])*(np.exp(-(1-cs)*5)*.28)[...,None]
    # clouds: two decks, lit from beneath by the low sun
    d=1/(Z+.10);px=x*d;py=y*d
    for sc,th,amt,seed,ex in((1.5,.50,.95,3.,.9),(3.1,.55,.55,40.,.45)):
        wx=px*sc+seed;wy=py*sc*1.9+seed;q=fbm(wx,wy,6);q2=fbm(wx+.10*s[0]*sc,wy+.19*s[1]*sc,6);cov=ss(th,th+.17,q)*ss(.012,.10,Z)*amt;edge=np.clip((q-q2)*7+.45,0,1)
        lit=np.array([1.55,.62,.28])*(.35+.65*t**1.5)[...,None]+np.array([.25,.12,.18]);dark=np.array([.20,.13,.21])*(1-.35*low)
        cc=dark+(lit-dark)*(edge*(1-.55*ss(th+.1,th+.35,q)))[...,None];c=c*(1-cov[...,None])+cc*cov[...,None]
    c=np.where((z<0)[...,None],np.array([.10,.075,.09])*(.6+.5*t[...,None]),c);cv2.imwrite(path,c.astype(np.float32)[...,::-1])
