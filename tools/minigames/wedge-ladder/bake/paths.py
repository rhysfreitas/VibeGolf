# where the bake reads and writes: tex/, models/ and out/ here (none is in the repo). The shared helpers are the other bakes' own
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';REPO=os.path.abspath(HERE+'../../../..')+'/';TEX=HERE+'tex/';OUT=HERE+'out/';CARDS=OUT
os.makedirs(OUT,exist_ok=True);sys.path+=[REPO+'tools/minigames/shape-it/bake',REPO+'tools/trouble/bake'] # bl.py; ts.py, build.py
