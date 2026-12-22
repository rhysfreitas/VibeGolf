import numpy as np,cv2,sys
def load(p,W,H):
    a=np.fromfile(p,np.float32);return a[:3*W*H].reshape(H,W,3),a[3*W*H:].reshape(H,W)
def tone(x,ex=1.0): # soft filmic shoulder, keeps white cloud from clipping
    x=np.maximum(x*ex,0);a,b,c,d,e=2.0,.03,1.9,.59,.12;y=np.clip((x*(a*x+b))/(x*(c*x+d)+e),0,1);return np.where(y<.0031,12.92*y,1.055*y**(1/2.4)-.055)
if __name__=='__main__':
    W,H=int(sys.argv[2]),int(sys.argv[3]);im,_=load(sys.argv[1],W,H);print(np.percentile(im,[5,50,95]));cv2.imwrite(sys.argv[4],255*tone(im,float(sys.argv[5]))[...,::-1])
