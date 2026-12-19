"""Original sculpted botanical geometry with tapered cupped petals and leaf veins.
Blender source is repeatable. Runtime meshes are selected from denser masters.
"""
import bpy,math,random,pathlib
from mathutils import Vector
from math import pi,sin,cos
root=pathlib.Path(__file__).resolve().parents[1];out=root/'assets/visual-master';random.seed(11)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,rough,subsurface):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=rough;p.inputs['Subsurface Weight'].default_value=subsurface
 n=m.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Petal colour';m.node_tree.links.new(n.outputs['Color'],p.inputs['Base Color']);return m
ivory=mat('Jasmine ivory with translucent petal edges',.62,.18)
rose=mat('Lotus petals with rose-tip pigmentation',.53,.22)
leafmat=mat('Lotus leaf waxy cuticle',.48,.04)
def mesh(name,vs,faces,colors,m):
 me=bpy.data.meshes.new(name);me.from_pydata(vs,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);me.materials.append(m)
 c=me.color_attributes.new(name='Petal colour',type='FLOAT_COLOR',domain='POINT')
 for i,v in enumerate(colors):c.data[i].color=(*v,1)
 for p in me.polygons:p.use_smooth=True
 return o
def blossom(name,layers,res,across,lotus):
 vs=[];faces=[];colors=[]
 for layer in range(layers):
  n=(7+layer*3) if lotus else 5
  radius=(.45+.27*layer) if lotus else 1.
  height=(.78-.13*layer) if lotus else .19
  for j in range(n):
   a=j*2*pi/n+layer*.43+.06*sin(j*17);base=len(vs);length=radius*(1+.075*sin(j*3.9+layer))
   for i in range(res+1):
    t=i/res;r=.035+length*t
    # tapered elliptical petal (tips close, not square), cupped sides, gentle midrib.
    width=length*(.024+.32*sin(pi*t)**(.80 if lotus else .56))
    for k in range(across+1):
     u=2*k/across-1;x=width*u
     z=(height*sin(t*pi*.64)+.08*t) if lotus else (.08+.13*sin(pi*t)-.045*t)
     z+=.11*length*u*u*sin(pi*t)+.014*sin(3*pi*t+j)*u
     vs.append((r*cos(a)-x*sin(a),r*sin(a)+x*cos(a),z))
     if lotus:
      f=t**1.45;colors.append((.9,.55*(1-f)+.105*f,.64*(1-f)+.21*f))
     else:colors.append((.95,.87+.07*t,.70+.21*t))
   for i in range(res):
    for k in range(across):
     q=base+i*(across+1)+k;faces.append((q,q+1,q+across+2,q+across+1))
 return mesh(name,vs,faces,colors,rose if lotus else ivory)
def lotus_leaf(name,rings,segments):
 vs=[(0,0,.02)];colors=[(.08,.18,.045)];faces=[]
 for i in range(1,rings+1):
  t=i/rings
  for j in range(segments):
   a=j*2*pi/(segments-1)+.13
   r=t*(.98+.05*cos(9*a)+.025*sin(17*a));vein=cos(a*12)**10
   z=.05*t*t+.027*sin(6*a)*t*t+.006*vein*(1-t)
   vs.append((r*cos(a),r*sin(a),z));colors.append((.055+.025*vein,.19+.06*vein,.05+.024*vein))
 for j in range(segments-1):faces.append((0,j+1,j+2))
 for i in range(rings-1):
  for j in range(segments-1):
   k=1+i*segments+j;faces.append((k,k+1,k+segments+1,k+segments))
 return mesh(name,vs,faces,colors,leafmat)
masterj=blossom('Jasmine_Master',1,32,16,False);masterl=blossom('Lotus_Master',3,32,16,True);masterleaf=lotus_leaf('LotusLeaf_Master',25,128)
for o in [masterj,masterl,masterleaf]:o.hide_render=True;o.hide_set(True)
j=blossom('Jasmine',1,7,3,False);l=blossom('Lotus',3,14,6,True);leaf=lotus_leaf('LotusLeaf',6,32)
for o in [j,l,leaf]:o.data.calc_loop_triangles();print('BOTANICAL',o.name,len(o.data.loop_triangles))
bpy.ops.object.select_all(action='DESELECT')
for o in [j,l,leaf]:o.select_set(True)
bpy.context.view_layer.objects.active=l
bpy.ops.export_scene.gltf(filepath=str(out/'botanical-kit.glb'),export_format='GLB',use_selection=True,export_all_vertex_colors=True)
j.location=(-1.35,0,0);l.location=(.9,0,0);leaf.location=(.9,0,-.075);leaf.scale=(1.35,1.35,1.35)
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False;scene.world.color=(.15,.17,.20)
bpy.ops.object.camera_add(location=(0,-5.6,4.3));cam=bpy.context.object;cam.data.lens=52;look(cam,(0,0,.1));scene.camera=cam
for loc,power,col,size in [((-3,-3,4),660,(1,.88,.72),3),((3,-2,3),380,(.72,.85,1),2)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.size=size;look(o,(0,0,0))
scene.render.resolution_x=900;scene.render.resolution_y=520;scene.render.resolution_percentage=100
bpy.ops.wm.save_as_mainfile(filepath=str(out/'botanical-master.blend'),compress=True);scene.render.filepath=str(out/'botanical-cycles.png');bpy.ops.render.render(write_still=True)
