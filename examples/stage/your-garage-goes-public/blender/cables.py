# an open cardboard box full of old cables, turned once
import bpy,math,random,sys,os
from mathutils import Vector
size,samples,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; views=range(int(sys.argv[4]),int(sys.argv[5])); random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; piv=bpy.data.objects.new('p',None); sc.collection.objects.link(piv)
def mat(c,r=.5,bump=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r
    if bump:
        t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=9; t.inputs['Detail'].default_value=9; k=n.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value=bump; n.links.new(t.outputs['Fac'],k.inputs['Height']); n.links.new(k.outputs['Normal'],b.inputs['Normal'])
        w=n.nodes.new('ShaderNodeMixRGB'); w.inputs[1].default_value=(*[x*.72 for x in c],1); w.inputs[2].default_value=(*c,1); n.links.new(t.outputs['Fac'],w.inputs[0]); n.links.new(w.outputs[0],b.inputs['Base Color'])
    return m
card=mat((.52,.33,.17),.85,.25); tape=mat((.78,.72,.55),.3)
def slab(p,s,rot=(0,0,0),m=card):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); d=o.modifiers.new('b','BEVEL'); d.width=.004; o.data.materials.append(m); o.parent=piv; return o
W,D,H=1.25,.95,.72; t=.022
slab((0,0,-H/2),(W,D,t)); slab((0,-D/2,0),(W,t,H)); slab((0,D/2,0),(W,t,H)); slab((-W/2,0,0),(t,D,H)); slab((W/2,0,0),(t,D,H))
f=.40
slab((0,-D/2-f/2*math.cos(.9),H/2-f/2*math.sin(.9)),(W,f,t),(.9,0,0)); slab((0,D/2+f/2*math.cos(.5),H/2+f/2*math.sin(.5)),(W,f,t),(.5,0,0)); slab((-W/2-f/2*math.cos(.6),0,H/2-f/2*math.sin(.6)),(f,D,t),(0,-.6,0)); slab((W/2+f/2*math.cos(.25),0,H/2+f/2*math.sin(.25)),(f,D,t),(0,-.25,0))
slab((0,-D/2-t*.6,-.05),(.16,.004,H*.9),m=tape)
cols=[(.02,.02,.022),(.02,.02,.022),(.75,.74,.70),(.03,.10,.55),(.65,.05,.04),(.80,.50,.02),(.03,.03,.035),(.45,.45,.46),(.02,.30,.12),(.85,.84,.82)]
def cable(pts,r,m):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3; c.resolution_u=10; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=4
    for q,p in zip(s.points,pts): q.co=(*p,1)
    o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); c.materials.append(m); o.parent=piv
steel=mat((.75,.75,.76),.25)
def plug(p,d,m):
    d=Vector(d).normalized(); q=d.to_track_quat('Z','Y').to_euler(); a=slab(Vector(p)+d*.05,(.085,.06,.13),q,m); slab(Vector(p)+d*.15,(.05,.028,.08),q,steel)
for i in range(26):
    m=mat(random.choice(cols),.38); r=random.uniform(.013,.024); cx,cy=random.uniform(-.3,.3),random.uniform(-.2,.2); R=random.uniform(.14,.34); z=random.uniform(.05,.52); pts=[]; tx,ty=random.uniform(-.7,.7),random.uniform(-.6,.6); n=random.randint(12,22)
    for k in range(n): a=k*.95+i; rr=R*random.uniform(.75,1.15); x,y=cx+math.cos(a)*rr,cy+math.sin(a)*rr*.85; zz=z+tx*math.cos(a)*rr*.6+ty*math.sin(a)*rr*.6+random.uniform(-.04,.04); pts.append((max(-.56,min(.56,x)),max(-.41,min(.41,y)),max(.02,zz)))
    if i%3==0:   # an end hangs over the side
        s=-1; x=-.5+i/26; e=[(x,s*.36,.52),(x+.02,s*.60,.56),(x+.04,s*.86,.26),(x+random.uniform(-.06,.06),s*.80,random.uniform(-.28,-.02))]; pts+=e; plug(pts[-1],Vector(pts[-1])-Vector(pts[-2]),m)
    elif i%3==1: top=(cx+random.uniform(-.2,.2),cy+random.uniform(-.15,.15),z+.22); pts+=[(cx,cy,z+.1),top]; plug(top,(random.uniform(-1,1),random.uniform(-1,1),.6),m)
    cable(pts,r,m)
big=2.0; mid=(0,0,.08)
def aim(o,p): o.location=Vector(p)*big+Vector(mid); o.rotation_euler=(Vector(mid)-o.location).to_track_quat('-Z','Y').to_euler()
def light(p,s,e):
    l=bpy.data.lights.new('l','AREA'); l.size=s*big; l.energy=e*big*big; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); aim(o,p)
light((-1.5,-1.6,1.9),1.0,120); light((1.9,.9,1.0),.8,110); light((-1.8,1.4,.4),.7,60); light((.6,-2.4,.1),2.0,18)
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; b=sc.world.node_tree.nodes['Background'].inputs; b[0].default_value=(1,1,1,1); b[1].default_value=.28
cam=bpy.data.cameras.new('c'); cam.lens=70; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; d=70/36*1.1; aim(co,(0,-d*math.cos(.42),d*math.sin(.42))); cam.clip_end=99
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=samples; c.use_denoising=True; c.max_bounces=4; sc.render.use_persistent_data=True; sc.render.threads_mode='FIXED'; sc.render.threads=1
sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=size; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
for i in views: piv.rotation_euler=(0,0,math.radians(-40+4*i)); sc.render.filepath=f"{out}/cables_{i:02d}.png"; bpy.ops.render.render(write_still=True)
