"""Original architectural mandapam master; photographed CC0 stone and teak, tailored fabric.
Blender coordinates: front -Y, floor Z=0. No embedded third-party meshes."""
import bpy, math, pathlib, random
from array import array
from mathutils import Vector
from math import sin,cos,pi
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'assets/royal-stone';OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
random.seed(31)
kit_path=ROOT/'assets/reconstruction/heritage-kit.meshopt.glb'
bpy.ops.import_scene.gltf(filepath=str(kit_path))
kit_materials={m.name:m.copy() for m in bpy.data.materials if m.name in ('Weathered granite | PBR','Aged teak | scanned rough wood','Worn stone paving | PBR')}
for obj in list(bpy.context.scene.objects):bpy.data.objects.remove(obj,do_unlink=True)
def pbr_copy(name,source,tint=(1,1,1,1)):
 m=kit_materials[source].copy();m.name=name
 p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 base=p.inputs['Base Color']
 for link in list(base.links):
  node=link.from_node
  if node.type=='TEX_IMAGE' and node.image:
   old=node.image;im=old.copy();im.name=name+' | tinted albedo';pixels=array('f',[0.0])*(im.size[0]*im.size[1]*4);old.pixels.foreach_get(pixels)
   for i in range(0,len(pixels),4):
    pixels[i]*=tint[0];pixels[i+1]*=tint[1];pixels[i+2]*=tint[2]
   im.pixels.foreach_set(pixels);im.pack();node.image=im
  else:p.inputs['Base Color'].default_value=tint
 return m
def material(name,color,rough=.65,metal=0,image=None,sheen=0,grain=.045,imageTint=None):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 nd=m.node_tree.nodes;links=m.node_tree.links;p=nd['Principled BSDF'];p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Sheen Weight'].default_value=sheen
 if image:
  tex=nd.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(ROOT/'assets'/image),check_existing=True)
  if imageTint:
   old=tex.image;im=old.copy();im.name=name+' | dyed fabric albedo';pixels=array('f',[0.0])*(im.size[0]*im.size[1]*4);old.pixels.foreach_get(pixels)
   for i in range(0,len(pixels),4):
    pixels[i]*=imageTint[0];pixels[i+1]*=imageTint[1];pixels[i+2]*=imageTint[2]
   im.pixels.foreach_set(pixels);im.pack();tex.image=im
  else:tex.image.pack()
  links.new(tex.outputs['Color'],p.inputs['Base Color'])
 # Fine material relief keeps the glancing highlights grounded in real surface texture.
 noise=nd.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=145 if grain<.02 else 58;noise.inputs['Detail'].default_value=3.2;noise.inputs['Roughness'].default_value=.72
 bump=nd.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18 if grain>=.02 else .12;bump.inputs['Distance'].default_value=grain
 links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
 roughNode=nd.new('ShaderNodeMapRange');roughNode.inputs['From Min'].default_value=0;roughNode.inputs['From Max'].default_value=1;roughNode.inputs['To Min'].default_value=max(.12,rough-.14);roughNode.inputs['To Max'].default_value=min(1,rough+.12)
 links.new(noise.outputs['Fac'],roughNode.inputs['Value']);links.new(roughNode.outputs['Result'],p.inputs['Roughness'])
 if 'Subsurface Weight' in p.inputs and sheen>.25:p.inputs['Subsurface Weight'].default_value=.035
 return m
stone=pbr_copy('Weathered temple granite | Poly Haven PBR','Weathered granite | PBR',(.88,.82,.72,1))
floor=stone
wood=pbr_copy('Temple teak | scanned PBR','Aged teak | scanned rough wood',(.76,.48,.27,1))
brass=material('Hammered antique temple brass',(.62,.38,.13),.34,.82,grain=.008)
silk=material('Woven Kanchipuram crimson silk',(.24,.018,.035),.52,image='texture-silk.png',sheen=.72,grain=.003,imageTint=(.60,.20,.32))
velvet=material('Deep maroon silk velvet',(.12,.008,.020),.66,image='texture-silk.png',sheen=.72,grain=.004,imageTint=(.50,.15,.26))
champagne=velvet
stoneDark=pbr_copy('Deep honed granite | PBR','Weathered granite | PBR',(.36,.34,.30,1))
ivory=material('Natural jasmine petals',(.84,.77,.58),.62,sheen=.34,grain=.002)
leaf=material('Waxy banana foliage',(.095,.19,.035),.68,grain=.009)
stem=material('Banana pseudostem',(.19,.23,.07),.78,grain=.02)
marigold=material('Saffron marigold petals',(.82,.25,.025),.6,sheen=.28,grain=.002)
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
def floral_mesh(name,centres,mat,petals,petal_length):
 vs=[];fs=[]
 for x,y,z,r,phase in centres:
  layers=2 if petals<10 else 3
  for layer in range(layers):
   count=petals+layer*(2 if petals<10 else 4)
   length=r*petal_length*(1-.20*layer)
   for j in range(count):
    a=2*pi*j/count+phase+layer*.29;dx,dz=cos(a),sin(a);px,pz=-dz,dx
    start=len(vs)
    for k,t in enumerate([0,.22,.5,.78,1]):
     width=length*(.012+.27*sin(pi*t)**.72)
     for side in [-1,1]:
      cup=.014*sin(pi*t)+.010*side*side*sin(pi*t)
      vs.append((x+dx*length*t+px*width*side,y-cup,z+dz*length*t+pz*width*side))
    for k in range(4):
     q=start+k*2;fs.append((q,q+2,q+3,q+1))
 return mesh(name,vs,fs,mat,smooth=True)
# Granitic raised pavilion and a three-step procession.
molding('Adhisthana stone plinth',0,[(8.6,5.3,0),(8.6,5.3,.08),(8.36,5.05,.14),(8.36,5.05,.31),(8.6,5.25,.36),(8.6,5.25,.44)],stone)
box('Grounded temple court',(0,0,-.08),(40,44,.16),floor,.018)
for i in range(3):box('Monolithic approach step',(0,-2.68-i*.27,.36-i*.12),(5.8+.2*i,.42,.16),stone,.018)
box('Handloom wedding carpet',(0,-.6,.453),(4.7,3.7,.022),silk,.009)
for sign in [-1,1]:
 trim('Zari carpet selvedge',[(sign*2.22,-2.34,.468),(sign*2.22,1.14,.468)],brass,.012)
 trim('Zari carpet end band',[(-2.22,-.6+sign*1.74,.468),(2.22,-.6+sign*1.74,.468)],brass,.012)
for yKolam in [-1.72,-.60,.52]:
 trim('Hand embroidered kolam medallion',[(.24*(.68+.32*cos(8*pi*i/128))*cos(2*pi*i/128),yKolam+.24*(.68+.32*cos(8*pi*i/128))*sin(2*pi*i/128),.469) for i in range(129)],brass,.009)
 for side in [-1,1]:
  trim('Kolam center seed',[(side*.085*cos(2*pi*i/48),yKolam+.085*sin(2*pi*i/48),.469) for i in range(49)],ivory,.006)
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
# Tamil muhurtham toran: jasmine buds threaded with marigold and rose clusters.
top=[]
for i in range(81):
 u=i/80;x=-3.46+6.92*u;z=4.82-.48*4*u*(1-u);top.append((x,-2.67,z))
trim('Braided toran cord',top,stem,.014)
def flower_centres(points,spacing,scale):
 out=[]
 for i,(x,y,z) in enumerate(points):
  if i%spacing==0:out.append((x,y,z,scale,.37*i))
 return out
jas=[];orange=[];redbuds=[]
for pts,spacing,size in [(top,2,.060)]:
 for i in range(0,len(pts),spacing):
  x,y,z=pts[i];spot=(x,y-.025,z,size,.37*i)
  (jas if i%4 else orange).append(spot)
archPath=[]
for i in range(69):
 t=pi*(.11+.78*i/68);archPath.append((2.14*cos(t),1.43,2.81+.91*sin(t)))
trim('Jasmine and kanakambaram arch thread',archPath,stem,.012)
for i,(x,y,z) in enumerate(archPath):
 spot=(x,y-.035,z,.054,.51*i)
 (orange if i%3==0 else jas).append(spot)
for sign in [-1,1]:
 drop=[]
 for i in range(35):
  t=i/34;x=sign*(3.36+.06*sin(t*pi*2));y=-2.67;z=4.72-2.38*t;drop.append((x,y,z))
 trim('Falling jasmine strand',drop,stem,.012)
 for i,(x,y,z) in enumerate(drop):
  spot=(x,y-.025,z,.052,.67*i)
  (jas if i%4 else orange).append(spot)
floral_mesh('Hand strung jasmine blossoms',jas,ivory,6,.83)
floral_mesh('Kanakambaram marigold clusters',orange,marigold,18,.72)
# Broad-leaf banana plants: individually curved blades with taper and split
# tips, physically shaped midribs and clustered trunks, not sphere foliage.
for sign in [-1,1]:
 x=sign*3.88;y=-.62
 for n in range(4):
  xx=x+sign*.14*n;yy=y+.18*n;h=1.55+.31*n
  trim('Banana pseudostem',[(xx,yy,.03),(xx+.04,yy,h*.56),(xx+sign*.10,yy+.10,h)],stem,.043)
  for j in range(7):
   a=j*2.399+n*.8;L=1.0+.58*random.random();w=.19+.10*random.random()
   dx,dy=cos(a),sin(a)
   def blade(u,v):
    t=v;span=(u-.5)*2*w*sin(pi*t)**.72*(1-.22*sin(t*49)**10)
    dist=L*t;ht=h+.92*sin(pi*t*.80)-.18*t*t
    return (xx+sign*.10+dx*dist-dy*span,yy+.10+dy*dist+dx*span,ht-.29*abs(span)+.035*sin(3*pi*t))
   cloth('Banana leaf blade',blade,leaf,10,34)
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
 z=2.50+.65*cos(x*pi/2.92)+.24*cos(x*pi*2/2.92)
 return (x,y+.54-.11*sin(pi*u)*sin(pi*v),1.1+v*(z-1.1))
cloth('Padded curved ceremonial back',back,velvet,64,44)
for edge in [0,1]:
 trim('Carved teak throne stile',[back(edge,j/40) for j in range(41)],wood,.135)
crest=[back(j/84,1) for j in range(85)]
trim('Sculpted teak throne crest',crest,wood,.17)
trim('Hammered gold throne fillet',[(a,b-.13,c) for a,b,c in crest],brass,.027)
# A raised crown crest and turned gold finials give the divan a royal silhouette.
crown=[(-1.48,y+.34,2.82),(-1.27,y+.34,3.05),(-.96,y+.34,3.00),(-.69,y+.34,3.30),(-.37,y+.34,3.23),(0,y+.34,3.76),(.37,y+.34,3.23),(.69,y+.34,3.30),(.96,y+.34,3.00),(1.27,y+.34,3.05),(1.48,y+.34,2.82)]
trim('Carved teak royal crown',crown,wood,.12)
trim('Gold inlay on royal crown',[(x,yc-.08,z-.09) for x,yc,z in crown],brass,.024)
for x,z,r in [(0,3.28,1.20),(-.69,3.23,.82),(.69,3.23,.82),(-1.27,3.02,.62),(1.27,3.02,.62)]:
 lathe('Turned gilded throne finial',x,y+.34,z,[(.025,0),(.085,.07),(.06,.14),(.105,.22),(.07,.29),(.04,.38),(0,.49)],brass,24)
 trim('Crown flower relief',[(x+r*.17*cos(2*pi*j/64),y+.30,z-.15+r*.17*sin(2*pi*j/64)) for j in range(65)],brass,.013)
for j in range(8):
 a=j*pi/4;trim('Throne back lotus ray',[(.12*cos(a),y+.39,2.66+.12*sin(a)),(.30*cos(a),y+.37,2.66+.30*sin(a))],brass,.021)
trim('Throne back lotus medallion',[(.14*cos(2*pi*j/96),y+.35,2.66+.14*sin(2*pi*j/96)) for j in range(97)],brass,.026)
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
for sign in [-1,1]:
 offering=[];jasmineOffering=[]
 for i in range(9):
  a=i*2.399;spot=(sign*2.38+.15*cos(a),-1.44+.14*sin(a),1.16+.02*sin(i*3),.075,.23*i)
  (jasmineOffering if i%3==0 else offering).append(spot)
 floral_mesh('Kanakambaram ritual offering',offering,marigold,12,.58)
 floral_mesh('Jasmine ritual offering',jasmineOffering,ivory,6,.62)
# Blue-hour Cycles review scene with a warm broad key and cool skylight fill.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.use_denoising=True
scene.cycles.max_bounces=10;scene.cycles.diffuse_bounces=5;scene.cycles.glossy_bounces=5
cyclesPreferences=bpy.context.preferences.addons['cycles'].preferences
cyclesPreferences.compute_device_type='METAL';cyclesPreferences.get_devices()
metalDevices=[device for device in cyclesPreferences.devices if device.type=='METAL']
if metalDevices:
 for device in cyclesPreferences.devices:device.use=device.type=='METAL'
 scene.cycles.device='GPU';print('Royal mandapam Cycles device:',[(d.name,d.type,d.use) for d in cyclesPreferences.devices],flush=True)
else:
 scene.cycles.device='CPU';print('No Apple Metal device; using Blender CPU fallback',flush=True)
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.12,.17,.26,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.34
def area(name,loc,target,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Warm softbox through the colonnade',(-5.8,-5.5,9.2),(0,0,2.25),2250,5.2,(1,.72,.47))
area('Cool skylight fill',(5.0,-1.0,6.2),(0,0,2.0),960,6.0,(.53,.68,1.0))
area('Amber silk and granite rim',(0,4.4,7.6),(0,.1,2.2),1550,3.6,(1,.47,.20))
area('Top silk wash',(0,-.1,8),(0,.7,2.5),550,4.0,(1,.87,.66))
area('Focused ceremonial silk key',(0,-4.8,6.4),(0,1.15,2.05),820,3.0,(1,.66,.40))
area('Gentle divan bounce',(-.8,-4.0,2.6),(0,.5,1.65),320,2.8,(1,.82,.61))
# Render-only scanned vilakku and wick fire match the four positions in scene.ts.
beforeImport=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/reconstruction/heritage-kit.meshopt.glb'))
added=[o for o in bpy.data.objects if o not in beforeImport]
lampRoot=next(o for o in added if o.name=='Lamp' and o.type=='EMPTY')
lampMesh=next(o for o in added if o.parent==lampRoot and o.type=='MESH')
matrix=lampMesh.matrix_world.copy();lampMesh.parent=None;lampMesh.matrix_world=matrix
bpy.context.view_layer.objects.active=lampMesh;lampMesh.select_set(True);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);lampMesh.select_set(False)
for obj in added:
 if obj!=lampMesh:bpy.data.objects.remove(obj,do_unlink=True)
renderOnly={lampMesh};lampMesh['renderOnly']=True;lampMesh.hide_render=True;lampMesh.name='RENDER ONLY scanned brass vilakku'
beforeImport=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/royal-lighting/pillar-lit.meshopt.glb'))
added=[o for o in bpy.data.objects if o not in beforeImport]
pillarRoot=next(o for o in added if o.name=='PillarLit' and o.type=='EMPTY')
pillarMesh=next(o for o in added if o.parent==pillarRoot and o.type=='MESH')
matrix=pillarMesh.matrix_world.copy();pillarMesh.parent=None;pillarMesh.matrix_world=matrix
bpy.context.view_layer.objects.active=pillarMesh;pillarMesh.select_set(True);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);pillarMesh.select_set(False)
for obj in added:
 if obj!=pillarMesh:bpy.data.objects.remove(obj,do_unlink=True)
pillarMesh['renderOnly']=True;pillarMesh.hide_render=True;pillarMesh.name='RENDER ONLY scanned granite mandapam pillar'
for x in [-3.24,3.24]:
 for runtimeZ in [-1.62,1.62]:
  q=pillarMesh.copy();q.data=pillarMesh.data;bpy.context.collection.objects.link(q);q.name='Scanned granite mandapam pillar';q.hide_render=False;q.location=(x,-runtimeZ,.68);q.scale=(1.40,1.30,.89);q.rotation_euler.z=pi if runtimeZ<0 else 0;q['renderOnly']=True;renderOnly.add(q)
flame=bpy.data.materials.new('Oil flame | warm radiance');flame.use_nodes=True
nodes=flame.node_tree.nodes;links=flame.node_tree.links;nodes.clear();em=nodes.new('ShaderNodeEmission');em.inputs['Color'].default_value=(1.0,.31,.055,1);em.inputs['Strength'].default_value=8;outNode=nodes.new('ShaderNodeOutputMaterial');links.new(em.outputs[0],outNode.inputs['Surface'])
for x,y,z,scale in [(-3.45,-2.15,.44,1.12),(3.45,-2.15,.44,1.12),(-4.06,-1.0,.44,.85),(4.06,-1.0,.44,.85)]:
 q=lampMesh.copy();q.data=lampMesh.data;bpy.context.collection.objects.link(q);q.location=(x,y,z);q.scale=(scale,scale,scale);q.hide_render=False;q['renderOnly']=True;renderOnly.add(q)
 bowl=z+.79*scale
 for wick in range(5):
  a=wick*2*pi/5;xx=x+cos(a)*.17*scale;yy=y+sin(a)*.17*scale
  bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1,location=(xx,yy,bowl+.085*scale));f=bpy.context.object;f.name='RENDER ONLY lit wick';f.scale=(.025*scale,.025*scale,.083*scale);f.data.materials.append(flame);f['renderOnly']=True;renderOnly.add(f)
 lightData=bpy.data.lights.new('Vilakku pool of warm fire','POINT');lightData.energy=45*scale;lightData.color=(1,.42,.16);lightData.shadow_soft_size=.28*scale
 fire=bpy.data.objects.new('Vilakku bounce source',lightData);bpy.context.collection.objects.link(fire);fire.location=(x,y,bowl+.09*scale)
bpy.ops.object.camera_add(location=(0,-12.8,3.65));cam=bpy.context.object;scene.camera=cam;cam.rotation_euler=(Vector((0,0,2.15))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=41
scene.render.resolution_x=960;scene.render.resolution_y=1120;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.12
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'mandapam-master.blend'),compress=True)
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
 if o.type in ['MESH','CURVE'] and not o.get('renderOnly',False):o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'mandapam.glb'),export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT')
scene.render.filepath=str(OUT/'mandapam-cycles.png');bpy.ops.render.render(write_still=True)
