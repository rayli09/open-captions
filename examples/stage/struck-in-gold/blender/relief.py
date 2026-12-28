# a model as a coin's relief (nx, ny, height, alpha) and as a lit clay picture: python relief.py OUT SIZE SAMPLES name:turn:tilt:parts:not ...
import sys,re; sys.path.insert(0,'.'); from look import *
from PIL import Image
def link(T,n,u,r_,lo,hi,what,src):
    e=T.nodes.new('ShaderNodeEmission'); o=next((x for x in T.nodes if x.type=='OUTPUT_MATERIAL'),None) or T.nodes.new('ShaderNodeOutputMaterial'); g=T.nodes.new('ShaderNodeNewGeometry')
    def dot(a,b): v=T.nodes.new('ShaderNodeVectorMath'); v.operation='DOT_PRODUCT'; T.links.new(a,v.inputs[0]); v.inputs[1].default_value=b; return v.outputs['Value']
    def rng(x,a,b): m=T.nodes.new('ShaderNodeMapRange'); m.inputs[1].default_value=a; m.inputs[2].default_value=b; T.links.new(x,m.inputs[0]); return m.outputs[0]
    c=T.nodes.new('ShaderNodeCombineColor'); N=src or g.outputs['Normal']
    T.links.new(rng(dot(N,r_),-1,1),c.inputs[0]); T.links.new(rng(dot(N,u),-1,1),c.inputs[1]); T.links.new(rng(dot(g.outputs['Position'],n),lo,hi),c.inputs[2]); T.links.new(c.outputs[0],e.inputs[0])
    for l in list(o.inputs['Surface'].links): T.links.remove(l)
    T.links.new(e.outputs[0],o.inputs['Surface'])
def run(name,turn,tilt,parts,skip,out,size,samples):
    sc,obs=load(name,parts or None)
    if skip:
        for o in list(obs):
            if re.search(skip,o.name): bpy.data.objects.remove(o)
        obs=[o for o in sc.objects if o.type=='MESH']
    a,t=math.radians(turn),math.radians(tilt); n=Vector((math.sin(a)*math.cos(t),-math.cos(a)*math.cos(t),math.sin(t))); u=Vector((-math.sin(a)*math.sin(t),math.cos(a)*math.sin(t),math.cos(t))); VIEWS['v']=(n,u)
    pts=np.array([(o.matrix_world@v.co)[:] for o in obs for v in o.data.vertices]); d=pts@np.array(n); lo,hi=float(np.percentile(d,1)),float(d.max())
    for s in {s.material for o in obs for s in o.material_slots if s.material}:      # clay: one colour, keep the bumps
        b=next((x for x in s.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
        if not b: continue
        for k,v in (('Base Color',(.75,.75,.75,1)),('Metallic',0),('Roughness',.55),('Alpha',1),('Transmission Weight',0)):
            for l in list(b.inputs[k].links): s.node_tree.links.remove(l)
            b.inputs[k].default_value=v
    if samples: shoot(sc,obs,'v',size,samples,f'{out}/{name}_clay.png')
    for s in {s.material for o in obs for s in o.material_slots if s.material}:
        b=next((x for x in s.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None); src=b.inputs['Normal'].links[0].from_socket if b and b.inputs['Normal'].links else None; link(s.node_tree,n,u,u.cross(n),lo,hi,'',src)
    shoot(sc,obs,'v',size,6,f'{out}/{name}_n.png',raw=True)
    im=np.array(Image.open(f'{out}/{name}_n.png').convert('RGBA')); a_=im[...,3:]/255; im[...,:3]=np.where(a_>.02,im[...,:3],[128,128,0]); Image.fromarray(im).save(f'{out}/{name}_n.png')
out,size,samples=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
for j in sys.argv[4:]:
    p=j.split(':'); p+=['0','0','',''][len(p)-1:]; run(p[0],float(p[1]),float(p[2]),p[3],p[4],out,size,samples); print('done',p[0],flush=True)
