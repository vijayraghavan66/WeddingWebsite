"""Cycles preview of actual pavilion and heritage meshes with lotus tank.
Run after reconstruct.py and prune_pavilion.py. This is a reference stage,
not a recreation of the interactive renderer's complete composite."""
import bpy, math, random, pathlib, sys
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parents[1]
out=root/'assets/reconstruction'
pavilion=pathlib.Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(pavilion))
previous=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(out/'heritage-kit.glb'))
kit={o.name:o for o in bpy.data.objects if o not in previous and o.type=='MESH'}
for o in kit.values():o.hide_render=True
def clone(name,pos,scale=(1,1,1)):
    base=kit[name];o=base.copy();o.data=base.data;bpy.context.collection.objects.link(o);o.parent=None;o.location=pos;o.scale=scale;o.hide_render=False;return o
for s in [-1,1]:
    clone('Pillar',(s*3.28,-1.65,0),(1,1,1.18))
    clone('Lamp',(s*4.18,-2.15,0))
def mat(name,color,roughness,metallic=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=roughness;p.inputs['Metallic'].default_value=metallic;return m
def block(name,loc,scale,material):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=scale;o.data.materials.append(material);return o
stone=kit['Paving'].data.materials[0]
block('Courtyard foundation',(0,-4,-.25),(16,17,.42),stone)
pool=mat('Still lotus water',(.018,.075,.055),.16)
p=pool.node_tree.nodes.get('Principled BSDF');p.inputs['IOR'].default_value=1.333;p.inputs['Transmission Weight'].default_value=.36
nodes=pool.node_tree.nodes;links=pool.node_tree.links
noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=6;noise.inputs['Detail'].default_value=2;noise.inputs['Roughness'].default_value=.45
bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.22;bump.inputs['Distance'].default_value=.055;links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
block('Tank water',(0,-6.1,.012),(7.6,6.4,.04),pool)
for s in [-1,1]:block('Coping',(s*3.95,-6.1,.15),(.35,7,.3),stone)
block('Coping near',(0,-9.5,.15),(8.2,.35,.3),stone)
block('Coping far',(0,-2.7,.15),(8.2,.35,.3),stone)
leaf=mat('Lotus leaves',(.055,.14,.028),.42)
random.seed(32)
for s in [-1,1]:
    for i in range(7):
        x=s*(2.45+random.uniform(-.5,.5));y=-3.6-i*.8;z=.085
        bpy.ops.mesh.primitive_circle_add(vertices=32,radius=.37+random.uniform(-.07,.06),fill_type='NGON',location=(x,y,z))
        o=bpy.context.object;o.data.materials.append(leaf);o.rotation_euler.z=random.random()*6.28
        clone('Lotus',(x,y,z+.015),(.29,.29,.29))
def look(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-13.5,4.4));camera=bpy.context.object;camera.data.lens=39;look(camera,(0,0,2.4))
scene=bpy.context.scene;scene.camera=camera;scene.render.engine='CYCLES';scene.cycles.samples=28;scene.cycles.use_denoising=False
scene.world.color=(.12,.14,.19)
for loc,energy,col,size in [((-5,-5,8),2200,(1,.72,.48),5),((5,-3,6),1500,(.64,.76,1),4),((0,3,7),2600,(1,.54,.24),4)]:
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=energy;o.data.color=col;o.data.size=size;look(o,(0,0,2))
scene.render.resolution_x=800;scene.render.resolution_y=600;scene.render.resolution_percentage=100
scene.render.filepath=str(out/'mandapam-cycles.png')
bpy.ops.render.render(write_still=True)
