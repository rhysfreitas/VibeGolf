import cv2,numpy as np,sys
w=int(sys.argv[2]);I=[cv2.imread(f) for f in sys.argv[3:]];I=[cv2.resize(i,(int(i.shape[1]*w/i.shape[0]),w),interpolation=cv2.INTER_AREA) for i in I];cv2.imwrite(sys.argv[1],np.hstack(I))
