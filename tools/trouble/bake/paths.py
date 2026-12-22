# where the bake reads and writes: tex/ and out/ here (neither is in the repo), and the game's assets
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';REPO=os.path.abspath(HERE+'../../..')+'/';TEX=HERE+'tex/';OUT=HERE+'out/';CARDS=OUT
os.makedirs(OUT,exist_ok=True);sys.path.append(REPO+'tools/minigames/shape-it/bake') # bl.py lives there
