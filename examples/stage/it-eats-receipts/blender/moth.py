# A rosy maple moth with real fur, in two layers: python moth.py OUT SIZE SAMPLES body:VIEW:FAT:FACE wings:VIEW:FLAP ...
# VIEW 0 front, 1 turned to the right; FAT and FLAP 0..1; FACE shut, open or happy. The wings always lie behind the body.
import bpy, math, sys, random
from mathutils import Vector, noise
OUT, SIZE, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); JOBS = [j.split(':') for j in sys.argv[4:]]
YEL=(1.0,.69,.10,1); CREAM=(1.0,.93,.66,1); PINK=(.98,.20,.36,1); ROSE=(1.0,.42,.50,1)
def mat(name, col=None, rough=.6, attr=None, **kw):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    if col: b.inputs['Base Color'].default_value=col
    if attr: a=n.new('ShaderNodeAttribute'); a.attribute_name=attr; m.node_tree.links.new(a.outputs['Color'],b.inputs['Base Color'])
    for k,v in kw.items(): b.inputs[k.replace('_',' ')].default_value=v
    return m
def obj(name, verts, faces, material, smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); me.materials.append(material)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def paint(o, f, cols, rows, wrap):
    # colours go on as a picture, because hair takes its colour from the picture under its root
    im=bpy.data.images.new(o.name+'i',cols,rows,float_buffer=True); im.colorspace_settings.name='Linear Rec.709' ; px=[]
    for j in range(rows):
        for i in range(cols): px+=f(o.data.vertices[wrap(i,j)].co)
    im.pixels=px; im.update(); im.pack(); uv=o.data.uv_layers.new(name='uv'); at={}
    for j in range(rows):
        for i in range(cols): at[wrap(i,j)]=((i+.5)/cols,(j+.5)/rows)
    for p in o.data.polygons:
        us=[at[o.data.loops[l].vertex_index] for l in p.loop_indices]; far=max(u for u,_ in us)-min(u for u,_ in us)>.5
        for l,(u,v) in zip(p.loop_indices,us): uv.data[l].uv=(u+1 if far and u<.5 else u,v)
    out=[]
    for nm,rough,sheen in((o.name+'skin',.9,.3),(o.name+'hair',.75,0)):
        m=bpy.data.materials.new(nm); m.use_nodes=True; n=m.node_tree.nodes; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Sheen Weight'].default_value=sheen
        t=n.new('ShaderNodeTexImage'); t.image=im; u=n.new('ShaderNodeUVMap'); u.uv_map='uv'; m.node_tree.links.new(u.outputs[0],t.inputs[0]); m.node_tree.links.new(t.outputs[0],b.inputs['Base Color']); out.append(m)
    o.data.materials.clear(); o.data.materials.append(out[0]); o.data.materials.append(out[1])
def fur(o, n, length, kids, dens=None, size=.012, rough=.03, seed=1, lengths=None):
    bpy.context.view_layer.objects.active=o; o.modifiers.new('fur','PARTICLE_SYSTEM'); ps=o.particle_systems[-1]; s=ps.settings; ps.seed=seed
    s.type='HAIR'; s.count=n; s.hair_length=length; s.hair_step=4; s.render_step=4; s.child_type='INTERPOLATED'; s.rendered_child_count=kids; s.child_percent=kids if hasattr(s,'child_percent') else 0
    s.roughness_1=rough; s.roughness_2=rough*1.2; s.roughness_endpoint=rough*.8; s.clump_factor=.25; s.root_radius=1; s.tip_radius=.15; s.radius_scale=size; s.length_random=.35; s.use_advanced_hair=True
    s.normal_factor=length*.25; s.tangent_factor=0; s.object_align_factor=(0,0,-length*.12)
    for nm,fn in (('vertex_group_density',dens),('vertex_group_length',lengths)):
        if fn:
            g=o.vertex_groups.new(name=nm)
            for i,v in enumerate(o.data.vertices): g.add([i],max(0,min(1,fn(v.co))),'REPLACE')
            setattr(ps,nm,g.name)
def tube(name, pts, r, m, taper=.4):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=3
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=1-(1-taper)*i/(len(pts)-1)
    o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def ball(name, p, s, m, rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,location=p,rotation=rot); o=bpy.context.object; o.name=name; o.scale=s if hasattr(s,'__len__') else (s,)*3; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def build(flap, fat, face):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; random.seed(4)
    root=bpy.data.objects.new('root',None); sc.collection.objects.link(root)
    hair=mat('hair',attr='col',rough=.75); skin=mat('skin',attr='col',rough=.9)
    # --- the body: a head and a belly in one outline, turned round the z axis
    def rad(z):
        head=.56*math.sqrt(max(0,1-((z-.52)/.54)**2)); bw=.60+.62*fat; bz=-.22-.16*fat; bh=.78+.12*fat; belly=bw*math.sqrt(max(0,1-((z-bz)/bh)**2)); return (head**5+belly**5)**.2
    top=1.06; bot=-1.0-.28*fat; V=[];F=[];N=64;R=48
    for j in range(R+1):
        z=(top+bot)/2+(top-bot)/2*math.cos(math.pi*j/R); r=rad(max(bot,min(top,z)))
        for i in range(N): a=2*math.pi*i/N; V.append((r*math.cos(a),r*math.sin(a)*.94,z))
    for j in range(R):
        for i in range(N): F.append((j*N+i,(j+1)*N+i,(j+1)*N+(i+1)%N,j*N+(i+1)%N))
    body=obj('body',V,F,skin)
    ey=[(sx*.255,-.47,.60) for sx in(-1,1)]; mo=(0,-(rad(.335)*.94+.045),.335)
    def near(co,p,r): return (co-Vector(p)).length<r
    def colour(co):
        k=.5+.5*noise.noise(co*2.3); c=[YEL[i]*(1-k*.45)+CREAM[i]*k*.45 for i in range(3)]
        if co.y<-.05 and co.z<.12: w=max(0,min(1,(.14-co.z)*3))*max(0,min(1,-co.y*3)); c=[c[i]*(1-w)+CREAM[i]*w for i in range(3)]
        for sx in(-1,1):
            d=(co-Vector((sx*.40,-.40,.36))).length; w=max(0,1-d/.17)**.6
            c=[c[i]*(1-w)+ROSE[i]*w for i in range(3)]
        return (*c,1)
    paint(body,colour,N,R+1,lambda i,j:j*N+i)
    bare=lambda co: 0 if (co.y<0 and ((face!='happy' and any(near(co,p,.175) for p in ey)) or near(co,mo,.15 if face=="open" else .05))) else 1
    short=lambda co: .42 if (co.y<-.2 and co.z>.12) else .62 if co.z>.2 else 1
    fur(body,5200,.21,22,bare,.011,.035,3,short); body.particle_systems[0].settings.material=2
    # --- the face
    black=mat('eye',(.012,.008,.012,1),.04,Coat_Weight=1.0,Coat_Roughness=.02); spark=mat('spark',(1,1,1,1),.4,Emission_Color=(1,1,1,1),Emission_Strength=2.2); line=mat('line',(.05,.012,.02,1),.5); red=mat('red',(.55,.02,.05,1),.5)
    on=lambda x,z,o: (x,-math.sqrt(max(.01,(rad(z)*.94)**2-x*x))-o,z)
    keep=[]
    for sx in(-1,1):
        x,y,z=ey[0 if sx<0 else 1]
        if face=='happy': keep.append(tube('lid',[on(x+a,z+b,.115) for a,b in((-.135,-.06),(-.10,.05),(0,.105),(.10,.05),(.135,-.06))],.03,line,1))
        else:
            keep.append(ball('e',(x,y,z),(.175,.13,.20),black)); keep.append(ball('s',(x+.055,y-.118,z+.085),(.046,.02,.052),spark)); keep.append(ball('s2',(x-.055,y-.118,z-.07),(.022,.012,.024),spark))
    x,y,z=mo
    if face=='open': keep.append(ball('m',(x,y-.0,z-.01),(.165,.07,.155),line)); keep.append(ball('t',(x,y-.045,z-.095),(.10,.045,.055),red))
    else: keep.append(tube('m',[(x-.10,y-.05,z+.035),(x-.055,y-.075,z-.035),(x,y-.075,z+.015),(x+.055,y-.075,z-.035),(x+.10,y-.05,z+.035)],.017,line,1))
    # --- feelers like two small ferns, and six feet
    pink=mat('pink',PINK,.7,Sheen_Weight=.6)
    for sx in(-1,1):
        P=[Vector((sx*(.18+.52*u**1.1),-.14-.18*u,.98+.50*math.sin(u*1.75))) for u in [i/14 for i in range(15)]]; keep.append(tube('a',P,.022,pink,.4))
        for i in range(2,15):
            d=(P[i]-P[i-1]).normalized(); n=Vector((0,-1,0)).cross(d).normalized(); L=.17*math.sin(math.pi*min(1,(i/15)**.8*.98+.04))+.03
            for s in(-1,1): keep.append(tube('b',[P[i],P[i]+(n*s*.8+d*.45)*L*.6,P[i]+(n*s*.75+d*.8)*L],.011,pink,.4))
        for k in range(2): zz=-.30-.33*k-.1*fat; r=rad(zz); keep.append(tube('l',[(sx*r*.55,-r*.72,zz),(sx*(r*.62+.07),-r*.72-.20,zz-.05),(sx*(r*.55+.05),-r*.72-.25,zz-.19)],0.045,pink,.8))
    # --- the wings
    wing=mat('wing',attr='col',rough=.8,Sheen_Weight=.7)
    def wingmesh(nm, outline, colfn, sx, lift):
        NU,NV=40,22; V=[];F=[]
        for i in range(NU+1):
            u=i/NU; t,b=outline(u)
            for j in range(NV+1): w=j/NV; z=b+(t-b)*w; x=.05+u*L; V.append((sx*x,.10*math.sin(u*math.pi)*(1-.6*w)+.03*math.sin(w*9)*u+.10*u*u,z))
        for i in range(NU):
            for j in range(NV): a=i*(NV+1)+j; q=(a,a+NV+1,a+NV+2,a+1); F.append(q if sx>0 else q[::-1])
        o=obj(nm,V,F,wing); paint(o,colfn,NU+1,NV+1,lambda i,j:i*(NV+1)+j); fur(o,2600,.055,9,None,.0075,.012,5); o.particle_systems[0].settings.material=2
        o.location=(sx*.16,.34,.10+lift); return o
    e=lambda u:max(0,1-u**5)**.5
    ang=math.radians(-42+118*flap)
    for sx in(-1,1):
        L=1.95
        def fore(co,L=L):
            u=abs(co.x)/L; v=(co.z+.1)/1.0; band=u*1.02+.10*math.sin(co.z*5)
            c=PINK if band<.30 else CREAM if band<.70 else PINK
            if .28<band<.32 or .68<band<.72: c=ROSE
            return c
        a=wingmesh('fore',lambda u:((.30+.80*u**.75)*(.42+.58*e(u)),-.12-.34*math.sin(min(1,u*1.05)*math.pi*.8)+.50*u**5),fore,sx,.10)
        a.rotation_euler=(0,0,sx*ang)
        L=1.45
        def hind(co,L=L): u=(co.x**2+co.z**2)**.5/1.25; return CREAM if u<.62 else ROSE if u<.72 else PINK
        h=wingmesh('hind',lambda u:(.20-.10*u-.42*u**6,-(.34+.80*math.sin(min(1,u*1.1)*math.pi*.62))*(.45+.55*e(u))),hind,sx,-.06)
        h.rotation_euler=(0,0,sx*(ang*.86+.10)); h.location.y+=.05; keep+=[a,h]
    for o in keep+[body]: o.parent=root
    return root
def studio():
    sc=bpy.context.scene; sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=SPP; c.use_denoising=True; c.max_bounces=6; c.transparent_max_bounces=8; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=SIZE; sc.view_settings.view_transform='Khronos PBR Neutral'; sc.render.image_settings.color_mode='RGBA'
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.80,.84,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.0
    for p,e,s,col in(((-3,-5,4.5),560,2.6,(1,.93,.84)),((4,-3,1),200,4,(.9,.8,1)),((1.5,4.5,4),620,2.2,(1,.85,.75)),((-4,3,0),170,2,(1,.6,.7))):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=s; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=p; o.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
    cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cam.location=(0,-11,.9); cam.rotation_euler=(Vector((0,0,.12))-cam.location).to_track_quat('-Z','Y').to_euler(); cd.type='ORTHO'; cd.ortho_scale=5.0
for kind,v,a,*rest in JOBS:
    body=kind=='body'; r=build(0 if body else float(a),float(a) if body else 0,rest[0] if body else 'shut'); studio(); r.rotation_euler=(.12,0,math.radians(48)) if v=='1' else (.08,0,0)
    for o in r.children: o.hide_render=o.name.startswith(('fore','hind'))==body
    bpy.context.scene.render.filepath=f'{OUT}/{"-".join([kind,v,a,*rest])}.png'; bpy.ops.render.render(write_still=True)
