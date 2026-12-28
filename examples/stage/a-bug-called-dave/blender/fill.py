# python fill.py FOLDER...: puts the drawn pictures into the page; "x~" becomes "xb"
import sys,os,glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
def go(p):
    a,b=p.split('/')[-2:]; b=b.rsplit('.',1)[0].replace('~','b')+('-near' if '/near/' in p else ''); d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/pictures/')
    im=Image.open(p)
    if a=='cut': im.convert('RGBA').resize((960,540),Image.LANCZOS).save(d+f'{a}-{b}.webp',quality=90)
    else: im.convert('RGB').save(d+f'{a}-{b}.jpg',quality=86)
with ThreadPoolExecutor(4) as e: list(e.map(go,[p for s in sys.argv[1:] for p in glob.glob(s+'/*/*.*')]))
