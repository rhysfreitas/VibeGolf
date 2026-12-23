# where the bake reads (tex/, ph/, glb/, fonts/: get.sh fetches them) and writes (out/): none of them is in the repo
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';REPO=os.path.abspath(HERE+'../../..')+'/';TEX=HERE+'tex/';OUT=HERE+'out/';CARDS=OUT;PH=HERE+'ph/';GLB=HERE+'glb/';FONT=HERE+'fonts/'
os.makedirs(OUT+'bake',exist_ok=True);sys.path+=[REPO+'tools/minigames/shape-it/bake',REPO+'tools/trouble/bake'] # bl.py; ts.py, build.py
