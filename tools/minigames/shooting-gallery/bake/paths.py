# where the bake reads and writes: lib/ (the 3D models), tex/ and out/ here (none of them in the repo), and the game's assets
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';TEX=HERE+'tex/';OUT=HERE+'out/';LIB=HERE+'lib/';PLATES=HERE+'../../../../assets/plates/'
os.makedirs(OUT,exist_ok=True);sys.path.append(HERE+'../../shape-it/bake/') # bl.py, the helpers, is shared with Shape It's bake
