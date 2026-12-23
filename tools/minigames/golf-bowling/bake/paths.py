# where the bake reads and writes: tex/, lib/ and out/ here (none in the repo), and the game's assets
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';REPO=os.path.abspath(HERE+'../../../..')+'/';TEX=HERE+'tex/';LIB=HERE+'lib/';OUT=HERE+'out/';CARDS=OUT
os.makedirs(OUT,exist_ok=True);sys.path+=[REPO+'tools/minigames/shape-it/bake',REPO+'tools/trouble/bake',REPO+'tools/minigames/spot-claim/bake'] # bl.py, ts.py and sc.py live there
