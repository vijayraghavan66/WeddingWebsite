"""Original architectural mandapam master; photographed CC0 stone and teak, tailored fabric.
Blender coordinates: front -Y, floor Z=0. No embedded third-party meshes."""
import bpy, math, pathlib, random
from mathutils import Vector
from math import sin,cos,pi
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'assets/cinematic-hall';OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
random.seed(31)
def material(name,color,rough=.65,metal=0,image=None,sheen=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Sheen Weight'].default_value=sheen
 if image:
  tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(ROOT/'assets'/image),check_existing=True);tex.image.pack();m.node_tree.links.new(tex.outputs['Color'],p.inputs['Base Color'])
 return m
stone=material('Weathered granite',(.4,.33,.24),.58,image='texture-stone.png')
wood=material('Antique polished teak',(.2,.085,.037),.46,image='texture-rosewood.png')
brass=material('Brushed antique gold',(.62,.38,.13),.37,.78)
silk=material('Crimson Kanchipuram silk',(.43,.035,.065),.38,sheen=.7)
champagne=material('Champagne silk upholstery',(.68,.48,.25),.48,sheen=.65)
ivory=material('Natural unbleached silk',(.67,.56,.40),.51,sheen=.5)
leaf=material('Banana leaf',(.095,.19,.035),.52)
stem=material('Banana stalk',(.19,.23,.07),.72)
def mesh(name,v,f,mat,uvs=None,smooth=False):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);me.materials.append(mat)
 uv=me.uv_layers.new()
 for p in me.polygons:
  p.use_smooth=smooth
  axis=max(range(3),key=lambda q:abs(p.normal[q]));a,b=[i for i in range(3) if i!=axis]
  for li in p.loop_indices:
   k=me.loops[li].vertex_index;co=me.vertices[k].co;uv.data[li].uv=uvs[k] if uvs else (co[a]*.45,co[b]*.45)
 return o
def box(name,loc,dim,mat,bevel=.035):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 if bevel:
  b=o.modifiers.new('Hand softened edges','BEVEL');b.width=bevel;b.segments=3;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o
def molding(name,z,profiles,mat,cx=0,cy=0):
 vs=[];fs=[]
 for w,d,h in profiles:vs.extend([(cx-w/2,cy-d/2,z+h),(cx+w/2,cy-d/2,z+h),(cx+w/2,cy+d/2,z+h),(cx-w/2,cy+d/2,z+h)])
 for j in range(len(profiles)-1):
  for i in range(4):fs.append((j*4+i,j*4+(i+1)%4,(j+1)*4+(i+1)%4,(j+1)*4+i))
 fs.extend([(3,2,1,0),tuple(range(len(vs)-4,len(vs)))])
 return mesh(name,vs,fs,mat)
def lathe(name,x,y,z,prof,mat,segments=24):
 v=[];f=[]
 for r,h in prof:
  v.extend([(x+r*cos(2*pi*i/segments),y+r*sin(2*pi*i/segments),z+h) for i in range(segments)])
 for j in range(len(prof)-1):
  for i in range(segments):f.append((j*segments+i,j*segments+(i+1)%segments,(j+1)*segments+(i+1)%segments,(j+1)*segments+i))
 return mesh(name,v,f,mat,smooth=True)
def trim(name,points,mat,r=.018):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=1;cu.bevel_depth=r;cu.bevel_resolution=2;sp=cu.splines.new('POLY');sp.points.add(len(points)-1)
 for p,c in zip(sp.points,points):p.co=(*c,1)
 o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o);o.data.materials.append(mat);return o
def cloth(name,fn,mat,nu=80,nv=48):
 v=[];f=[];uv=[]
 for j in range(nv+1):
  for i in range(nu+1):
   u=i/nu;t=j/nv;v.append(fn(u,t));uv.append((u,t))
 for j in range(nv):
  for i in range(nu):
   a=j*(nu+1)+i;f.append((a,a+1,a+nu+2,a+nu+1))
 return mesh(name,v,f,mat,uv,True)
# Granitic raised pavilion and a three-step procession.
molding('Adhisthana stone plinth',0,[(8.6,5.3,0),(8.6,5.3,.08),(8.36,5.05,.14),(8.36,5.05,.31),(8.6,5.25,.36),(8.6,5.25,.44)],stone)
for i in range(3):box('Monolithic approach step',(0,-2.68-i*.27,.36-i*.12),(5.8+.2*i,.42,.16),stone,.018)
box('Handloom wedding carpet',(0,-.6,.453),(4.7,3.7,.022),silk,.009)
# Stone takes the place of the gilded timber proscenium. The sanctuary
# reads as part of the temple, with a deep roof and stepped projecting cornice.
molding('Granite kapota and architrave',4.10,[(7.4,4.5,0),(7.55,4.65,.12),(7.55,4.65,.24),(7.83,4.94,.34),(8.10,5.1,.53),(8.18,5.22,.69),(8.18,5.22,.82)],stone)
box('Stone roof slab',(0,0,4.93),(8.16,5.17,.22),stone,.025)
for i in range(11):
 x=-3.42+i*.684
 box('Recessed stone corbel',(x,-2.27,4.25),(.35,.54,.37),stone,.045)
# Frames remain invisible behind runtime scan-derived carved pillars.
for x in [-3.24,3.24]:
 for y in [-1.62,1.62]:
  molding('Granite pier plinth',.44,[(1.0,1.0,0),(1.0,1.0,.11),(.83,.83,.17),(.77,.77,.26)],stone,x,y)
  molding('Granite pier abacus',3.94,[(.76,.76,0),(.95,.95,.09),(1.12,1.12,.22)],stone,x,y)
# Full-width backdrop, behind the ceremony only. Natural longitudinal pleats,
# pale gold with a deeply folded, modest asymmetrical swag.
cloth('Ivory pleated backdrop',lambda u,v:((u-.5)*6.30,1.89+.065*cos(u*54*pi)+.025*sin(u*99*pi),.48+3.63*v),ivory,120,54)
for sign in [-1,1]:
 def panel(u,v):
  tie=math.exp(-((v-.29)/.18)**2)
  return (sign*(3.13-(1.75-.88*tie)*u),1.66+.085*cos(u*16*pi+v*1.5),.5+3.55*v)
 cloth('Gold silk rear drape',panel,champagne,78,64)
 trim('Narrow zari hem',[panel(1,j/64) for j in range(65)],brass,.015)
# Broad-leaf banana plants: individually curved blades with taper and split
# tips, physically shaped midribs and clustered trunks, not sphere foliage.
for sign in [-1,1]:
 x=sign*3.90;y=-.57
 for n in range(3):
  xx=x+sign*.13*n;yy=y+.20*n;h=1.65+.29*n
  trim('Banana pseudostem',[(xx,yy,.03),(xx+.04,yy,h*.56),(xx+sign*.10,yy+.10,h)],stem,.043)
  for j in range(5):
   a=j*2.399+n*.8;L=1.03+.43*random.random();w=.21+.07*random.random()
   dx,dy=cos(a),sin(a)
   def blade(u,v):
    t=v;span=(u-.5)*2*w*sin(pi*t)**.72*(1-.16*sin(t*51)**8)
    dist=L*t;ht=h+.84*sin(pi*t*.80)-.13*t*t
    return (xx+sign*.10+dx*dist-dy*span,yy+.10+dy*dist+dx*span,ht-.27*abs(span))
   cloth('Banana leaf blade',blade,leaf,8,30)
   trim('Pale leaf midrib',[blade(.5,k/24) for k in range(25)],stem,.007)
# Two upholstered low ceremonial seats with shaped wood frames and cabriole feet.
for x in [-.86,.86]:
 y=.42
 box('Teak seat apron',(x,y,1.0),(1.59,1.13,.20),wood,.09)
 box('Silk seat cushion',(x,y,1.16),(1.46,1.02,.23),champagne,.105)
 for s in [-1,1]:
  for yy in [-.35,.37]:
   lathe('Turned furniture leg',x+s*.61,y+yy,.45,[(.075,0),(.11,.05),(.09,.13),(.055,.23),(.11,.37),(.13,.51)],wood,24)
  trim('Curved armrest',[(x+s*.72,y-.46+t*.95,1.35+.13*sin(pi*t)+.22*t) for t in [j/32 for j in range(33)]],wood,.075)
  lathe('Arm support',x+s*.72,y-.28,1.05,[(.06,0),(.085,.07),(.055,.27),(.075,.38)],brass)
 # Squared, softened upholstery with actual convex profile, not a spherical throne.
 def back(u,v):
  xx=(u-.5)*1.43;top=2.38+.15*cos(xx*pi/1.43)
  return (x+xx,y+.52-.075*sin(pi*u)*sin(pi*v),1.18+v*(top-1.18))
 cloth('Curved padded silk backrest',back,champagne,44,36)
 for edge in [0,1]:
  trim('Carved teak upright',[back(edge,j/32) for j in range(33)],wood,.075)
 crest=[back(j/64,1) for j in range(65)]
 trim('Carved teak crest',crest,wood,.095);trim('Inlaid brass crest',[(a,b-.075,c) for a,b,c in crest],brass,.018)
 for j in range(7):
  a=x-.55+j*.18
  trim('Floral crest engraving',[(a+.07*sin(2*pi*t),y+.42,2.35+.11*sin(pi*t)) for t in [i/24 for i in range(25)]],brass,.012)
# Export the complete architectural stage; flowers and scanned vilakku are integrated at runtime.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.62,.86,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
def area(name,loc,target,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Natural warm skylight',(-4,-7,8),(0,0,2),1400,6,(1,.82,.59));area('Soft bounced courtyard light',(4,-3,4),(0,0,2),600,5,(1,.69,.42));area('Mandapam ambient bounce',(0,1,4.1),(0,0,1),130,3,(1,.77,.48))
bpy.ops.object.camera_add(location=(-4.0,-10,2.3));scene.camera=bpy.context.object;scene.camera.rotation_euler=(Vector((0,0,2.6))-scene.camera.location).to_track_quat('-Z','Y').to_euler();scene.camera.data.lens=36
scene.render.resolution_x=780;scene.render.resolution_y=520;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.6
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'mandapam-master.blend'),compress=True)
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
 if o.type in ['MESH','CURVE']:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'mandapam.glb'),export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT')
scene.render.filepath=str(OUT/'mandapam-cycles.png');bpy.ops.render.render(write_still=True)
