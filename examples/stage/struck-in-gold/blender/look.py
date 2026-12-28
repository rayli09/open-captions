import bpy,sys,math,numpy as np,time
from mathutils import Vector,Matrix
def load(name,parts=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; bpy.ops.import_scene.gltf(filepath=f"models/{name}/m.gltf")
    bpy.context.view_layer.update(); obs=[o for o in sc.objects if o.type=='MESH']
    if parts is not None:
        import re
        for o in obs:
            if not re.search(parts,o.name): bpy.data.objects.remove(o)
        obs=[o for o in sc.objects if o.type=='MESH']
    return sc,obs
# views: the picture's up and the direction to the eye
VIEWS={'top':((0,0,1),(0,1,0)),'front':((0,-1,0),(0,0,1)),'side':((1,0,0),(0,0,1))}
def shoot(sc,obs,view,size,samples,out,raw=False):
    n,u=map(Vector,VIEWS[view]); r=u.cross(n); R=np.array([r[:],u[:],n[:]])
    P=np.array([(o.matrix_world@v.co)[:] for o in obs for v in o.data.vertices])@R.T; lo,hi=P.min(0),P.max(0); mid=(lo+hi)/2; big=max(hi[0]-lo[0],hi[1]-lo[1])
    for o in list(sc.objects):
        if o.type in('LIGHT','CAMERA'): bpy.data.objects.remove(o)
    W=lambda p:Vector(R.T@(mid+np.array(p)*big))
    def light(p,s,e):
        l=bpy.data.lights.new('l','AREA'); l.size=s*big; l.energy=e*big*big; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=W(p); o.rotation_euler=(W((0,0,0))-W(p)).to_track_quat('-Z','Y').to_euler()
    light((-1.6,1.9,2.2),.8,95); light((2.2,-.4,2.0),2.5,22)
    if not sc.world: sc.world=bpy.data.worlds.new('w')
    sc.world.use_nodes=True; b=sc.world.node_tree.nodes['Background'].inputs; b[0].default_value=(1,1,1,1); b[1].default_value=.45
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=big*1.06; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=W((0,0,4)); co.rotation_mode='QUATERNION'; co.rotation_quaternion=Matrix(R.T).to_quaternion(); cam.clip_end=big*20; cam.clip_start=big*.01
    sc.render.engine='CYCLES'; c=sc.cycles; c.samples=samples; c.use_denoising=True; c.max_bounces=4; c.caustics_reflective=c.caustics_refractive=False
    sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=size; sc.view_settings.view_transform='Raw' if raw else 'Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_depth='16' if raw else '8'; c.use_denoising=not raw; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for name in sys.argv[1:]:
        sc,obs=load(name); print(name,[o.name for o in obs][:12],flush=True)
        for v in VIEWS: shoot(sc,obs,v,200,5,f"./l/{name}_{v}.png")
