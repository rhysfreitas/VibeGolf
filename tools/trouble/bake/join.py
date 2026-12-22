# One part of a picture rendered again and set into the whole: BORDER=x0,x1,y0,y1 python3 wf.py wide out/p_wide 1 32
# (shares of the picture, y up), then python3 join.py out/wf_wide out/p_wide x0,x1,y0,y1 and pack.py. Edges should differ by about the grain.
import OpenEXR,numpy as np,sys,os
A,B=sys.argv[1:3];b=[float(q) for q in sys.argv[3].split(',')];F=OpenEXR.File(A+'.exr',separate_channels=True);P=OpenEXR.File(B+'.exr',separate_channels=True)
for q,r in zip(F.parts,P.parts):
    for k in q.channels:
        a=q.channels[k].pixels;n=r.channels[k].pixels;H,W=a.shape;x0,x1=int(b[0]*W)+14,int(b[1]*W)-14;y0,y1=int((1-b[3])*H)+14,int((1-b[2])*H)-14
        if 'Combined.R' in k:print('edges',[round(float(np.abs(a[g]-n[g]).mean()),4) for g in(np.s_[y0:y0+10,x0:x1],np.s_[y1-10:y1,x0:x1],np.s_[y0:y1,x0:x0+10],np.s_[y0:y1,x1-10:x1])],'level',round(float(a[y0:y1,x0:x1].mean()),3))
        a[y0:y1,x0:x1]=n[y0:y1,x0:x1]
F.write(A+'_new.exr');os.replace(A+'_new.exr',A+'.exr')
