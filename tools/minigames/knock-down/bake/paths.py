import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';TEX=HERE+'tex/';OUT=HERE+'out/';CARDS=HERE+'cards/';GAME=HERE+'../../../../'
sys.path.append(HERE+'../../shape-it/bake') # bl.py
os.makedirs(OUT+'bake',exist_ok=True);os.makedirs(OUT+'live',exist_ok=True)
