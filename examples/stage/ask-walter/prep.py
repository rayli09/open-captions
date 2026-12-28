"""Cuts the shots out of the old films: 640x360, 24 pictures a second, grey, the same light in all.   python3 prep.py FOLDER_WITH_FILMS OUT"""
import subprocess,sys,os,math,json,numpy as np; from PIL import Image,ImageFilter; from concurrent.futures import ThreadPoolExecutor as P
from cut import *
src,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); fr=lambda b:math.ceil(b*BEAT*FPS-1e-6); A=[fr(s[0]) for s in S]+[fr(END)]
def f(i):
    s=S[i]
    if not s[1]: return
    n=A[i+1]-A[i]; z=s[4] if len(s)>4 else 1; x,y=s[5:7] if len(s)>4 else (.5,.5); w,h=int(640/z)&~1,int(360/z)&~1
    raw=subprocess.run(["ffmpeg","-nostdin","-v","error","-ss",str(s[2]),"-i",f"{src}/{s[1]}.mp4","-vf",f"decimate,scale=640:480,crop=624:351:8:{6+117*s[3]:.0f},scale=640:360:flags=lanczos,crop={w}:{h}:{(640-w)*x:.0f}:{(360-h)*y:.0f},scale=640:360:flags=lanczos,format=gray","-frames:v",str(n),"-f","rawvideo","-"],capture_output=True).stdout
    a=np.frombuffer(raw,np.uint8).reshape(-1,360,640)
    if s[2]==377.7: a=a.copy(); a[:,222:252,268:348]=np.median(a[:,222:252,250:266],axis=(1,2))[:,None,None]
    lo,hi=np.percentile(a,1),np.percentile(a,99.3); v=np.clip((a-lo)/(hi-lo),0,1); g=np.clip(np.log(.36)/np.log(v.mean()),.6,1.5); v=v**g
    for k in range(n): Image.fromarray((v[min(k,len(v)-1)]*255).astype(np.uint8)).save(f"{out}/{A[i]+k:04}.webp",quality=62,method=4)
    return i,len(a),n,round(float(v.mean()),2),round(float(g),2)
with P(4) as p: print([r for r in p.map(f,range(len(S))) if r and (r[1]<r[2] or not .3<r[3]<.42)])
