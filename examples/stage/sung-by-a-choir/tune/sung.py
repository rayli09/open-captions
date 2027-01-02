"""The choir, twice: with words, and on la la la for a product with other words. python3 sung.py"""
import sys,json,numpy as np,soundfile as sf
from concurrent.futures import ProcessPoolExecutor
from score import *; from sing import sing,say,SR
W=('af_heart','bf_emma','af_bella','bf_isabella','af_sarah','af_kore'); M=('am_michael','bm_fable','am_puck','am_fenrir','bm_george','am_onyx')
SOLO=dict(george=('bm_george',1,1),michael=('am_michael',1,1),heart=('af_heart',1,1),child=('af_nicole',1.16,.5),onyx=('am_onyx',.94,1),isabella=('bf_isabella',1,.8),gerald=('bm_lewis',1,1.5))
def below(p,ch,gap=3):
    q=p-gap
    while q%12 not in ch: q-=1
    return q
def jobs():
    o=[]
    for id,b,who,text,notes,ch,v in L:
        base=[(b+sum(x[1] if 1 else 0 for x in []),0)]
        t=b; N=[]
        for i,(p,l) in enumerate(notes):
            N.append([t,l,p]); t+= l if l*2==int(l*2) else np.ceil(l*2-1e-9)/2
        if id=="where": [N[i].__setitem__(0,68+x) for i,x in enumerate((0,1,2,3,3.5))]
        if who in SOLO: o.append((id,text,SOLO[who],N,v,0.,0)); continue
        A=[[t,l,below(p,c)] for (t,l,p),c in zip(N,ch)]; T=[[t,l,below(p,c)-0] for (t,l,p),c in zip(A,ch)]; B=[[t,l,43+(c[0]-43)%12] for (t,l,p),c in zip(N,ch)]
        for i,(vo,pt) in enumerate(((W[0],N),(W[1],N),(W[2],N),(W[3],A),(W[4],A),(W[5],A))): o.append((id,text,(vo,1+(.03 if i%2 else -.02),1),pt,v*(.50 if i<3 else .36),(-.7,-.2,.3,-.5,.1,.6)[i],i+1))
        if who!="women":
            for i,(vo,pt) in enumerate(((M[0],T),(M[1],T),(M[2],[[t,l,p-12] for t,l,p in N]),(M[3],B),(M[4],B),(M[5],B))): o.append((id,text,(vo,1,1),pt,v*(.40 if i<3 else .42),(.7,.3,-.3,-.6,0,.5)[i],i+7))
    return o
def one(a):
    (id,text,(vo,sh,vib),N,v,pan,seed),la=a; R=np.random.default_rng(seed*7+len(text)); ch=seed>0
    j=R.uniform(-.014,.014) if ch else 0; nn=[(t*BEAT,l*BEAT,p) for t,l,p in N]
    tx=text if not la else ', '.join(["la"]*len(nn)); 
    if not la and id=="ah": tx="Ah, ah."
    y,o=sing(tx,vo,nn,shift=sh,vib=vib,detune=R.uniform(-.07,.07) if ch else 0,seed=seed+len(text),breath=.25 if id in("h5","h3","bed") else 0.)
    k=np.sqrt((y**2).mean()*len(y)/max(1,(np.abs(y)>.02*np.abs(y).max()).sum())); return nn[0][0]-o+j,y/k*.12*v,pan,id,ch
if __name__=="__main__":
    J=jobs(); 
    for la in (0,1):
        for id,text,(vo,_,_),N,*_ in J:      # say everything first, so that the processes only read
            say(', '.join(["la"]*len(N)) if la else text,vo)
    for la in (0,1):
        n=int((END*BEAT+1)*SR); solo=np.zeros((n,2)); choir=np.zeros((n,2)); env={}
        with ProcessPoolExecutor(3) as P:
            for t,y,pan,id,ch in P.map(one,[(a,la) for a in J],chunksize=6):
                i=max(0,int(t*SR)); k=min(len(y),n-i); o=choir if ch else solo; g=(pan+1)*np.pi/4; o[i:i+k,0]+=y[:k]*np.cos(g)*1.41; o[i:i+k,1]+=y[:k]*np.sin(g)*1.41
        s=('-la' if la else ''); sf.write(f'choir{s}.flac',np.clip(choir*.5,-1,1),SR); sf.write(f'solo{s}.flac',np.clip(solo*.8,-1,1),SR); print(s,np.abs(choir).max(),np.abs(solo).max())
    out=[dict(id=id,who=who,n=[[round(float(t),2),l,p] for t,l,p in next(j for j in J if j[0]==id)[3]]) for id,b,who,*_ in L]; json.dump(out,open('notes.json','w'))
