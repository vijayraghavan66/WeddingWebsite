"""Original architectural mandapam master; photographed CC0 stone and teak, tailored fabric.
Blender coordinates: front -Y, floor Z=0. No embedded third-party meshes."""
import bpy, math, pathlib, random
from mathutils import Vector
from math import sin,cos,pi
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'assets/royal-stone';OUT.mkdir(exist_ok=True)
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
champagne=material('Deep maroon woven silk upholstery',(.22,.028,.037),.55,image='texture-silk.png',sheen=.6)
velvet=material('Maroon velvet upholstery',(.24,.025,.038),.55,sheen=.6)
stoneDark=material('Shadowed honed granite',(.25,.23,.20),.72,image='texture-stone.png')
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
# Architectural rear wall rather than an unanchored white sheet. A carved
# teak mandapam screen stands inside the granite pavilion.
box('Rear masonry screen',(0,2.18,2.28),(6.72,.26,3.71),stoneDark,.024)
for z in [.65,1.13,3.82,4.02]:box('Rear carved horizontal band',(0,1.99,z),(6.82,.22,.13),stone,.025)
for x in [-3.08,-2.02,2.02,3.08]:
 box('Teak carved upright',(x,1.91,2.23),(.20,.27,3.08),wood,.033)
 for z in [.78,3.7]:box('Gilded pilaster collar',(x,1.73,z),(.32,.14,.14),brass,.02)
# Rich red silk behind the seating is framed by an actual sculpted arch.
cloth('Inset maroon silk tapestry',lambda u,v:((u-.5)*3.82,1.89+.034*cos(u*42*pi),.6+3.1*v),velvet,96,44)
for x in [-1.94,1.94]:
 box('Carved vertical frame',(x,1.63,1.97),(.23,.24,2.75),wood,.045)
 trim('Gold fillet',[(x,1.48,.74),(x,1.48,3.25)],brass,.022)
# Layered scalloped wooden arch with petal reliefs and narrow gold inlay.
def arch(t,rad):return (rad*cos(t),1.60,2.81+.81*sin(t))
for r,thick,mat in [(2.08,.15,wood),(1.98,.036,brass),(1.87,.068,wood),(1.81,.022,brass)]:
 trim('Hand carved scalloped torana',[arch(pi*i/88,r) for i in range(89)],mat,thick)
for i in range(23):
 t=pi*i/22;x,y,z=arch(t,2.03)
 # Stylized eight-petal bosses carved flush into the arch, not floating.
 for k in range(6):
  a=k*pi/3
  trim('Repoussé leaf motif',[(x+.065*cos(a-.3),1.425,z+.065*sin(a-.3)),(x+.107*cos(a),1.413,z+.107*sin(a)),(x+.065*cos(a+.3),1.425,z+.065*sin(a+.3))],brass,.009)
# Rich side panels with carved vertical timber grids; visual depth remains.
for sign in [-1,1]:
 for j in range(3):
  x=sign*(2.16+.28*j)
  box('Jali panel upright',(x,1.68,2.25),(.064,.16,2.8),wood,.012)
 for j in range(6):
  z=.92+j*.48
  box('Jali panel rail',(sign*2.57,1.70,z),(.96,.17,.070),wood,.01)
 for j in range(5):
  z=1.15+j*.48
  trim('Antique brass diamond',[ (sign*2.57+.11*cos(a*pi/2),1.60,z+.11*sin(a*pi/2)) for a in range(5)],brass,.012)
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
# Low carved ceremonial divan, a single royal paired seat. Feet, armrest,
# upholstered cushions and a high curved crest are all substantial 3D objects.
y=.13
box('Teak divan plinth',(0,y,.72),(3.15,1.26,.30),wood,.075)
box('Burgundy silk seat',(0,y,.96),(2.87,1.08,.28),velvet,.13)
for x in [-1.27,0,1.27]:
 for yy in [-.40,.40]:
  lathe('Turned teak foot',x,y+yy,.44,[(.085,0),(.13,.055),(.11,.12),(.078,.18),(.13,.26),(.15,.31)],wood,32)
for x in [-1.46,1.46]:
 for yy in [-.43,.38]:
  lathe('Carved arm support',x,y+yy,.86,[(.08,0),(.11,.09),(.07,.18),(.09,.39),(.115,.47)],wood,32)
 trim('Scrolled teak arm',[(x,y-.49+t*.98,1.32+.19*sin(pi*t)+.17*t) for t in [j/48 for j in range(49)]],wood,.095)
 trim('Gold inlay on arm',[(x,y-.49+t*.98,1.41+.19*sin(pi*t)+.17*t) for t in [j/48 for j in range(49)]],brass,.014)
def back(u,v):
 x=(u-.5)*2.92
 z=1.95+.39*cos(x*pi/2.92)+.13*cos(x*pi*2/2.92)
 return (x,y+.54-.11*sin(pi*u)*sin(pi*v),1.1+v*(z-1.1))
cloth('Padded curved ceremonial back',back,velvet,64,44)
for edge in [0,1]:
 trim('Carved side stile',[back(edge,j/32) for j in range(33)],wood,.105)
crest=[back(j/84,1) for j in range(85)]
trim('Sculpted teak crest',crest,wood,.13)
trim('Fine hammered gold crest',[(a,b-.11,c) for a,b,c in crest],brass,.024)
for i in range(13):
 x=(i-6)*.205;z=2.08+.26*cos(x*pi/2.92)
 trim('Carved crest leaf',[(x-.055, y+.41,z-.035),(x,y+.39,z+.055),(x+.055,y+.41,z-.035)],brass,.016)
# Upholstered two-place bolsters and seam inset, with raised golden piping.
for x in [-.72,.72]:
 box('Separate silk cushion',(x,y-.02,1.08),(1.28,.96,.22),champagne,.10)
 trim('Gold cushion piping',[(x-.58,y-.46,1.15),(x+.58,y-.46,1.15)],brass,.012)
# Front apron carved floral medallions, protected behind stone step.
for i in range(13):
 x=(i-6)*.23
 trim('Gold lotus apron carving',[(x+.09*cos(t*pi/12),y-.64,.72+.05*sin(t*pi/12)) for t in range(13)],brass,.012)
# Ceremony platform: solid brass ritual vessels and low wooden offering stands.
for sign in [-1,1]:
 x=sign*2.38
 box('Carved offering chowki',(x,-1.15,.63),(.79,.69,.34),wood,.04)
 lathe('Brass offering plate',x,-1.15,.82,[(0,0),(.21,0),(.25,.035),(.24,.06),(.04,.025),(0,.022)],brass,48)
 lathe('Purna kumbham brass pot',x,-1.15,.89,[(.11,0),(.17,.035),(.20,.14),(.16,.26),(.10,.30),(.13,.34),(.1,.36)],brass,36)
# Export the complete architectural stage; flowers and scanned vilakku are integrated at runtime.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.62,.86,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
def area(name,loc,target,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Natural warm skylight',(-4,-7,8),(0,0,2),1400,6,(1,.82,.59));area('Soft bounced courtyard light',(4,-3,4),(0,0,2),600,5,(1,.69,.42));area('Mandapam ambient bounce',(0,1,4.1),(0,0,1),130,3,(1,.77,.48))
bpy.ops.object.camera_add(location=(-4.0,-10,2.3));scene.camera=bpy.context.object;scene.camera.rotation_euler=(Vector((0,0,2.6))-scene.camera.location).to_track_quat('-Z','Y').to_euler();scene.camera.data.lens=36
scene.render.resolution_x=780;scene.render.resolution_y=520;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.25
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'mandapam-master.blend'),compress=True)
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
 if o.type in ['MESH','CURVE']:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'mandapam.glb'),export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT')
scene.render.filepath=str(OUT/'mandapam-cycles.png');bpy.ops.render.render(write_still=True)
