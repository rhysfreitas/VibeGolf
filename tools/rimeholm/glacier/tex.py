import cv2,numpy as np
L=lambda f,n=1024:(cv2.resize(cv2.imread(f),(n,n),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255)**2.2
o={'0':L('tex/rock_face_03.jpg'),'1':L('tex/gravelly_sand.jpg'),'5':L('/home/claude/VibeGolf/assets/canyon/tex/turf_d.webp')}
for k in '01': m=(o[k]@np.array([.35,.5,.15],np.float32)).mean();o[k]=o[k]*(.40/m)
o['5']=np.clip(o['5']*(.42/o['5'][...,1].mean()),0,1.4);np.savez('data/tex.npz',**o)
