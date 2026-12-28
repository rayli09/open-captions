import bpy,math,sys
W,H,SPP,TILT,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
P='ph/'  # the wood and the sky from Poly Haven go here
def mat(n,c,r=.3,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r
    for a,v in k.items(): b.inputs[a].default_value=v
    return m
glaze=mat('glaze',(.86,.80,.70),.16,**{'Coat Weight':.6,'Coat Roughness':.05,'Subsurface Weight':.06}); rim=mat('rim',(.02,.07,.28),.2,**{'Coat Weight':.6}); coffee=mat('coffee',(.022,.008,.003),.06)
def lathe(n,pr,m,seg=128,lv=2):
    v=[(r*math.cos(a),r*math.sin(a),z) for r,z in pr for a in [2*math.pi*k/seg for k in range(seg)]]
    f=[(i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k) for i in range(len(pr)-1) for k in range(seg)]
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); o=bpy.data.objects.new(n,me); S.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    return o
# units: 10 cm = 1
out=[(0.001,.035),(.2,.035),(.235,.03),(.24,0),(.265,0),(.275,.04),(.33,.085),(.40,.17),(.445,.30),(.468,.45),(.48,.60),(.488,.70)]
inn=[(.478,.712),(.466,.70),(.455,.60),(.44,.45),(.415,.30),(.36,.18),(.25,.12),(.001,.11)]
# smooth profile
def sm(p,n=6):
    q=[]
    for i in range(len(p)-1):
        a=p[max(i-1,0)];b=p[i];c=p[i+1];d=p[min(i+2,len(p)-1)]
        for t in [k/n for k in range(n)]:
            q.append(tuple(max(.0005,.5*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(-a[j]+3*b[j]-3*c[j]+d[j])*t**3)) if j==0 else .5*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(-a[j]+3*b[j]-3*c[j]+d[j])*t**3) for j in(0,1)))
    return q+[p[-1]]
Z=.075
cup=lathe('cup',[(r,z+Z) for r,z in sm(out)+sm(inn)],glaze)
cup.data.materials.append(rim)
for p in cup.data.polygons:
    z=p.center.z-Z; r=math.hypot(p.center.x,p.center.y)
    if .628<z<.652 and r>.47: p.material_index=1
co=lathe('coffee',[(.001,.60+Z),(.40,.60+Z),(.448,.602+Z),(.4565,.612+Z)],coffee)
sau=lathe('saucer',sm([(.001,.03),(.24,.03),(.27,.0),(.32,0),(.34,.03),(.5,.05),(.66,.10),(.77,.155),(.785,.165),(.775,.175),(.65,.125),(.5,.08),(.36,.062),(.30,.05),(.001,.05)]),glaze); sau.data.materials.append(rim)
for p in sau.data.polygons:
    r=math.hypot(p.center.x,p.center.y)
    if .70<r<.722 and p.normal.z>.3: p.material_index=1
# handle
c=bpy.data.curves.new('h','CURVE'); c.dimensions='3D'; c.bevel_depth=.038; c.bevel_resolution=8; c.resolution_u=24
s=c.splines.new('BEZIER'); pts=[((.455,0,.56),(.40,0,.52),(.56,0,.64)),((.76,0,.50),(.73,0,.64),(.79,0,.36)),((.41,0,.20),(.60,0,.21),(.34,0,.19))]
s.bezier_points.add(2)
for b,(p,l,r) in zip(s.bezier_points,pts): b.co,b.handle_left,b.handle_right=[(q[0],q[1],q[2]+Z) for q in(p,l,r)]
s.bezier_points[0].radius=1.15; s.bezier_points[1].radius=.85; s.bezier_points[2].radius=1.1
h=bpy.data.objects.new('h',c); S.collection.objects.link(h); c.materials.append(glaze); h.scale=(1,.0+1.25,1)
for o in(cup,h): o.rotation_euler.z=math.radians(-14)
# table
m=mat('wood',(1,1,1),.4); nt=m.node_tree; b=nt.nodes['Principled BSDF']; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.16,.16,.16); mp.inputs['Rotation'].default_value=(0,0,math.radians(90)); nt.links.new(tc.outputs['Object'],mp.inputs[0])
def tx(f,cs):
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(P+f); t.image.colorspace_settings.name=cs; nt.links.new(mp.outputs[0],t.inputs[0]); return t
nt.links.new(tx('wood_table_001_diff.jpg','sRGB').outputs[0],b.inputs['Base Color']); nt.links.new(tx('wood_table_001_rough.jpg','Non-Color').outputs[0],b.inputs['Roughness'])
nm=nt.nodes.new('ShaderNodeNormalMap'); nm.inputs[0].default_value=.6; nt.links.new(tx('wood_table_001_nor_gl.jpg','Non-Color').outputs[0],nm.inputs[1]); nt.links.new(nm.outputs[0],b.inputs['Normal'])
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,.4,-.1)); t=bpy.context.object; t.scale=(14,4.2,.2); bpy.ops.object.transform_apply(scale=True,location=False); t.data.materials.append(m); mo=t.modifiers.new('b','BEVEL'); mo.width=.03; mo.segments=4
# sky
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(P+'sky8k.hdr'); tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,math.radians(float(sys.argv[6]))); nt.links.new(tc.outputs['Generated'],mp.inputs[0]); nt.links.new(mp.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=float(sys.argv[7])
bpy.ops.object.light_add(type='AREA',location=(-3.2,1.6,2.6)); L=bpy.context.object; L.data.energy=float(sys.argv[8]); L.data.size=1.0; L.data.color=(1,.78,.52); from mathutils import Vector
L.rotation_euler=(Vector((0,0,.4))-L.location).to_track_quat('-Z','Y').to_euler()
# camera: level lens, shifted up, so the tall picture is one flat pan
cam=bpy.data.cameras.new('c'); C=bpy.data.objects.new('c',cam); S.collection.objects.link(C); S.camera=C
C.location=(0,-4.3,1.25); C.rotation_euler=(math.radians(82),0,0); cam.sensor_fit="HORIZONTAL"; cam.sensor_width=36
cam.shift_y=float(TILT); cam.dof.use_dof=True; cam.dof.focus_distance=4.05; cam.dof.aperture_fstop=.55
if len(sys.argv)>11:
    for o in S.objects:
        if o.type in('MESH','CURVE'): o.hide_render=True
    cam.dof.use_dof=False
S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=float(sys.argv[9])
S.render.filepath=OUT; bpy.ops.render.render(write_still=True)
