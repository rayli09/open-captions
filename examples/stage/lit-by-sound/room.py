# The photographed kitchen as a model: every corner is a place in the picture (1600 wide) and a depth, so the picture fits its own room exactly.
# kitchen.png beside it is the photograph in even light, 1600x900; another room needs its own boxes and its own camera (D, EY, VX, VY, F).
# blender -b -P room.py -- out lamp,lamp,... [samples] [width]
import bpy, sys, math, os
from mathutils import Vector
out,which,*rest=sys.argv[sys.argv.index("--")+1:]; samples=int(rest[0]) if rest else 32; width=int(rest[1]) if len(rest)>1 else 960
HERE=os.path.dirname(os.path.abspath(__file__)); D,EY,VX,VY,F=5.99,.97,795,457,1600
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def P(x,y,z): d=D-z; return ((x-VX)*d/F, -z, EY+(VY-y)*d/F)      # Blender: x right, y away from us, z up
def X(x,z): return (x-VX)*(D-z)/F
def Y(y,z): return EY+(VY-y)*(D-z)/F
W=lambda x,y,z:(x,-z,y)                                               # metres to Blender
img=bpy.data.images.load(HERE+"/kitchen.png")
def stuff(name,rough,spec=.5,bump=0,metal=0,flat=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n["Principled BSDF"]; b.inputs["Roughness"].default_value=rough; b.inputs["Specular IOR Level"].default_value=spec; b.inputs["Metallic"].default_value=metal
    if flat: b.inputs["Base Color"].default_value=(*flat,1); return m
    g=n.new("ShaderNodeNewGeometry"); s=n.new("ShaderNodeSeparateXYZ"); l.new(g.outputs["Position"],s.inputs[0])
    def math_(op,a,c):
        k=n.new("ShaderNodeMath"); k.operation=op
        for i,v in enumerate((a,c)):
            if isinstance(v,(int,float)): k.inputs[i].default_value=v
            else: l.new(v,k.inputs[i])
        return k.outputs[0]
    d=math_("MAXIMUM",math_("ADD",D,s.outputs[1]),.3); u=math_("ADD",math_("DIVIDE",math_("MULTIPLY",s.outputs[0],F/1600),d),VX/1600)
    v=math_("ADD",math_("DIVIDE",math_("MULTIPLY",math_("SUBTRACT",s.outputs[2],EY),F/900),d),1-VY/900)
    c=n.new("ShaderNodeCombineXYZ"); l.new(math_("MINIMUM",math_("MAXIMUM",u,.001),.999),c.inputs[0]); l.new(math_("MINIMUM",math_("MAXIMUM",v,.001),.999),c.inputs[1]); t=n.new("ShaderNodeTexImage"); t.image=img; t.extension="EXTEND"; l.new(c.outputs[0],t.inputs[0]); l.new(t.outputs[0],b.inputs["Base Color"])
    if bump: k=n.new("ShaderNodeBump"); k.inputs["Distance"].default_value=bump; k.inputs["Strength"].default_value=1; l.new(t.outputs[0],k.inputs["Height"]); l.new(k.outputs[0],b.inputs["Normal"])
    return m
WALL=stuff("wall",.9,.1,.02); TRIM=stuff("trim",.35,.4,.004); FLOOR=stuff("floor",.22,.5,.001); ENAMEL=stuff("enamel",.16,.5); CHINA=stuff("china",.1,.5); TILE=stuff("tile",.18,.5,.003); PAINT=stuff("paint",.4,.4,.003); OAK=stuff("oak",.35,.4,.003); METAL=stuff("metal",.15,.9); CARPET=stuff("carpet",1,0,.01); HALL=stuff("hall",.9,.1); BACK=stuff("back",.95,0,flat=(.32,.33,.29)); GLASS=stuff("glass",.03,.35,flat=(.002,.002,.002)); DARK=stuff("dark",.8,.1,flat=(.01,.01,.01))
def mesh(name,v,f,mat,bevel=0,smooth=False):
    m=bpy.data.meshes.new(name); m.from_pydata(v,[],f); m.update(); o=bpy.data.objects.new(name,m); S.collection.objects.link(o); m.materials.append(mat)
    import bmesh; b=bmesh.new(); b.from_mesh(m); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(m); b.free()
    if bevel: k=o.modifiers.new("b","BEVEL"); k.width=bevel; k.segments=5; k.limit_method="NONE"
    if smooth or bevel:
        for p in m.polygons: p.use_smooth=True
        if bevel: o.modifiers.new("w","WEIGHTED_NORMAL")
    return o
Q=[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def quad(p,mat): return mesh("q",p,[(0,1,2,3)],mat)
def box(x0,x1,y0,y1,z0,z1,mat,bevel=0):                              # metres
    return mesh("box",[W(x0,y0,z0),W(x1,y0,z0),W(x1,y1,z0),W(x0,y1,z0),W(x0,y0,z1),W(x1,y0,z1),W(x1,y1,z1),W(x0,y1,z1)],Q,mat,bevel)
def slab(x0,x1,y0,y1,z,deep,mat,bevel=0):                            # its front, measured in the picture, at depth z
    return box(X(x0,z),X(x1,z),Y(y1,z),Y(y0,z),z-deep,z,mat,bevel)
def bar(a,b,r,mat,ends=8):
    a,b=Vector(a),Vector(b); d=b-a; bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,vertices=24,location=(a+b)/2,rotation=d.to_track_quat("Z","Y").to_euler()); o=bpy.context.object; o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    return o
def pipe(pts,r,mat):
    c=bpy.data.curves.new("pipe","CURVE"); c.dimensions="3D"; c.bevel_depth=r; c.bevel_resolution=6; s=c.splines.new("BEZIER"); s.bezier_points.add(len(pts)-1)
    for p,q in zip(s.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type="AUTO"
    o=bpy.data.objects.new("pipe",c); S.collection.objects.link(o); c.materials.append(mat); return o
def beam(a,b,w,h,mat,bevel=.004):                                    # a bar with four corners between two places
    a,b=Vector(a),Vector(b); d=b-a; bpy.ops.mesh.primitive_cube_add(size=1,location=(a+b)/2,rotation=d.to_track_quat("Z","Y").to_euler()); o=bpy.context.object; o.scale=(w,h,d.length); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(mat); k=o.modifiers.new("b","BEVEL"); k.width=bevel; k.segments=3; return o
# ---- the room
L,R=X(91,0),X(1523,0); TOP=Y(11,0); FAR=7.2
quad([W(L,0,0),W(R,0,0),W(R,0,FAR),W(L,0,FAR)],FLOOR); quad([W(L,TOP,0),W(R,TOP,0),W(R,TOP,FAR),W(L,TOP,FAR)],WALL)
quad([W(L,0,0),W(L,TOP,0),W(L,TOP,FAR),W(L,0,FAR)],WALL); quad([W(R,0,0),W(R,TOP,0),W(R,TOP,FAR),W(R,0,FAR)],WALL); quad([W(L,0,FAR),W(R,0,FAR),W(R,TOP,FAR),W(L,TOP,FAR)],BACK)
wx0,wx1,wy0,wy1=X(484,0),X(766,0),Y(409,0),Y(161,0); dx0,dx1,dy1=X(1276,0),X(1476,0),Y(165,0); T=.18
for x0,x1,y0,y1 in [(L-.2,wx0,0,TOP),(wx0,wx1,0,wy0),(wx0,wx1,wy1,TOP),(wx1,dx0,0,TOP),(dx0,dx1,dy1,TOP),(dx1,R+.2,0,TOP)]: box(x0,x1,y0,y1,-T,0,WALL)
box(X(1012,0),X(1243,0),0,Y(667,0),0,.022,TRIM,.004)
o=quad([W(R,0,0),W(R,0,FAR),W(R,.19,FAR),W(R,.19,0)],TRIM); o.location.x=-.02
# ---- the window
for x0,x1,y0,y1 in [(450,484,132,415),(766,799,132,415)]: slab(x0,x1,y0,y1,.03,.03,TRIM,.006)
slab(450,799,132,162,.031,.031,TRIM,.006); slab(468,782,146,160,.036,.036,TRIM,.004)
slab(438,808,415,423,.09,.14,TRIM,.008)
Z=-.07
for x0,x1,y0,y1,k in [(484,502,166,409,0),(755,767,166,409,0),(484,767,166,181,.004),(484,767,391,411,.004),(484,767,281,290,.004),(577,583,166,409,0),(673,680,166,409,0)]: slab(x0,x1,y0,y1,Z+k,.04+k,TRIM,.005)
glass=quad([P(498,176,Z-.03),P(760,176,Z-.03),P(760,394,Z-.03),P(498,394,Z-.03)],GLASS); glass.visible_shadow=False; glass.visible_diffuse=False; glass.visible_transmission=False
# ---- the doorway, its door and the hall
slab(1243,1276,126,712,.03,.03,TRIM,.006); slab(1243,1520,126,161,.031,.031,TRIM,.006); slab(1475,1515,126,712,.028,.028,TRIM,.006)
h0,h1,f0,f1=P(1473,165,.0),P(1473,703,.0),P(1503,140,.6),P(1503,745,.6); g0,g1=P(1517,139,.6),P(1517,745,.6); k0=(h0[0]+.045,h0[1],h0[2]); k1=(h1[0]+.045,h1[1],h1[2])
mesh("door",[h1,h0,f0,f1,k1,k0,g0,g1],Q,TRIM,.003); 
bpy.ops.mesh.primitive_uv_sphere_add(radius=.024,location=P(1492,479,.5)); bpy.context.object.data.materials.append(METAL)
hx0,hz=1.55,-2.07; H=2.75
quad([W(hx0,0,0-T),W(5,0,-T),W(5,0,hz),W(hx0,0,hz)],HALL); quad([W(hx0,0,hz),W(5,0,hz),W(5,H,hz),W(hx0,H,hz)],HALL); quad([W(hx0,0,-T),W(hx0,0,hz),W(hx0,H,hz),W(hx0,H,-T)],HALL); quad([W(hx0,H,-T),W(5,H,-T),W(5,H,hz),W(hx0,H,hz)],BACK); quad([W(5,0,-T),W(5,H,-T),W(5,H,hz),W(5,0,hz)],BACK)
box(R+.1,5,0,H,-T,-T+.02,HALL)
for i in range(6): box(2.66+i*.175,5,i*.2,(i+1)*.2,hz,-.5+.0*i,CARPET,.012)
# ---- under the window
slab(195,1009,489,716,.56,.5,PAINT); slab(195,1003,714,741,.53,.4,DARK if 0 else PAINT)
for x0,x1,y0,y1 in [(220,338,497,531),(346,464,497,531),(750,867,500,535),(876,996,500,535)]: slab(x0,x1,y0,y1,.572,.02,PAINT,.004)
for x0,x1,y0,y1 in [(222,341,541,715),(343,464,541,716),(494,604,565,716),(606,717,565,716),(749,871,541,715),(873,995,541,714)]:
    slab(x0,x1,y0,y1,.572,.02,PAINT,.003); e=20
    for *q,k in [(x0,x0+e,y0,y1,0),(x1-e,x1,y0,y1,0),(x0+e,x1-e,y0,y0+e,.0),(x0+e,x1-e,y1-e,y1,.0)]: slab(*q,.582+k,.012,PAINT,.002)
for x,y in [(277,517),(403,517),(327,574),(352,574),(591,589),(614,589),(808,518),(937,517),(860,575),(886,575)]:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.018,location=P(x,y,.61)); bpy.context.object.data.materials.append(METAL)
# worktop: two pieces, the sink between them
for x0,x1,x2,x3 in [(195,494,195,522),(716,1019,705,986)]:
    v=[P(x0,489,.6),P(x1,489,.6),P(x1,480,.6),P(x0,480,.6)]; w=[P(x2,468,.0),P(x3,468,.0)]; mesh("top",[v[0],v[1],v[2],v[3],(w[0][0],w[0][1],v[0][2]),(w[1][0],w[1][1],v[0][2]),w[1],w[0]],Q,OAK,.003)
quad([P(522,478,.13),P(705,478,.13),P(705,468,.0),P(522,468,.0)],OAK)
slab(494,716,488,553,.68,.04,CHINA,.014); slab(486,724,554,563,.61,.05,PAINT,.004)
sx0,sx1=X(494,.68),X(716,.68); sy1=Y(488,.68); sy0=Y(553,.68); box(sx0,sx0+.04,sy0,sy1,.13,.67,CHINA,.01); box(sx1-.04,sx1,sy0,sy1,.13,.67,CHINA,.01); box(sx0,sx1,sy0,Y(478,.13),.10,.14,CHINA,.008); box(sx0,sx1,sy0-.02,sy0+.03,.1,.66,CHINA)
slab(336,986,416,470,.010,.012,TILE)
# ---- the tap
z=.17; pipe([P(615,456,z),P(615,440,z),P(612,415,z+.01),P(606,396,z+.04),P(597,388,z+.08),P(588,394,z+.12),P(584,404,z+.14),P(584,411,z+.14)],.013,METAL)
bar(P(586,455,z),P(642,455,z),.012,METAL)
for x in (586,642): bar(P(x,473,z),P(x,440,z),.013,METAL); bar(P(x-9,439,z),P(x+9,439,z),.008,METAL); bar(P(x,439,z-.04),P(x,439,z+.04),.008,METAL)
# ---- what stands about
def can(x,y0,y1,r,z,mat,lid=0):
    s=(D-z)/F; b=P(x,y1,z); bar(b,(b[0],b[1],b[2]+(y1-y0)*s),r*s,mat)
can(458,436,474,10,.16,CHINA); can(458,415,438,4,.16,CHINA); can(491,451,474,11,.22,CHINA); can(760,458,474,11,.26,CHINA); can(815,440,474,18.5,.2,ENAMEL); can(815,435,441,17,.2,ENAMEL)
# ---- the refrigerator
fx=X(105,1.594); box(-3.3,fx,.0,Y(348,1.594),.95,1.594,ENAMEL,.07)
bar(P(134,478,1.45),P(170,476,1.1),.014,METAL)
# ---- the chair
seat=[P(1018,614,.50),P(1113,631,.75),P(1153,617,.43),P(1096,609,.16)]; h=.035; mesh("seat",[*[(a,b,c-h) for a,b,c in seat],*seat],Q,OAK,.008)
for a,b,r in [(P(1027,622,.48),P(1020,739,.487),.018),(P(1115,634,.74),P(1115,754,.755),.021),(P(1155,625,.42),P(1163,736,.427),.018),(P(1101,620,.15),P(1103,722,.13),.018)]: bar(a,b,r,OAK)
A0,A1,B0,B1=P(1100,618,.15),P(1106,495,.10),P(1153,620,.42),P(1167,499,.40); bar(A0,A1,.018,OAK); bar(B0,B1,.020,OAK)
at=lambda a,b,k:tuple(a[i]+(b[i]-a[i])*k for i in range(3))
for k,h in [(.90,.085),(.45,.045)]: beam(at(A0,A1,k),at(B0,B1,k),.018 if 0 else h,.016,OAK)
for a,b in [((1028,656,.48),(1108,664,.75)),((1118,664,.75),(1156,656,.43)),((1028,654,.48),(1104,648,.14)),((1104,648,.14),(1156,656,.43))]: bar(P(*a),P(*b),.010,OAK)
# ---- the sounds, each a patch that shines: [x0,x1,y0,y1 in the picture, depth, power]
def px(x0,x1,y0,y1,z): return X(x0,z),X(x1,z),Y(y1,z),Y(y0,z),z
LAMPS={"fridge":(*px(110,400,255,310,.16),.5),"tap":(*px(545,625,412,455,.36),.5),"wall0":(*px(850,950,250,400,.3),.6),"wall1":(*px(965,1065,250,400,.3),.6),"wall2":(*px(1080,1180,250,400,.3),.6),"name":(*px(850,1190,375,410,.3),.4),
 **{f"hall{i}":(*px(1330,1450,198+i*112,264+i*112,-.45),.8) for i in range(4)},"me":(-.75,.75,.35,.65,2.6,1.5),"rain0":(*px(503,622,181,390,-.16),1.9),"rain1":(*px(634,754,181,390,-.16),1.9)}
WX=(X(484,0)+X(766,0))/2
for i in range(11):
    x=3.4-i; LAMPS[f"train{i}"]=(x-.3,x+.3,4.4,4.8,-2.6,330)
em=bpy.data.materials.new("light"); em.use_nodes=True; em.node_tree.nodes.clear(); e=em.node_tree.nodes.new("ShaderNodeEmission"); q=em.node_tree.nodes.new("ShaderNodeOutputMaterial"); em.node_tree.links.new(e.outputs[0],q.inputs[0])
# ---- the camera
c=bpy.data.cameras.new("c"); cam=bpy.data.objects.new("c",c); S.collection.objects.link(cam); S.camera=cam; cam.location=(0,-D,EY); cam.rotation_euler=(math.pi/2,0,0); c.sensor_width=36; c.lens=36*F/1600; c.shift_x=(800-VX)/1600; c.shift_y=(VY-450)/1600; c.clip_start=.01
S.render.engine="CYCLES"; S.cycles.device="CPU"; S.render.threads_mode="FIXED"; S.render.threads=5; S.cycles.samples=samples; S.cycles.use_adaptive_sampling=False; S.cycles.use_denoising=False; S.cycles.max_bounces=5; S.cycles.diffuse_bounces=4; S.cycles.glossy_bounces=3; S.cycles.sample_clamp_indirect=4; S.cycles.caustics_reflective=False; S.cycles.pixel_filter_type="GAUSSIAN"; S.cycles.filter_width=1.1
S.render.resolution_x=width; S.render.resolution_y=width*9//16; S.render.resolution_percentage=100; S.view_settings.view_transform="Raw"; S.render.image_settings.file_format="OPEN_EXR"; S.render.image_settings.color_depth="16"; S.render.use_persistent_data=True
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[1].default_value=0
v=S.view_layers[0]
for n in ("diffuse_direct","diffuse_indirect","diffuse_color","glossy_direct","glossy_indirect","glossy_color"): setattr(v,"use_pass_"+n,True)
v.use_pass_normal=True
t=bpy.data.node_groups.new("mix","CompositorNodeTree"); S.compositing_node_group=t; t.interface.new_socket("Image",in_out="OUTPUT",socket_type="NodeSocketColor"); N=t.nodes; K=t.links; r=N.new("CompositorNodeRLayers"); go=N.new("NodeGroupOutput")
def two(kind,a,b):
    m=N.new("ShaderNodeMix"); m.data_type="RGBA"; m.blend_type=kind; m.inputs["Factor"].default_value=1; ins=[i for i in m.inputs if i.type=="RGBA"]; K.new(a,ins[0]); K.new(b,ins[1]); return [o for o in m.outputs if o.type=="RGBA"][0]
def still(a): d=N.new("CompositorNodeDenoise"); K.new(a,d.inputs["Image"]); K.new(r.outputs["Normal"],d.inputs["Normal"]); return d.outputs[0]
o=lambda n:r.outputs[n]
print([x.name for x in r.outputs if x.enabled])
D_=two("MULTIPLY",still(two("ADD",o("Diffuse Direct"),o("Diffuse Indirect"))),o("Diffuse Color")); G_=two("MULTIPLY",still(two("ADD",o("Glossy Direct"),o("Glossy Indirect"))),o("Glossy Color")); K.new(two("ADD",D_,G_),go.inputs[0])
if which=="check": which="fridge"; S.compositing_node_group=None; w.node_tree.nodes["Background"].inputs[1].default_value=1; 
for name in (LAMPS if which=="all" else which.split(",")):
    x0,x1,y0,y1,z,power=LAMPS[name]; l=mesh("lamp",[W(x0,y0,z),W(x1,y0,z),W(x1,y1,z),W(x0,y1,z)],[(0,1,2,3)],em); l.visible_camera=False; l.visible_shadow=False; e.inputs[1].default_value=power/((x1-x0)*(y1-y0))
    S.render.filepath=f"{out}/{name}.exr"; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(l)
