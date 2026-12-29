# the pictures of blender/out for the page: prep.py OUT QUALITY. Needs numpy, scipy, Pillow, ffmpeg
import sys,glob,os,subprocess,numpy as np,shutil
from PIL import Image
src,q=sys.argv[1],int(sys.argv[2]); D=os.path.dirname(os.path.abspath(__file__))+'/../assets/room'; os.makedirs(D,exist_ok=True)
for f in sorted(glob.glob(src+'/*.png')):
    n=os.path.basename(f)[:-4]
    if n[0]=='.' or n.startswith('m'): continue
    if n.endswith('pos'):
        w,h=Image.open(f).size; a=np.frombuffer(subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',f,'-f','rawvideo','-pix_fmt','rgb48le','-'],capture_output=True,check=True).stdout,'<u2').reshape(h,w,3); F=a.astype(float)/65535; d=F[:,:,2]*10; t=n.split('-')[1]
        focus={'a':.6,'b':.38,'c':.6,'d':2.4}[t]; far=(d>{'a':1.05,'b':.62,'c':9,'d':9}[t]).astype(float)
        from scipy.ndimage import gaussian_filter as G
        U=[]
        for k in (0,1):
            c=F[:,:,k]; fb=G(c*far,9)/np.maximum(G(far,9),1e-6); U.append(np.where(far>0,fb,c))
        u,v=[(c*2047).round().astype(int) for c in U]; b=(far*3).astype(int)
        Image.fromarray(np.dstack([u>>3,v>>3,((u&7)<<5)|((v&7)<<2)|b]).astype('uint8')).save(f'{D}/{n}.png')
    else: Image.open(f).convert('RGB').save(f'{D}/{n}.webp',quality=q,method=6)
for f in glob.glob(src+'/*.json'): shutil.copy(f,D)
