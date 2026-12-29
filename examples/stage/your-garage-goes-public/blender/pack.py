# one sheet for each thing, six pictures in a row
import glob,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as P
NAMES=dict(boombox='boombox',television='television_02',**{'grandfather-clock':'vintage_grandfather_clock_01','pay-phone':'korean_public_payphone_01','film-camera':'vintage_video_camera','oil-lamp':'vintage_oil_lamp','mantel-clock':'mantel_clock_01'},football='dirty_football',gnome='garden_gnome',armchair='GreenChair_01',suitcase='vintage_suitcase',vase='brass_vase_02',painting='fancy_picture_frame_01',ship='dutch_ship_large_01',horse='horse_statue_01',cables='cables')
def f(k):
    fs=sorted(glob.glob(f'/tmp/work/nm/r/{NAMES[k]}_[0-9][0-9].png')); want=48 if k=='horse' else 24
    if len(fs)<want: return k,len(fs)
    s=Image.open(fs[0]).width; t={'horse':600}.get(k,s); im=Image.new('RGBA',(t*6,t*(want//6)))
    for i,p in enumerate(fs): im.paste(Image.open(p).resize((t,t),Image.LANCZOS),((i%6)*t,(i//6)*t))
    q=f'/tmp/work/nm/page/assets/things/{k}.webp'; im.save(q,quality=70,alpha_quality=85,method=4); import os; return k,os.path.getsize(q)//1000
print(list(P(4).map(f,NAMES)))
