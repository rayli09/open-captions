# The meeting room, the machine and the paper. Usage: scene.py SHOTS WIDTH SAMPLES OUT wide|tall [passes]
# Every view is drawn in layers, all without a word on them: a = light from everywhere, s = sun alone; with the paper (p) and without it (c).
# The page puts them together, lets leaves move in the sun and prints on the paper, whose shape is in paper.json.
import bpy,sys,math,json,os
from math import radians as R
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
shots=sys.argv[1].split(','); W=int(sys.argv[2]); SAM=int(sys.argv[3]); OUT=sys.argv[4]; TALL=sys.argv[5]=='tall'; PASS=(sys.argv[6] if len(sys.argv)>6 else 'pa,ps,ca,cs,pos').split(',')
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; COL=sc.collection
def lin(h): return tuple(((x/12.92) if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in(1,3,5)])+(1,)
def mat(h,rough=.6,**k):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(h); b.inputs['Roughness'].default_value=rough
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def tex(name,scale,rough=None,tint=None):
    m=mat('#ffffff',.5); N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale; L.new(tc.outputs['Object'],mp.inputs[0])
    for o,i in (('d','Base Color'),('r','Roughness')):
        t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(HERE+f't/{name}_{o}.jpg'); L.new(mp.outputs[0],t.inputs[0])
        if o!='d': t.image.colorspace_settings.name='Non-Color'
        if o=='d' and tint:
            x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(t.outputs[0],x.inputs[6]); x.inputs[7].default_value=lin(tint); L.new(x.outputs[2],b.inputs[i])
        else: L.new(t.outputs[0],b.inputs[i])
    return m
def mesh(v,f,m,smooth=False):
    me=bpy.data.meshes.new('q'); me.from_pydata(v,[],f); me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    o=bpy.data.objects.new('q',me); COL.objects.link(o); return o
def box(w,d,h,m,at,r=.004,turn=0,seg=4):
    x,y=w/2,d/2; o=mesh([(-x,-y,0),(x,-y,0),(x,y,0),(-x,y,0),(-x,-y,h),(x,-y,h),(x,y,h),(-x,y,h)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m); o.location=at; o.rotation_euler=(0,0,R(turn))
    if r: b=o.modifiers.new('b','BEVEL'); b.width=r; b.segments=seg; b.limit_method='NONE'; o.data.shade_smooth(); w_=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def lathe(prof,m,at,n=64):
    v=[];f=[]
    for r,z in prof: v+=[(r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z) for i in range(n)]
    for k in range(len(prof)-1): f+=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for i in range(n)]
    o=mesh(v,f,m,True); o.location=at; return o
def model(name,at,turn=0,s=1,only=None):
    before=set(sc.objects); bpy.ops.import_scene.gltf(filepath=HERE+f'm/{name}/m.gltf'); new=[o for o in sc.objects if o not in before]
    e=bpy.data.objects.new('e',None); COL.objects.link(e); e.location=at; e.rotation_euler=(0,0,R(turn)); e.scale=(s,s,s)
    for o in new:
        if only and o.type=='MESH' and not any(o.name.startswith(x) for x in only): bpy.data.objects.remove(o); continue
        if o.parent is None: o.parent=e
    return e
# ---- the room. The table's top is z = 0; the machine stands at its near end, the table runs away from us
T0,T1,TW=-.55,3.6,.62; FL=-.74
oak=tex('oak_veneer_01',(.9,.9,.9)); box(TW*2,T1-T0,.035,oak,(0,(T0+T1)/2,-.035),.006)
for x in (-.42,.42):
    for y in (-.2,3.2): box(.05,.05,abs(FL)-.035,mat('#2b2a2c',.4,Metallic=.6),(x,y,FL))
fl=box(9,11,.02,tex('laminate_floor_02',(.45,.45,.45),tint='#f3e9dc'),(0,2,FL-.02),0)
wall='#eee4d6'; box(9,.1,3.4,mat(wall,.9),(0,5.6,FL),0); box(.1,11,3.4,mat(wall,.9),(3.1,2,FL),0); box(6,11,.05,mat('#f3ebe0',.9),(.1,2,FL+2.75),0)
# the window side: thin curtains that glow
import random; random.seed(4)
cur=mat('#fff6e6',.9,Transmission_Weight=0); b=cur.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=lin('#fff3df'); b.inputs['Emission Strength'].default_value=1.15
def curtain(y0,y1,x=-2.6):
    n=int((y1-y0)*120); v=[];f=[]
    for i in range(n+1): y=y0+(y1-y0)*i/n; q=.035*math.sin(y*34+1.3*math.sin(y*7)); v+=[(x+q,y,FL+.05),(x+q*.8,y,FL+2.5)]
    for i in range(n): f.append((2*i,2*i+2,2*i+3,2*i+1))
    o=mesh(v,f,cur,True); o.visible_shadow=False; return o
curtain(-1.2,1.0); curtain(1.5,4.2); box(.12,11,3.4,mat(wall,.9),(-2.95,2,FL),0).visible_shadow=False
chair=lambda x,y,t: model('dining_chair_02',(x,y,FL),t,1)
for i,y in enumerate((.55,1.35,2.15,2.95)): chair(-.93,y,90+[-6,14,3,-20][i]); chair(.93,y,-90+[8,-3,-16,5][i])

model('wall_clock',(1.05,5.53,1.05),0,1.5); model('potted_plant_04',(-1.7,5.0,FL),30,2.6); model('potted_plant_01',(2.4,4.6,FL),0,1.5)
wb=box(1.7,.03,.95,mat('#fbfbf8',.25),(-.55,5.52,.42),.012); box(1.76,.02,1.01,mat('#b9bcc0',.3,Metallic=.8),(-.55,5.54,.39),.01)
# on the table: what nine people leave
FEW=set(bpy.data.objects)   # what the moving light needs to know in the close views
def mug(x,y,c,t=0,z=0):
    m=mat(c,.25); lathe([(0,.002),(.034,.002),(.038,.006),(.041,.09),(.0405,.094),(.038,.094),(.036,.012),(0,.01)],m,(x,y,z)); lathe([(0,.076),(.0368,.076)],mat('#2a160c',.08),(x,y,z))
    bpy.ops.mesh.primitive_torus_add(major_radius=.025,minor_radius=.0055,major_segments=40,minor_segments=14,location=(x+.05*math.cos(R(t)),y+.05*math.sin(R(t)),z+.05),rotation=(R(90),0,R(t))); o=bpy.context.object; o.data.materials.append(m); o.data.shade_smooth()
mug(.27,.62,'#2f6fd6',30); mug(-.36,.98,'#f3efe6',160); mug(.42,1.62,'#e8b23a',-20); mug(-.27,2.1,'#3c8f6a',200); mug(.3,2.75,'#f3efe6',60)
model('classic_laptop',(-.38,1.42,0),68,.62); model('classic_laptop',(.40,2.2,0),-80,.62); model('croissant',(.23,1.05,.008),40,.62); lathe([(0,.004),(.06,.004),(.085,.012),(.087,.0145),(.06,.007),(0,.007)],mat('#f6f2ea',.2),(.23,1.05,0)); model('binder_notebook',(-.36,.45,0),-14,.8)
box(.21,.297,.002,mat('#ffffff',.7),(.42,.36,0),0,12); box(.21,.297,.002,mat('#ffffff',.7),(.395,.375,.002),0,4)
LITTLE=[o for o in bpy.data.objects if o not in FEW or o.parent]
# ---- the machine: one colour, so the page can paint it anew
RED='#d8371f'; body=mat(RED,.32,Coat_Weight=.35,Coat_Roughness=.12); dark=mat('#17171a',.4); PW=.058   # half the paper's width
def solid(prof,x0,x1,m,r):   # a side view (y, z), pulled out along x
    n=len(prof); v=[(x0,y,z) for y,z in prof]+[(x1,y,z) for y,z in prof]; f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    o=mesh(v,f,m); bpy.context.view_layer.objects.active=o; b=o.modifiers.new('b','BEVEL'); b.width=r; b.segments=6; b.limit_method='ANGLE'; b.angle_limit=R(25); o.data.shade_smooth(); o.modifiers.new('w','WEIGHTED_NORMAL'); return o
SY,SZ=-.012,.106
m1=solid([(-.13,.008),(.12,.008),(.12,.12),(.03,.125),(-.02,.106),(-.115,.07),(-.13,.05)],-.104,.104,body,.011)
cut=box(PW*2+.018,.021,.09,dark,(0,SY,.058),.0048); cut.hide_render=True; cut.display_type='WIRE'
q=m1.modifiers.new('c','BOOLEAN'); q.object=cut; q.operation='DIFFERENCE'; q.solver='EXACT'
m1.data.materials.append(dark); m1.modifiers.remove(m1.modifiers['w']); w_=m1.modifiers.new('w','WEIGHTED_NORMAL'); w_.mode='FACE_AREA_WITH_ANGLE'; w_.weight=100; box(9,.1,3.4,mat(wall,.9),(0,-3.4,FL),0)
box(PW*2+.022,.003,.0035,mat('#c9ccd0',.22,Metallic=1),(0,SY+.0125,.1155),.0008)      # the bar that cuts
box(.03,.012,.004,dark,(-.066,-.052,.0925),.0018).rotation_euler=(math.atan2(.036,.095),0,0)
lathe([(0,.0032),(.0085,.0032),(.0105,.002),(.0105,-.004)],mat('#f4efe4',.3),(.081,.058,.1225),40)
led=mat('#33ff66',.3,Emission_Color=lin('#35ff6b'),Emission_Strength=2.5); lathe([(0,.0012),(.002,.0008),(.0024,-.002)],led,(-.041,-.052,.0945),20)
for x in(-.08,.08):
    for y in(-.1,.09): lathe([(0,0),(.012,0),(.012,.01),(0,.01)],dark,(x,y,0),24)
# ---- the paper: a line seen from the side, (y, z), with its length; the page prints along it
def paper():
    ds=.004; pts=[]; y,z=SY,.074; s=0; x=0
    L1,A0,A1=.25,88,-50
    def add(): pts.append((round(s,4),round(x,5),round(y,5),round(z,5)))
    add()
    while s<L1: p=s/L1; a=R(A0+(A1-A0)*p**1.12); y+=ds*math.cos(a); z+=ds*math.sin(a); s+=ds; add()
    a0=a; r=.13
    while z>r*(1-math.cos(a0))+.0012: y+=ds*math.cos(a0); z+=ds*math.sin(a0); s+=ds; add()
    while a0<-.012: a0+=ds/r; a0=min(a0,0); y+=ds*math.cos(a0); z+=ds*math.sin(a0); s+=ds; add()
    z0=max(z,.0012); y0=y
    while y<T1-.004:
        y+=ds; s+=ds; q=min(1,(y-y0)/.3)*min(1,(T1-y)/.3); z=z0*max(0,1-(y-y0)/.2)+.0012+q*.0045*max(0,math.sin(y*9.3)*math.sin(y*2.1+1))**1; x=.03*math.sin((y-y0)*1.15)*min(1,(y-y0)/.6); add()
    a=0; 
    while a>-R(86): a-=ds/.016; y+=ds*math.cos(a); z+=ds*math.sin(a); s+=ds; add()
    X0=x; zf=FL+.004
    while z>zf+.335: y+=ds*math.cos(a+.05*math.sin(z*7)); z+=ds*math.sin(a); s+=ds; add()
    # it lands and folds itself, to and fro, a little askew
    H=44; w=[.15,.13,.16,.14,.12,.155,.13,.145]; dirn=1; yy=y; 
    for i in range(H):
        h=(H-i)*.0074; ln=w[i%8]; zt=zf+h; steps=int(ln/ds); xs=.016*math.sin(i*2.4)+.02*math.sin(i*.37)+X0
        zs=z; ys=y; x0=x
        for k in range(1,steps+1):
            p=k/steps; bow=.012*math.sin(math.pi*p)*(1 if i%2 else .6); y=ys+dirn*ln*(p-.08*math.sin(2*math.pi*p)); z=zs+(zt-zs)*p**.7+bow; x=x0+(xs-x0)*p; s+=ds; add()
        dirn=-dirn
    return pts
P=paper(); pm=mat('#fbfaf6',.62); nt=pm.node_tree; pb=nt.nodes['Principled BSDF']; pb.inputs['Subsurface Weight'].default_value=0
tr=nt.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=lin('#fff6e8'); mx=nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.22; nt.links.new(pb.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],nt.nodes['Material Output'].inputs[0])
v=[];f=[]
for i,(s,x,y,z) in enumerate(P): v+=[(x-PW,y,z),(x+PW,y,z)]
for i in range(len(P)-1): f.append((2*i,2*i+1,2*i+3,2*i+2))
pap=mesh(v,f,pm,True)
# ---- light
SUN=Vector((-math.cos(R(29))*math.cos(R(24)),-math.cos(R(29))*math.sin(R(24)),math.sin(R(29)))).normalized()   # towards the sun
su=bpy.data.lights.new('sun','SUN'); su.energy=3.6; su.angle=R(1.6); su.color=lin('#ffe8c6')[:3]; so=bpy.data.objects.new('sun',su); COL.objects.link(so); so.rotation_euler=SUN.to_track_quat('Z','Y').to_euler()
ar=[]
def light(p,at,s,e,c):
    l=bpy.data.lights.new('l','AREA'); l.size=s; l.energy=e; l.color=lin(c)[:3]; q=bpy.data.objects.new('l',l); COL.objects.link(q); q.location=p; q.rotation_euler=(Vector(at)-Vector(p)).to_track_quat('-Z','Y').to_euler(); q.visible_camera=False; ar.append(q)
light((-2.4,.2,1.0),(0,.3,0),2.4,46,'#fff1dc'); light((-2.4,2.9,1.0),(0,2.8,0),2.4,40,'#fff1dc'); light((1.6,-1.8,1.7),(0,0,.1),1.6,10,'#dfeaff'); light((0,2.2,1.9),(0,2.2,0),2.5,16,'#fff4e6')
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; bg=sc.world.node_tree.nodes['Background'].inputs; bg[0].default_value=(1,.95,.88,1)
CAM=dict(wide=dict(a=((0,-.60,.20),(0,0,.142),88,2.8,(0,SY,.15)),b=((.25,-.29,.185),(.012,-.0,.142),58,2.4,(0,SY,.15)),c=((-.03,.33,.27),(.012,.93,.0),30,4,(0,.72,0)),d=((.95,4.75,.02),(-.12,2.9,-.30),24,7,(0,3.6,-.4))),
 tall=dict(a=((0,-.52,.315),(0,0,.142),76,2.8,(0,SY,.15)),b=((.22,-.29,.25),(.022,0,.143),48,2.4,(0,SY,.15)),c=((-.02,.30,.33),(.012,.80,.0),32,4,(0,.68,0)),d=((.62,5.0,.12),(-.02,3.1,-.30),27,7,(0,3.6,-.4))))[sys.argv[5]]
sc.render.engine='CYCLES'; c=sc.cycles; c.use_denoising=True; c.max_bounces=8; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=6
try:
    pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices(); [setattr(d,'use',True) for d in pr.devices]; c.device='GPU'; c.denoising_use_gpu=True
except Exception as e: print('processor',e); sc.render.threads_mode='FIXED'; sc.render.threads=4
sc.view_settings.view_transform='Standard'; sc.render.use_persistent_data=True; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGB'
U=SUN.cross(Vector((0,0,1))).normalized(); V=U.cross(SUN).normalized()
ov=bpy.data.materials.new('pos'); ov.use_nodes=True; N=ov.node_tree.nodes; K=ov.node_tree.links; N.clear(); g=N.new('ShaderNodeNewGeometry'); cb=N.new('ShaderNodeCombineXYZ')
for i,ax in enumerate((U,V)):
    d=N.new('ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'; d.inputs[1].default_value=ax; K.new(g.outputs['Position'],d.inputs[0]); m=N.new('ShaderNodeMath'); m.operation='MULTIPLY_ADD'; m.inputs[1].default_value=.1; m.inputs[2].default_value=.5; K.new(d.outputs['Value'],m.inputs[0]); K.new(m.outputs[0],cb.inputs[i])
cd_=N.new('ShaderNodeCameraData'); m=N.new('ShaderNodeMath'); m.operation='MULTIPLY'; m.inputs[1].default_value=.1; K.new(cd_.outputs['View Distance'],m.inputs[0]); K.new(m.outputs[0],cb.inputs[2])
e=N.new('ShaderNodeEmission'); K.new(cb.outputs[0],e.inputs[0]); K.new(e.outputs[0],N.new('ShaderNodeOutputMaterial').inputs[0])
dg=bpy.context.evaluated_depsgraph_get(); info={}
for n in shots:
    p,at,lens,fs,foc=CAM[n]; cd=bpy.data.cameras.new('c'); cd.lens=lens; cd.clip_start=.02; co=bpy.data.objects.new('c',cd); COL.objects.link(co); co.location=p; co.rotation_euler=(Vector(at)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cd.dof.aperture_fstop=fs*.55 if n in'ab' else fs*.25
    cd.dof.focus_distance=(Vector(foc)-Vector(p)).dot((Vector(at)-Vector(p)).normalized()); sc.camera=co; bpy.context.view_layer.update()
    for q in PASS:
        if q[0]=='c' and n!='a': continue
        pos=q.endswith('pos'); w=480 if pos else W; w=w if not TALL else w*9//16; sc.render.resolution_x=w; sc.render.resolution_y=w*16//9 if TALL else w*9//16
        cd.dof.use_dof=not pos; bpy.context.view_layer.material_override=ov if pos else None; c.samples=1 if pos else SAM; c.use_denoising=not pos; sc.view_settings.view_transform='Raw' if pos else 'Standard'; c.pixel_filter_type='BOX' if pos else 'BLACKMAN_HARRIS'
        sc.render.image_settings.color_depth='16' if pos else '8'; sc.render.dither_intensity=0 if pos else 1
        sun=q.endswith('s') and not pos; so.hide_render=not sun and not pos; bg[1].default_value=0 if sun else .32; b.inputs['Emission Strength'].default_value=0 if sun else .85
        for l in ar: l.hide_render=sun or pos
        led.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0 if sun else 2.5
        for o_ in LITTLE: o_.hide_render=pos and n in 'ab'
        pap.hide_render=q[0]=='c'; sc.render.filepath=f'{OUT}/{sys.argv[5]}-{n}-{q}.png'; bpy.ops.render.render(write_still=True)
    M=co.calc_matrix_camera(dg,x=sc.render.resolution_x,y=sc.render.resolution_y)@co.matrix_world.inverted(); info[n]=[round(M[r][k],6) for k in range(4) for r in range(4)]
cf=f'{OUT}/{sys.argv[5]}-cams.json'; info={**(json.load(open(cf)) if os.path.exists(cf) else {}),**info}; json.dump(info,open(cf,'w')); json.dump(dict(sun=[list(U),list(V)],half=PW,logo=[[-.108,.0727],[-.036,.0999]],p=P[::1]),open(f'{OUT}/paper.json','w'))
