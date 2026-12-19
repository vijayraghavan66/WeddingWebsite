"""Original architectural mandapam master; photographed CC0 stone and teak, tailored fabric.
Blender coordinates: front -Y, floor Z=0. No embedded third-party meshes."""
import bpy, math, pathlib, random
from mathutils import Vector
from math import sin,cos,pi
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'assets/royal-stage';OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
random.seed(31)
def material(name,color,rough=.65,metal=0,image=None,sheen=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Sheen Weight'].default_value=sheen
 if image:
  tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(ROOT/'assets'/image),check_existing=True);tex.image.pack();m.node_tree.links.new(tex.outputs['Color'],p.inputs['Base Color'])
 return m
stone=material('Weathered granite',(.4,.33,.24),.84,image='texture-stone.png')
wood=material('Antique polished teak',(.2,.085,.037),.46,image='texture-rosewood.png')
brass=material('Brushed antique gold',(.62,.38,.13),.37,.78)
silk=material('Crimson Kanchipuram silk',(.43,.035,.065),.38,sheen=.7)
champagne=material('Champagne silk upholstery',(.68,.48,.25),.48,sheen=.65)
ivory=material('Warm ivory silk',(.77,.63,.42),.49,sheen=.5)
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
# Front and rear ceiling cornice: genuine profiled mouldings and separate carved medallions.
molding('Deep teak architrave',4.42,[(7.7,4.7,0),(7.85,4.85,.07),(7.85,4.85,.17),(7.55,4.55,.23),(7.55,4.55,.45),(8.02,4.95,.52),(8.19,5.12,.65),(8.19,5.12,.76)],wood)
for z in [4.51,4.69,4.91,5.11]:
 molding('Chased gold cornice',z,[(7.91,4.91,0),(8.06,5.06,.025),(7.91,4.91,.055)],brass)
# Recess the ceiling and leave open front elevation. Rear silk wall reflects gold sunlight.
box('Interior ceiling',(0,0,4.62),(7.4,4.4,.12),wood)
for x in [-3.28,3.28]:
 for y in [-1.65,1.65]:
  molding('Column pedestal',.44,[(.92,.92,0),(.92,.92,.09),(.77,.77,.16),(.69,.69,.24)],wood,x,y)
  lathe('Turned rosewood shaft',x,y,.68,[(.34,0),(.37,.08),(.27,.16),(.25,.29),(.24,2.64),(.30,2.8),(.35,2.91),(.26,3.05),(.44,3.19),(.47,3.44)],wood)
  for z,r in [( .76,.37),(1.02,.28),(3.48,.29),(3.76,.35),(4.05,.43)]:
   lathe('Brass collar',x,y,z,[(r-.025,0),(r,.025),(r,.06),(r-.025,.08)],brass)
# Dense scalloped brass ornament, hand-carved leaf profiles on front rail.
for i in range(23):
 x=-3.5+i*7/22;y=-2.49;z=4.79
 for side in [-1,1]:
  trim('Leaf scroll',[(x+side*.14*sin(pi*t),y-.012,z-.13+.26*t) for t in [j/16 for j in range(17)]],brass,.015)
 trim('Central vein',[(x,y-.028,z-.12),(x,y-.032,z+.12)],brass,.012)
# Silk backdrop with fine longitudinal pleats and warm textile side curtains.
cloth('Ivory pleated backdrop',lambda u,v:((u-.5)*6.25,1.92+.085*cos(u*40*pi)+.025*sin(u*91*pi),.52+4.0*v),ivory,100,40)
for s in [-1,1]:
 def panel(u,v):
  tie=math.exp(-((v-.38)/.19)**2);width=1.75-.93*tie
  return (s*(3.35-width*u+.23*tie),-1.91+.105*cos(u*14*pi+v*1.8)+.045*sin(u*28*pi),.49+3.98*v)
 cloth('Tied crimson silk jamb curtain',panel,silk,76,64)
 for edge in [0,1]:
  trim('Zari edging',[panel(edge,j/64) for j in range(65)],brass,.025)
 trim('Curtain tieback',[panel(j/48,.38) for j in range(49)],brass,.035)
for i in range(3):
 x0=-3.65+i*2.43
 def swag(u,v):
  return (x0+2.43*u,-2.12+.12*cos(v*11*pi+u*2),4.48-v*(.16+.65*sin(pi*u)**.75))
 cloth('Draped handwoven silk valance',swag,silk,64,25)
 trim('Valance gold hem',[swag(j/64,1) for j in range(65)],brass,.023)
# Two upholstered low ceremonial seats with shaped wood frames and cabriole feet.
for x in [-.94,.94]:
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
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=28;scene.cycles.use_denoising=False
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.62,.86,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
def area(name,loc,target,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Natural warm skylight',(-4,-7,8),(0,0,2),1400,6,(1,.82,.59));area('Soft bounced courtyard light',(4,-3,4),(0,0,2),600,5,(1,.69,.42));area('Mandapam ambient bounce',(0,1,4.1),(0,0,1),130,3,(1,.77,.48))
bpy.ops.object.camera_add(location=(.0,-10,2.65));scene.camera=bpy.context.object;scene.camera.rotation_euler=(Vector((0,0,2.6))-scene.camera.location).to_track_quat('-Z','Y').to_euler();scene.camera.data.lens=37
scene.render.resolution_x=900;scene.render.resolution_y=650;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.6
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'mandapam-master.blend'),compress=True)
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
 if o.type in ['MESH','CURVE']:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'mandapam.glb'),export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT')
scene.render.filepath=str(OUT/'mandapam-cycles.png');bpy.ops.render.render(write_still=True)
