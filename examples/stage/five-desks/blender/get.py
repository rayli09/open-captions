import urllib.request,json,concurrent.futures as f,os
N="classic_laptop strawberry_chocolate_cake dirty_football tea_set_01 garden_gnome concrete_cat_statue security_camera_01 old_gas_mask mousetrap clipboard stationery_supplies vintage_stapler standing_picture_frame_02 potted_plant_04 modified_thermos fir_sapling desk_lamp_arm_01 food_apple_01 treasure_chest book_encyclopedia_set_01 alarm_clock_01 rubber_duck_toy".split()
H={'User-Agent':'Mozilla/5.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=90).read()
def g(n):
    d=json.loads(get(f'https://api.polyhaven.com/files/{n}'))['gltf']; r='2k' if '2k' in d else '1k'; q=d[r]['gltf']; os.makedirs(f'm/{n}',exist_ok=True); open(f'm/{n}/m.gltf','wb').write(get(q['url']))
    for p,x in q['include'].items(): os.makedirs(os.path.dirname(f'm/{n}/{p}'),exist_ok=True); open(f'm/{n}/{p}','wb').write(get(x['url']))
def s(n):
    try: g(n)
    except Exception as e: print(n,e)
list(f.ThreadPoolExecutor(6).map(s,N))
