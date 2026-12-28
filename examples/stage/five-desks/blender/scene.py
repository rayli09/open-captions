import bpy,sys,math,json,os
from math import radians as R
from mathutils import Vector,Matrix,Euler
from bpy_extras.object_utils import world_to_camera_view as proj
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
who=sys.argv[1]; shots=sys.argv[2].split(','); W=int(sys.argv[3]); SAM=int(sys.argv[4]); OUT=sys.argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; COL=sc.collection
def lin(h): return tuple(((x/12.92) if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in(1,3,5)])+(1,)
def mat(h,rough=.6,**k):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(h); b.inputs['Roughness'].default_value=rough
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def pic(name,rough=.55,glow=0):
    m=mat('#ffffff',rough); t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(HERE+f'tex/{name}.png'); b=m.node_tree.nodes['Principled BSDF']
    m.node_tree.links.new(t.outputs[0],b.inputs['Base Color'])
    if glow: m.node_tree.links.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=glow
    return m
def mesh(v,f,m,uv=None,smooth=False):
    me=bpy.data.meshes.new('q'); me.from_pydata(v,[],f); me.materials.append(m)
    if uv:
        l=me.uv_layers.new()
        for i,c in enumerate(uv): l.data[i].uv=c
    if smooth:
        for p in me.polygons: p.use_smooth=True
    o=bpy.data.objects.new('q',me); COL.objects.link(o); return o
def root(at,turn=0,s=1): 
    e=bpy.data.objects.new('e',None); COL.objects.link(e); e.location=at; e.rotation_euler=(0,0,R(turn)); e.scale=(s,s,s); return e
def model(name,at,turn=0,s=1,only=None,pre=None):
    before=set(sc.objects); bpy.ops.import_scene.gltf(filepath=HERE+f'm/{name}/m.gltf'); new=[o for o in sc.objects if o not in before]
    if only:
        for o in new[:]:
            if o.type=='MESH' and not any(o.name.startswith(x) for x in only): new.remove(o); bpy.data.objects.remove(o)
    e=root(at,turn,s)
    for o in new:
        if o.parent is None:
            o.parent=e
            if pre: o.matrix_basis=pre@o.matrix_basis
    return e
def sheet(name,w,h,at,turn=0,lean=0,glow=0,thick=.002,back='#ffffff'):   # stands on its lower edge, faces -y
    e=root(at,turn); f=root((0,0,0)); f.parent=e; f.rotation_euler=(R(-lean),0,0)
    o=mesh([(-w/2,0,0),(w/2,0,0),(w/2,0,h),(-w/2,0,h)],[(0,1,2,3)],pic(name,glow=glow),[(0,0),(1,0),(1,1),(0,1)]); o.parent=f
    b=mesh([(-w/2,.0006,0),(w/2,.0006,0),(w/2,.0006,h),(-w/2,.0006,h),(-w/2,thick,0),(w/2,thick,0),(w/2,thick,h),(-w/2,thick,h)],[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat(back)); b.parent=f
    return o
def tent(name,w,h,at,turn=0,lean=18,back='#ffffff'):
    o=sheet(name,w,h,at,turn,lean,back=back); a=R(lean); top=(0,math.sin(a)*h,0)
    x,y,z=at; q=Matrix.Rotation(R(turn),3,'Z')@Vector((0,2*math.sin(a)*h,0)); sheetb=root((x+q.x,y+q.y,z),turn); g=root((0,0,0)); g.parent=sheetb; g.rotation_euler=(a,0,0)
    b=mesh([(-w/2,0,0),(w/2,0,0),(w/2,0,h),(-w/2,0,h)],[(0,1,2,3)],mat(back)); b.parent=g; return o
def laptop(n,at=(0,.06,0),turn=0):
    e=model('classic_laptop',at,turn,.6); bpy.context.view_layer.update()
    o=[x for x in sc.objects if x.name.startswith('classic_laptop_screen')][-1]
    return e,o
def box(o): # corners of an object's picture in the world
    return [o.matrix_world@v.co for v in o.data.vertices]
def cyl(r1,r2,h,m,at,n=96,uv=None,cap=True):
    v=[];f=[];u=[]
    for i in range(n): a=2*math.pi*i/n; v+=[(r1*math.cos(a),r1*math.sin(a),0),(r2*math.cos(a),r2*math.sin(a),h)]
    for i in range(n): j=(i+1)%n; f.append((2*i,2*j,2*j+1,2*i+1)); u+=[(i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1)]
    o=mesh(v,f,m,u,True); o.location=at; return o
BG=dict(brenda='#ff7f6e',keith='#35b083',sofia='#7cbcf2',stefan='#7a67e0',olga='#ffc531',gnome='#ffc531')[who]
g=mat(BG,.75); Y=.75; prof=[(-3,0),(Y,0)]+[(Y+.5*math.sin(a),.5-.5*math.cos(a)) for a in [i/16*math.pi/2 for i in range(1,17)]]+[(Y+.5,4)]
mesh([(x,y,z) for y,z in prof for x in(-6,6)],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(prof)-1)],g,smooth=True)
def plane_on_screen(o,name):
    # the front face of the screen: its frame is known from the model (inner glass)
    bpy.context.view_layer.update(); P=[o.matrix_world@v.co for v in o.data.vertices]; return P
def place_screen(e,o,n):
    # glass measured on the model: x -.232...232 of .652, along the lid .10....92
    inv=o.matrix_world.inverted(); L=[e.matrix_world.inverted()@(o.matrix_world@v.co) for v in o.data.vertices]
    top=max(L,key=lambda v:v.z); zs=[v.z for v in L]; lo,hi=min(zs),max(zs)
    ang=math.atan2(max(v.y for v in L)-min(v.y for v in L)-.02,hi-lo)
    return ang,lo,hi
C={}  # what is looked at: name -> (points, camera position, look at, lens)
if who=='brenda':
    e,o=laptop('brenda'); pl=sheet('plate-brenda',.27,.069,(-.02,-.33,0),4,18)
    ca=tent('cal-june',.27,.228,(-.42,.03,0),22); model('strawberry_chocolate_cake',(.40,-.02,.012),0,1.05); cyl(.16,.165,.012,mat('#ffffff',.2),(.40,-.02,0)); cyl(.0,.16,.0005,mat('#ffffff',.2),(.40,-.02,.011))
    for i,(x,y) in enumerate([(-.05,-.03),(.04,-.045),(.0,.035),(-.075,.04),(.07,.03)]):
        cyl(.0045,.0045,.07,mat(['#2f6fe4','#ffffff','#ffd23f'][i%3],.4),(.40+x,-.02+y,.07)); fl=cyl(.006,.0005,.024,mat('#ffb347',.4,Emission_Color=lin('#ff9a2e'),Emission_Strength=9),(.40+x,-.02+y,.143))
    tent('card',.17,.219,(.36,.25,0),-14,back='#ffd84d'); model('food_apple_01',(-.30,-.25,0),30,1); model('stationery_supplies',(-.20,-.30,.068),0,1,only=['stationery_supplies_pen_blue']) if 0 else None
    C={'a':(box,pl),'b':(box,ca),'c':(box,ca)}
if who=='keith':
    e,o=laptop('keith'); pl=sheet('plate-keith',.27,.069,(.0,-.33,0),-3,18)
    bx,by=-.40,-.02; bw=cyl(.135,.11,.075,pic('bowl',.25),(bx,by,0)); bw.rotation_euler=(0,0,R(-164)); cyl(.095,.108,.03,mat('#c9ced6',.25,Metallic=1),(bx,by,.046)); cyl(.0,.097,.0004,mat('#6b3f22',.9),(bx,by,.055))
    rim=cyl(.108,.111,.0008,mat('#2f6fe4',.25),(bx,by,.0748))
    import random; random.seed(3)
    for i in range(70):
        a=random.random()*6.28; r=.085*random.random()**.5; k=cyl(.012,.010,.009,mat(['#a5672f','#8a5226','#bf8444'][i%3],.9),(bx+r*math.cos(a),by+r*math.sin(a),.055+.012*random.random()),10); k.rotation_euler=(random.random(),random.random(),0); t=cyl(0,.0105,.0001,k.data.materials[0],(0,0,.009),10); t.parent=k
    ph=tent('photo',.185,.238,(.40,.06,0),-16,14); 
    model('dirty_football',(.60,-.10,0),40,.7); model('modified_thermos',(-.62,.18,0),-40,.85)
    C={'a':(box,bw),'b':(box,ph)}
if who=='sofia':
    e,o=laptop('sofia'); pl=sheet('plate-sofia',.27,.069,(.0,-.33,0),3,18)
    no=sheet('notice',.21,.288,(-.40,.10,0),16,12); 
    # a snow globe
    gx,gy=.37,-.09; cyl(.085,.07,.045,mat('#7a3b22',.35),(gx,gy,0)); cyl(.0,.07,.0004,mat('#ffffff',.9),(gx,gy,.046))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=.098,location=(gx,gy,.13)); s=bpy.context.object
    for p in s.data.polygons: p.use_smooth=True
    s.data.materials.append(mat('#ffffff',0,Transmission_Weight=1,IOR=1.05)); glb=s; s.visible_shadow=False
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=.08,location=(gx,gy,.073)); s=bpy.context.object; s.scale=(1,1,.35); s.data.materials.append(mat('#ffffff',.95,Emission_Color=lin('#ffffff'),Emission_Strength=.22))
    for p in s.data.polygons: p.use_smooth=True
    for j,(dx,dy,k) in enumerate([(-.02,.0,1),(.036,.02,.7)]):
        cyl(.006*k,.006*k,.03*k,mat('#5a3620',.9),(gx+dx,gy+dy,.09),12)
        for i in range(4): cyl((.036-.007*i)*k,0,.040*k,mat('#1f7a4d',.8),(gx+dx,gy+dy,.105+.021*i*k-(1-k)*.012),24)
    random=__import__('random'); random.seed(5); sm=mat('#ffffff',.9)
    for i in range(110):
        a,b,r=random.random()*6.28,random.random()*2-1,.09*random.random()**.33; q=(1-b*b)**.5
        z=.13+r*b
        if z<.105: continue
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.0018,location=(gx+r*q*math.cos(a),gy+r*q*math.sin(a),z)); bpy.context.object.data.materials.append(sm)
    ca=tent('cal-dec',.24,.203,(.565,.24,0),-24); model('potted_plant_04',(-.64,.02,0),10,.9)
    C={'a':(box,no),'b':(box,glb),'c':(box,ca)}
if who=='stefan':
    e,o=laptop('stefan'); pl=sheet('plate-stefan',.27,.069,(.0,-.33,0),-4,18)
    cam=model('security_camera_01',(-.42,.16,.10),20,.8); trap=model('mousetrap',(.36,-.20,0),28,2.6); trap2=model('mousetrap',(.56,-.10,0),-20,2.0); chest=model('treasure_chest',(.47,.24,0),-14,.42)
    mk=model('old_gas_mask',(-.40,-.20,.128),12,.95)
    C={}
if who=='olga':
    e,o=laptop('olga'); pl=sheet('plate-olga',.27,.069,(.0,-.33,0),3,18)
    gn=model('garden_gnome',(.40,.02,0),-14,.62); tag=sheet('gerald',.115,.047,(.40,-.135,0),-10,20)
    tea=model('tea_set_01',(-.10,-.12,0),0,1,only=['tea_set_01_teapot','tea_set_01_cup_small_01','tea_set_01_saucer_circular_04']); cat=model('concrete_cat_statue',(-.36,.20,0),24,1.0); model('potted_plant_04',(.66,.18,0),0,.95)
if who=='gnome':
    model('garden_gnome',(.40,.02,0),-22,.62); sheet('gerald',.115,.047,(.38,-.135,0),-12,20)
bpy.context.view_layer.update()
if who!='gnome':
  # the laptop's own glass gets our picture
  ang,lo,hi=place_screen(e,o,who); 
  inner=sheet('lap-'+who,.446*.6*1.02,.330*.6*1.02,(0,0,0),0,0,glow=.9); r=inner.parent.parent; r.parent=e; r.scale=(1/.6,)*3
  r.location=json.loads(os.environ.get('SCR','[0,0.171,0.135]')); r.rotation_euler=(R(float(os.environ.get('LEAN','-5.5'))),0,0)
  if who=='keith':
      st=sheet('sticky',.082,.082,(0,0,0),0,0,back='#ffe14d'); q=st.parent.parent; q.parent=inner.parent; q.location=(.118,-.004,.0); q.rotation_euler=(R(4),R(5),0)
def light(p,at,s,e,c='#ffffff'):
    l=bpy.data.lights.new('l','AREA'); l.size=s; l.energy=e; l.color=lin(c)[:3]; q=bpy.data.objects.new('l',l); COL.objects.link(q); q.location=p; q.rotation_euler=(Vector(at)-Vector(p)).to_track_quat('-Z','Y').to_euler()
light((-1.5,-1.0,2.0),(0,0,0),.7,62,'#fff4e6'); light((1.9,-1.2,1.4),(0,0,.1),2,14,'#e6f0ff')
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; b=sc.world.node_tree.nodes['Background'].inputs; b[0].default_value=(1,1,1,1); b[1].default_value=.42
CAM=json.load(open(HERE+'cams.json'))[who]
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=SAM; c.use_denoising=True; c.max_bounces=6; c.transmission_bounces=6; c.caustics_reflective=c.caustics_refractive=False; sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get('TH','4'))
sc.render.resolution_x=W; sc.render.resolution_y=W*9//16; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.use_persistent_data=True
sc.render.image_settings.color_mode='RGB'
for n in shots:
    if n not in CAM: continue
    p,at,lens,f=CAM[n]; cd=bpy.data.cameras.new('c'); cd.lens=lens; cd.clip_start=.01; co=bpy.data.objects.new('c',cd); COL.objects.link(co); co.location=p; co.rotation_euler=(Vector(at)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cd.dof.use_dof=True; cd.dof.focus_distance=(Vector(at)-Vector(p)).length; cd.dof.aperture_fstop=f
    sc.camera=co; sc.render.filepath=f'{OUT}/{who}-{n}.png'; bpy.ops.render.render(write_still=True)
