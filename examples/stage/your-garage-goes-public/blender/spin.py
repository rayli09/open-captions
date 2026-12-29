# turns a Poly Haven model once: a row of cut-out pictures. spin.py SIZE SAMPLES VIEWS OUT NAME...
import os; START,STEP=float(os.environ.get('START',-48)),float(os.environ.get('STEP',4))
import bpy,sys,math,os,numpy as np
from mathutils import Vector
size,samples,views,out=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
for name in sys.argv[5:]:
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; bpy.ops.import_scene.gltf(filepath=f"/tmp/work/nm/m/{name}/m.gltf"); bpy.context.view_layer.update()
    obs=[o for o in sc.objects if o.type=='MESH']
    if name in('vintage_suitcase','rubber_boots'):
        ce=lambda o:sum((o.matrix_world@Vector(c)).x for c in o.bound_box)/8
        side=sorted(obs,key=ce); half=(ce(side[0])+ce(side[-1]))/2
        for o in obs:
            if ce(o)>half: bpy.data.objects.remove(o)
        obs=[o for o in sc.objects if o.type=='MESH']
    P=np.array([(o.matrix_world@v.co)[:] for o in obs for v in o.data.vertices])
    lo,hi=P.min(0),P.max(0); mid=(lo+hi)/2; Q=P-mid; R=np.hypot(Q[:,0],Q[:,1]).max(); H=(hi-lo)[2]/2; big=max(R,H)*2
    piv=bpy.data.objects.new('p',None); sc.collection.objects.link(piv); piv.location=mid
    def aim(o,p): o.location=Vector(mid+np.array(p)*big); o.rotation_euler=(Vector(mid)-o.location).to_track_quat('-Z','Y').to_euler()
    def light(p,s,e,c=(1,1,1)):
        l=bpy.data.lights.new('l','AREA'); l.size=s*big; l.energy=e*big*big; l.color=c; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); aim(o,p)
    light((-1.5,-1.6,1.9),1.0,120); light((1.9,.9,1.0),.8,110); light((-1.8,1.4,.4),.7,60); light((.6,-2.4,.1),2.0,18)
    sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; b=sc.world.node_tree.nodes['Background'].inputs; b[0].default_value=(1,1,1,1); b[1].default_value=.28
    cam=bpy.data.cameras.new('c'); cam.lens=70; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; d=70/36*1.10; aim(co,(0,-d*math.cos(.2),d*math.sin(.2))); cam.clip_start=big*.01; cam.clip_end=big*20
    for o in [o for o in sc.objects if o.parent is None and o is not piv and o.type not in('LIGHT','CAMERA')]: m=o.matrix_world.copy(); o.parent=piv; o.matrix_parent_inverse=piv.matrix_world.inverted() if False else __import__('mathutils').Matrix.Translation(-Vector(mid)); 
    sc.render.engine='CYCLES'; c=sc.cycles; c.samples=samples; c.use_denoising=True; c.max_bounces=4; c.caustics_reflective=c.caustics_refractive=False; sc.render.use_persistent_data=True; sc.render.threads_mode='FIXED'; sc.render.threads=1
    sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=size; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
    only=[int(x) for x in os.environ.get('ONLY','').split(',') if x] or range(views)
    for i in only: piv.rotation_euler=(0,0,math.radians(START+STEP*i)); sc.render.filepath=f"{out}/{name}_{i:02d}.png"; bpy.ops.render.render(write_still=True)
