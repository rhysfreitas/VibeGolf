# Fetch what the bake builds with, and write the game's credits. python3 get.py [credits]
#   lib/glb/   the Sketchfab models (assets.json; from the Objaverse set on Hugging Face)
#   lib/ph/    the Poly Haven models, and tex/ its textures and skies
# Every model's own page is asked for its licence as it stands today: only CC Attribution goes in (the page can change,
# or go: replace a model whose terms can't be confirmed). assets/credits.json is what credits.html shows.
import json,os,re,sys,time,urllib.request as U
from paths import HERE,LIB,TEX
A=json.load(open(HERE+'assets.json'));get=lambda u:U.urlopen(U.Request(u,headers={'User-Agent':'VibeGolf-bake/1.0'}),timeout=180).read();src={s:open(HERE+f).read() for s,f in(('Backwoods camp','camp.py'),('Old West town','west.py'),('Mechanical carnival','fair.py'))};gal=open(HERE+'gal.py').read()
def save(u,f):
    if not os.path.exists(f):os.makedirs(os.path.dirname(f),exist_ok=True);open(f,'wb').write(get(u))
used={k:[s for s,t in src.items() if re.search(r"['\"]"+k+r"['\"]",t)] for k in A};used={k:v for k,v in used.items() if v};out=[]
for k,v in used.items():
    a=A[k];r=[x for x in out if x['url'].endswith(a['uid'])]
    if r:r[0]['for']=sorted({*r[0]['for'],*v});continue
    for t in range(5):
        try:l=(json.loads(get('https://api.sketchfab.com/v3/models/'+a['uid'])).get('license')or{}).get('label');break
        except U.HTTPError as e:
            l='page gone' if e.code==404 else 'no answer'
            if e.code==404:break
            time.sleep(8)
    if l!='CC Attribution':print('REPLACE',k,a['name'],l)
    out.append(dict(name=re.sub(r'\s+',' ',a['name']).strip(),by=a['by'],url='https://sketchfab.com/3d-models/'+a['uid'],**{'for':v}));time.sleep(.5)
ph=sorted({m for t in[*src.values(),gal] for m in re.findall(r"ph:(\w+)",t)}|{m for t in src.values() for m in re.findall(r"variants\('(\w+)'",t)}|{'boulder_01','namaqualand_boulder_02','namaqualand_boulder_03','namaqualand_boulder_05'});ph=[m for m in ph if m!='namaqualand_boulder_0']
json.dump(dict(sketchfab=sorted(out,key=lambda x:x['name'].lower()),polyhaven=ph),open(HERE+'../../../../assets/credits.json','w'),indent=1,ensure_ascii=False);print(len(out),'Sketchfab models,',len(ph),'from Poly Haven')
if 'credits' in sys.argv:sys.exit()
for k in used:save('https://huggingface.co/datasets/allenai/objaverse/resolve/main/'+A[k]['path'],LIB+f"glb/{A[k]['uid']}.glb")
for m in ph:
    g=json.loads(get('https://api.polyhaven.com/files/'+m))['gltf'];r=(g.get('1k') or g[min(g)])['gltf'];save(r['url'],LIB+f'ph/{m}/{m}.gltf')
    for f,v in r['include'].items():save(v['url'],LIB+f'ph/{m}/{f}')
for t in sorted({t for q in[*src.values(),gal] for t in re.findall(r"(?:TX\(|wood\()'(\w+)'",q)}|{'weathered_brown_planks','dark_wooden_planks'}):
    save(json.loads(get('https://api.polyhaven.com/files/'+t))['Diffuse']['2k']['jpg']['url'],TEX+t+'_d.jpg')
for t in sorted({t for q in src.values() for t in re.findall(r"TEX\+'(\w+)\.exr'",q)}):save(json.loads(get('https://api.polyhaven.com/files/'+t))['hdri']['2k']['exr']['url'],TEX+t+'.exr')
