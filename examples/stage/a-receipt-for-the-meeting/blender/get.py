import urllib.request,json,concurrent.futures as f,os
N="dining_chair_02 mid_century_lounge_chair wall_clock potted_plant_04 potted_plant_01 croissant classic_laptop binder_notebook stationery_supplies".split()
H={'User-Agent':'Mozilla/5.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=90).read()
def g(n):
    d=json.loads(get(f'https://api.polyhaven.com/files/{n}'))['gltf']; r='2k' if '2k' in d else '1k'; q=d[r]['gltf']; os.makedirs(f'm/{n}',exist_ok=True); open(f'm/{n}/m.gltf','wb').write(get(q['url']))
    for p,x in q['include'].items(): os.makedirs(os.path.dirname(f'm/{n}/{p}'),exist_ok=True); open(f'm/{n}/{p}','wb').write(get(x['url']))
def s(n):
    try: g(n)
    except Exception as e: print(n,e)
list(f.ThreadPoolExecutor(6).map(s,N))
T="oak_veneer_01 laminate_floor_02".split()
def t(n):
    try:
        d=json.loads(get(f'https://api.polyhaven.com/files/{n}')); os.makedirs('t',exist_ok=True)
        for k,o in (('Diffuse','d'),('nor_gl','n'),('Rough','r')):
            open(f't/{n}_{o}.jpg','wb').write(get(d[k]['2k']['jpg']['url']))
    except Exception as e: print(n,repr(e))
list(map(t,T))
