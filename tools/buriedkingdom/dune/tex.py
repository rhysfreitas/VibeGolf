import cv2,numpy as np,cairocffi as C
L=lambda f,n=1024:(cv2.resize(cv2.imread(f),(n,n),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255)**2.2
o={'0':L('raw/marble_cliff_01_diff.jpg'),'1':L('raw/marble_cliff_04_diff.jpg'),'2':L('raw/rock_face_03_diff.jpg'),'3':L('raw/aerial_sand_diff.jpg'),'4':L('raw/sandstone_blocks_08_diff.jpg'),'5':L('/home/claude/rhysfreitas/vibegolf/assets/canyon/tex/turf_d.webp')}
for k in '23': m=(o[k]@np.array([.35,.5,.15],np.float32)).mean();o[k]=o[k]*(.40/m)
o['4']=o['4']*(.42/o['4'].mean())
m=o['5'][...,1].mean();o['5']=np.clip(o['5']*(.42/m),0,1.4);print('turf g',m)
for k in '01': print(k,o[k].mean((0,1)))
# relief: registers of picture-writing (own invented signs) and two great walking figures; r height, g paint colour, b paint mask
n=2048;S=C.ImageSurface(C.FORMAT_ARGB32,n,n);c=C.Context(S);c.set_source_rgb(1,0,0);c.paint();r=np.random.default_rng(4)
def ink(p,d=.25): c.set_source_rgb(d,p,1)
def sign(x,y,s,k):
    c.save();c.translate(x,y);c.scale(s,s);ink([.1,.5,.9][k%3],.2);c.set_line_width(.11)
    if k==0: c.arc(.5,.5,.3,0,6.3);c.fill()
    elif k==1: [c.rectangle(.1,.15+i*.28,.8,.13) for i in range(3)];c.fill()
    elif k==2: c.move_to(.5,.05);c.line_to(.85,.95);c.line_to(.15,.95);c.close_path();c.fill()
    elif k==3: c.move_to(.05,.4);[c.line_to(.05+i*.15,.4+.2*(i%2)) for i in range(7)];c.stroke();c.move_to(.05,.75);[c.line_to(.05+i*.15,.75+.2*(i%2)) for i in range(7)];c.stroke()
    elif k==4: c.move_to(.1,.55);c.curve_to(.3,.2,.7,.2,.9,.5);c.curve_to(.7,.75,.3,.75,.1,.55);c.stroke();c.arc(.5,.5,.12,0,6.3);c.fill()
    elif k==5: c.move_to(.5,.1);c.curve_to(.8,.3,.7,.7,.55,.95);c.line_to(.45,.95);c.curve_to(.35,.7,.3,.3,.5,.1);c.fill()
    elif k==6: c.move_to(.1,.7);c.curve_to(.2,.4,.5,.35,.6,.3);c.line_to(.62,.12);c.line_to(.9,.18);c.line_to(.75,.32);c.curve_to(.8,.6,.6,.7,.4,.72);c.line_to(.42,.95);c.line_to(.34,.95);c.line_to(.32,.72);c.close_path();c.fill()
    elif k==7: c.rectangle(.15,.1,.7,.8);c.stroke();c.rectangle(.4,.4,.2,.5);c.fill()
    c.restore()
def figure(x,y,h,f):
    c.save();c.translate(x,y);c.scale(h*f,h);ink(.1)
    P=lambda q:(c.move_to(*q[0]),[c.line_to(*a) for a in q[1:]],c.close_path(),c.fill())
    P([(-.13,.0),(-.10,-.40),(.02,-.45),(.04,-.40),(-.05,.0)]);P([(.10,.0),(.02,-.40),(.10,-.42),(.19,-.03),(.26,0)]);P([(-.13,0),(-.13,-.03),(.02,-.03),(.04,0)])
    ink(.9);P([(-.12,-.38),(-.09,-.55),(.09,-.55),(.20,-.34)]);ink(.1);P([(-.08,-.55),(-.17,-.80),(.17,-.80),(.09,-.55)]);P([(.15,-.80),(.37,-.70),(.36,-.66),(.12,-.72)]);P([(-.17,-.80),(-.20,-.55),(-.16,-.55),(-.11,-.74)])
    P([(-.04,-.80),(-.05,-.90),(.05,-.93),(.08,-.88),(.03,-.80)]);ink(.5);P([(-.08,-.80),(-.10,-.93),(-.02,-.97),(.06,-.95),(-.02,-.90),(-.03,-.80)]);ink(.9);P([(-.09,-.95),(-.13,-1.10),(-.06,-1.17),(0,-1.05),(.04,-.96)]);ink(.5);c.rectangle(.34,-1.05,.018,1.05);c.fill();c.restore()
for y0,h in((40,150),(1140,120),(1830,170)):
    c.set_source_rgb(.35,.1,.0);c.rectangle(0,y0-14,n,7);c.fill();c.rectangle(0,y0+h+6,n,7);c.fill()
    for i in range(int(n/h)): sign(i*h+8,y0+4,h*.88,int(r.integers(8)))
for i in range(4): figure(180+i*512+(60 if i%2 else 0),1110,700,1 if i%2==0 else -1)
for i in range(8): figure(120+i*256,1800,440,1)
for i in range(4): 
    for j in range(3): sign(395+i*512,270+j*115,95,int(r.integers(8)))
a=np.ndarray((n,n,4),np.uint8,S.get_data())[...,2::-1].astype(np.float32)/255;cv2.imwrite('out/relief.png',(a[...,::-1]*255).astype(np.uint8));o['6']=cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA)
k=cv2.imread('raw/sky4.hdr',-1)[...,::-1][:1024].astype(np.float32);i=np.unravel_index(k.sum(2).argmax(),k.shape[:2]);print('sky sun',i,np.median(k,(0,1)),np.percentile(k,99,(0,1)));o['sky']=np.minimum(k,2.6);o['skysun']=np.array(i)
np.savez('data/tex.npz',**o)
