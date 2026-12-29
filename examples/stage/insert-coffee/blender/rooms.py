"""The three things in Gamely that were built in Blender: the printer (a cabinet of boxes), the archive in the basement (Poly Haven models, CC0, on shelves of ours) and Dave on his office chair, seen from behind.
python rooms.py printer|archive|dave WIDTH SAMPLES OUT.png [lean]      models: get.py"""
import bpy,sys,math,random,os
from math import radians as R
from mathutils import Vector,Matrix
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
what,W,SAM,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; LEAN=float(sys.argv[5]) if len(sys.argv)>5 else 0
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; COL=sc.collection; random.seed(7)
def lin(h): return tuple(((x/12.92) if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in(1,3,5)])+(1,)
def mat(h,rough=.6,glow=0,**k):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(h); b.inputs['Roughness'].default_value=rough
    if glow: b.inputs['Emission Color'].default_value=lin(h); b.inputs['Emission Strength'].default_value=glow
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def box(p,s,m,rot=(0,0,0),r=.012,par=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if r: d=o.modifiers.new('b','BEVEL'); d.width=r; d.segments=4
    o.data.materials.append(m); [setattr(q,'use_smooth',True) for q in o.data.polygons]; 
    if r: o.modifiers.new('n','WEIGHTED_NORMAL')
    o.parent=par; return o
def ball(p,s,m,rot=(0,0,0),par=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=1,location=p,rotation=rot); o=bpy.context.object; o.scale=s; o.data.materials.append(m); [setattr(q,'use_smooth',True) for q in o.data.polygons]; o.parent=par; return o
def tube(pts,r,m,par=None,ends=None):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True; s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for i,(q,p) in enumerate(zip(s.bezier_points,pts)): q.co=p; q.handle_left_type=q.handle_right_type='AUTO'; q.radius=ends[i] if ends else 1
    o=bpy.data.objects.new('c',c); COL.objects.link(o); c.materials.append(m); o.parent=par; return o
def root(at,turn=0,s=1): e=bpy.data.objects.new('e',None); COL.objects.link(e); e.location=at; e.rotation_euler=(0,0,R(turn)); e.scale=(s,s,s); return e
def model(name,at,turn=0,s=1):
    before=set(sc.objects); bpy.ops.import_scene.gltf(filepath=HERE+f'm/{name}/m.gltf'); new=[o for o in sc.objects if o not in before]; e=root(at,turn,s)
    for o in new:
        if o.parent is None: o.parent=e
    return e
def light(p,at,s,e,c='#ffffff'):
    l=bpy.data.lights.new('l','AREA'); l.size=s; l.energy=e; l.color=lin(c)[:3]; q=bpy.data.objects.new('l',l); COL.objects.link(q); q.location=p; q.rotation_euler=(Vector(at)-Vector(p)).to_track_quat('-Z','Y').to_euler()
def camera(p,at,lens): cd=bpy.data.cameras.new('c'); cd.lens=lens; cd.clip_start=.01; co=bpy.data.objects.new('c',cd); COL.objects.link(co); co.location=p; co.rotation_euler=(Vector(at)-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.camera=co
def world(c,e): sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; b=sc.world.node_tree.nodes['Background'].inputs; b[0].default_value=lin(c); b[1].default_value=e
clear,H=True,W
if what=='printer':
    body,dark,grey=mat('#b9b6ad',.42),mat('#23242a',.35),mat('#85837d',.45); red=mat('#ff2a14',.5,glow=14); lamp=mat('#ffb000',.5,glow=9)
    for i in range(3):   # drawers for paper
        z=.17+i*.235; box((0,0,z),(1.0,.86,.222),body,r=.018); box((0,-.437,z+.05),(.34,.03,.05),dark,r=.01); box((.40,-.434,z-.05),(.10,.01,.035),grey,r=.003)
    box((0,.02,.03),(.96,.8,.07),dark); [box((x,y,-.02),(.07,.07,.07),dark,r=.03) for x in(-.4,.4) for y in(-.3,.3)]
    box((0,0,.90),(1.04,.90,.24),body,r=.03)                                      # the machine
    box((-.05,-.442,.90),(.74,.03,.125),dark,r=.008); box((-.05,-.452,.872),(.70,.012,.030),red,r=.003)   # the slot, which glows
    box((0,.10,1.125),(1.0,.66,.10),dark,r=.02); box((0,.10,1.185),(1.04,.72,.05),body,r=.02)
    box((0,-.05,1.215),(.9,.5,.012),red,r=.002)                                  # light of the scanner
    lid=root((0,.44,1.22)); lid.rotation_euler=(R(-24),0,0); box((0,-.42,.07),(1.06,.86,.12),body,r=.03,par=lid); box((0,-.42,.01),(.96,.76,.02),dark,r=.004,par=lid)
    for i in range(9): box((-.44+i*.11,-.82,-.015),(.035,.02,.075),mat('#e9e6da',.4),rot=(R(0),R(45),0),r=.004,par=lid)   # teeth: the feeder's guides
    p=root((.36,-.47,1.10)); p.rotation_euler=(R(-28),0,R(0)); box((0,0,0),(.34,.05,.20),dark,r=.015,par=p); box((-.03,-.028,.01),(.22,.006,.13),mat('#ff3b1e',.4,glow=3.5),r=.002,par=p)
    for x,a in((-.085,24),(.025,-24)): box((x,-.034,.03),(.034,.004,.03),dark,r=0,par=p); box((x,-.034,.056),(.06,.004,.012),dark,rot=(0,R(a),0),r=0,par=p)
    box((-.03,-.034,-.02),(.12,.004,.012),dark,r=0,par=p); [box((.115,-.03,.05-.04*i),(.03,.01,.022),lamp if i==0 else grey,r=.003,par=p) for i in range(3)]
    box((-.66,.0,.72),(.30,.62,.02),grey,rot=(0,R(24),0),r=.006); [box((-.65+random.uniform(-.02,.02),random.uniform(-.05,.05),.745+i*.006),(.24,.36,.003),mat('#f4f2ea',.8),rot=(0,R(24),R(random.uniform(-14,14))),r=0) for i in range(7)]
    for i,(x,z,a) in enumerate([(-.25,.86,14),(.02,.86,-8),(.2,.855,5)]):         # paper that hangs out
        v=[];f=[]; n=14
        for k in range(n+1): t=k/n; y=-.45-.34*math.sin(t*1.5); zz=z+.05*math.sin(t*3)-.36*t**2.2; v+=[(x-.11+t*a*.004,y,zz),(x+.11+t*a*.004,y,zz)]
        f=[(2*k,2*k+1,2*k+3,2*k+2) for k in range(n)]; me=bpy.data.meshes.new('q'); me.from_pydata(v,[],f); me.materials.append(mat('#f6f4ec',.8)); o=bpy.data.objects.new('q',me); COL.objects.link(o); [setattr(q,'use_smooth',True) for q in me.polygons]
    tube([(.5,.4,.3),(.9,.5,.0),(1.3,.1,-.04)],.018,dark)
    camera((-.95,-3.0,.42),(-.0,0,.80),40); light((-2.6,1.7,2.6),(0,0,.8),.8,420,'#9fc4ff'); light((2.4,1.6,1.6),(0,0,.9),.8,300,'#ffb27a'); light((-1.2,-2.8,2.6),(0,0,.7),1.6,42,'#c6d4ff'); light((0,-1.6,-.5),(0,0,.6),1,14,'#ff5a3a'); world('#8090b0',.05)
if what in('archive','greg'):
    clear=False; H=int(W*.8); steel,wall,floor=mat('#7f8b8c',.45,Metallic=.5),mat('#a7a08d',.9),mat('#6d675d',.6)
    box((0,4.6,1.5),(12,.1,4),wall,r=0); box((0,0,-.05),(12,12,.1),floor,r=0); box((0,0,3.0),(12,12,.1),mat('#8f8a7c',.9),r=0); tube([(-6,2.2,2.75),(6,2.2,2.75)],.07,steel); tube([(-6,2.0,2.6),(6,2.0,2.6)],.035,mat('#8b2f22',.5))
    def rack(x,y,turn,w=1.7,n=5,skip=()):
        e=root((x,y,0),turn)
        for a in(-w/2,w/2):
            for b in(-.24,.24): box((a,b,1.2),(.04,.04,2.4),steel,r=.004,par=e)
        for k in range(n):
            z=.12+k*.52; box((0,0,z),(w,.5,.03),steel,r=.004,par=e); px=-w/2+.08
            while px<w/2-.2:
                c=random.random(); q=None
                if (k,int((px+w/2)/.45)) in skip: px+=.45; continue
                if c<.50: s=random.uniform(.72,.95); q=model('cardboard_box_01',(px+.20,random.uniform(-.05,.04),z+.015),random.uniform(-9,9)+random.choice([0,180]),s*.85); px+=.46
                elif c<.86:   # a row of files
                    m=random.randint(4,8); hue=random.choice(['#2d4a66','#3b3b40','#7a2f2a','#42584a','#9b8a5b'])
                    for i in range(m): t=random.uniform(-4,4); box((px+.03+i*.066,-.08,z+.015+.155),(.058,.27,.31),mat(hue,.6),rot=(0,R(t if i==m-1 else t*.2),0),r=.004,par=e); box((px+.03+i*.066,-.217,z+.22),(.036,.004,.10),mat('#e9e4d3',.8),r=0,par=e)
                    px+=m*.066+.05
                else: px+=.2
                if q: q.parent=e
        return e
    rack(-1.95,1.7,16); rack(-.05,2.35,0,skip={(2,1),(2,2)}); rack(1.95,1.7,-16); rack(-3.4,.2,62); rack(3.4,.2,-62)
    model('marble_bust_01',(-.02,2.20,1.175),0,.92); model('vintage_stapler',(.27,2.13,1.175),-28,1.15); model('garden_gnome',(-1.0,1.05,0),20,1.0); model('boombox',(1.15,1.1,0),-25,1); model('korean_fire_extinguisher_01',(.62,1.7,0),0,1)
    for i in range(5): model('cardboard_box_01',(1.7+random.uniform(-.1,.1),.75,.0+.33*i),random.uniform(-20,20),.85) if i<2 else None
    
    if what=='archive': camera((0,-1.35,1.50),(0,2.3,1.32),20); light((.18,-1.30,1.42),(0,2.3,1.3),.05,75,'#fff3dc')
    else: camera((-.02,1.05,1.50),(-.02,2.20,1.375),40); light((.16,1.0,1.18),(-.02,2.20,1.36),.04,19,'#fff3dc')
    world('#5a6a80',.05)
if what=='dave':
    k=LEAN; shirt,trou,skin,hair,dark,seat,tie=mat('#eef1f7',.8),mat('#2a3560',.8),mat('#e8b48f',.55),mat('#4a2c17',.6),mat('#1c1d24',.4),mat('#d4452f',.75),mat('#d81f2a',.5); steel=mat('#a9b0bc',.3,Metallic=.9)
    base=root((0,0,0),-k*16)
    for i in range(5):
        a=i/5*math.tau+.3+k*.4; x,y=math.cos(a)*.34,math.sin(a)*.34; tube([(0,0,.13),(x*.6,y*.6,.11),(x,y,.085)],.026,steel,base); ball((x,y,.04),(.045,.028,.045),dark,par=base)
    tube([(0,0,.12),(0,0,.45)],.035,steel,base); top=root((0,0,.45)); top.parent=base; top.rotation_euler=(0,R(k*17),0)
    box((0,.02,.03),(.54,.54,.10),seat,r=.045,par=top); b=box((0,-.27,.40),(.50,.085,.52),seat,rot=(R(8),0,0),r=.042,par=top); tube([(0,-.2,.0),(0,-.34,.08),(0,-.31,.3)],.026,steel,top)
    for s in(-1,1): tube([(s*.27,.0,.0),(s*.34,-.02,.12),(s*.33,.0,.24)],.018,dark,top); box((s*.33,.03,.26),(.07,.28,.035),dark,r=.015,par=top)
    up=root((0,0,.08)); up.parent=top; up.rotation_euler=(R(4),R(-k*7),0)
    ball((0,-.06,.40),(.215,.15,.33),shirt,par=up); ball((0,-.05,.62),(.225,.12,.12),shirt,par=up)
    for s in(-1,1):
        lift=.16*max(0,-s*k); tube([(s*.19,-.04,.62),(s*.34,.0,.42+lift*.6),(s*.36,.22,.26+lift)],.062,shirt,up,[1,.95,.8]); ball((s*.36,.26,.25+lift),(.055,.06,.05),skin,par=up); tube([(s*.12,.05,.02),(s*.16,.40,.05),(s*.18,.52,-.18)],.085,trou,up,[1,.9,.75])
    tube([(0,-.05,.68),(0,-.04,.78)],.065,skin,up); tube([(-.09,-.07,.715),(0,-.10,.70),(.09,-.07,.715)],.028,shirt,up)
    ball((0,-.02,.92),(.135,.145,.165),skin,par=up); ball((0,-.045,.955),(.148,.150,.158),hair,par=up); [ball((s*.138,-.0,.905),(.025,.035,.045),skin,par=up) for s in(-1,1)]
    for i in range(9): a=i/9*math.tau; ball((.07*math.cos(a),-.05+.07*math.sin(a),1.085),(.05,.05,.045),hair,par=up)
    f=k*.10; tube([(.06,.02,.72),(.13,-.13,.76),(.24+f,-.36,.80),(.34+f*2,-.52,.74)],.030,tie,up,[.6,.8,1.2,1.5])   # the tie flies over his shoulder
    camera((0,-3.1,1.60),(0,0,.80),56); light((-1.6,-1.6,2.6),(0,0,.7),1.2,130,'#ffd9f2'); light((2.2,1.6,1.6),(0,0,.7),1,170,'#ff5fb0'); light((-2.2,1.6,1.2),(0,0,.7),1,170,'#4fd8ff'); world('#a48cff',.35)
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=SAM; c.use_denoising=True; c.max_bounces=5; c.caustics_reflective=c.caustics_refractive=False; sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get('TH','4'))
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.render.film_transparent=clear; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA' if clear else 'RGB'
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
