# where the bake reads and writes: tex/ and out/ here (neither is in the repo), and the game's assets
import os
HERE=os.path.dirname(os.path.abspath(__file__))+'/';TEX=HERE+'tex/';OUT=HERE+'out/';CARDS=HERE+'../../../../assets/cards/'
for d in(OUT+'cards',CARDS):os.makedirs(d,exist_ok=True)
