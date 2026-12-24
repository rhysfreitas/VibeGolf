import json,os,sys,urllib.request,concurrent.futures as cf
def j(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'vibegolf'})))
def dl(u,p):
    if os.path.exists(p): return
    os.makedirs(os.path.dirname(p),exist_ok=True)
    open(p,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'vibegolf'})).read())
for a in sys.argv[1:]:
    f=j(f'https://api.polyhaven.com/files/{a}')['blend']['1k']['blend']
    jobs=[(f['url'],f'md/{a}/{a}.blend')]+[(v['url'],f'md/{a}/{k}') for k,v in f.get('include',{}).items()]
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(lambda t:dl(*t),jobs))
    print(a,sum(os.path.getsize(p) for _,p in jobs)>>20,'MB')
