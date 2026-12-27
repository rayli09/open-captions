# Collects the lines each scene wrote (OUT/ph/NAME.json) into the page: python tolines.py OUT ../js/lines.js
import json,glob,os,math,sys
def seen(p):
    # only the stretch that is in the picture, so that a line starts at the edge of the frame at once
    if len(p)<2: return p
    q=[]
    for a,b in zip(p,p[1:]):
        n=max(1,int(math.dist(a,b)/.01)); q+=[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
    q.append(p[-1]); q=[(x,y) for x,y in q if -.012<=x<=1.012 and -.02<=y<=1.02]
    if len(q)<2: return []
    out=[q[0]]
    for i in range(1,len(q)-1):
        a,b,c=out[-1],q[i],q[i+1]
        if abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>6e-7: out.append(b)
    return out+[q[-1]]
def round_(p,k=3):
    for _ in range(k): p=[p[0]]+[((a[0]*u+b[0]*(1-u)),(a[1]*u+b[1]*(1-u))) for a,b in zip(p,p[1:]) for u in(.75,.25)]+[p[-1]]
    return p
o={}
for f in sorted(glob.glob(os.path.join(sys.argv[1],'ph','*.json'))):
    n=os.path.basename(f)[:-5]
    if n in('title','plate'): continue
    o[n]={k:[[round(x,4),round(y,4)] for x,y in s] for k,v in json.load(open(f)).items() for s in [v if k in('nodes','others') else seen(round_(v) if k in('limb','arc','floor','left','right') and len(v)>4 else v)] if s}
open(sys.argv[2],'w').write('// Written by Blender with the pictures: where their edges are, from 0 to 1 across and down.\nconst LINES = '+json.dumps(o,separators=(',',':'))+';\n')
