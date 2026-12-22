import json,urllib.request,sys,os
H={'User-Agent':'vibegolf-bake'}
def J(u):return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=H)))
def get(s,res='1k',dry=False):
    d=J('https://api.polyhaven.com/files/'+s);g=d['gltf'][res]['gltf'];tot=g['size']+sum(v['size'] for v in g['include'].values());print(s,res,tot//1000000,'MB',flush=True)
    if dry:return
    b=f'md/{s}/';os.makedirs(b+'textures',exist_ok=True)
    for p,u in[(s+'.gltf',g['url'])]+[(k,v['url']) for k,v in g['include'].items()]:
        if not os.path.exists(b+p):open(b+p,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers=H)).read())
def tex(s,res='2k',maps=('Diffuse','nor_gl')):
    d=J('https://api.polyhaven.com/files/'+s)
    for m in maps:
        if m in d:open(f"tex/{s}_{'d' if m=='Diffuse' else 'n'}.jpg",'wb').write(urllib.request.urlopen(urllib.request.Request(d[m][res]['jpg']['url'],headers=H)).read())
def hdr(s,res='8k'):
    d=J('https://api.polyhaven.com/files/'+s);u=d['hdri'][res]['hdr' if 'hdr' in d['hdri'][res] else 'exr'];print(s,u['size']//1000000);open('tex/'+u['url'].split('/')[-1],'wb').write(urllib.request.urlopen(urllib.request.Request(u['url'],headers=H)).read())
for a in sys.argv[1:]:
    k,s=a.split(':');r=s.split('@');{'m':lambda:get(r[0],*(r[1:] or['1k'])),'d':lambda:get(r[0],'1k',True),'t':lambda:tex(r[0]),'h':lambda:hdr(*r)}[k]()
