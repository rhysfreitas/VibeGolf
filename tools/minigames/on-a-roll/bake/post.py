# a render's depth and material numbers, off its layered file
import os;os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
import cv2,numpy as np,OpenEXR
def layers(n):
    ch={k:v.pixels for p in OpenEXR.File(n+'.exr').parts for k,v in p.channels.items()};return [v for k,v in ch.items() if 'Depth' in k][0],np.round([v for k,v in ch.items() if 'Index' in k][0]).astype(np.uint8)
