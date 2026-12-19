"""Cycles-baked static diffuse lamp illumination, contact AO and reusable stone pillar lightmap.
Coordinates mirror the runtime's processional aisle and courtyard. This is a bake
proxy for the complete environment, not an exact architectural lightmap of every mesh.
Usage: blender -b -t 6 --python blender/bake_royal_lighting.py
"""
import bpy, math, pathlib, numpy as np
from mathutils import Vector
ROOT=pathlib.Path(__file__).resolve().parents[1]; OUT=ROOT/'assets/royal-stone'; OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.cycles.max_bounces=7;scene.cycles.diffuse_bounces=4;scene.cycles.glossy_bounces=3
cyclesPreferences=bpy.context.preferences.addons['cycles'].preferences
cyclesPreferences.compute_device_type='METAL';cyclesPreferences.get_devices()
metalDevices=[device for device in cyclesPreferences.devices if device.type=='METAL']
if metalDevices:
 for device in cyclesPreferences.devices:device.use=device.type=='METAL'
 scene.cycles.device='GPU';print('Vilakku GI bake device:',[(d.name,d.type,d.use) for d in cyclesPreferences.devices],flush=True)
else:
 scene.cycles.device='CPU';print('No Apple Metal device; using Blender CPU fallback',flush=True)
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.20,.29,.45,1)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.08
def select(o):
    bpy.ops.object.select_all(action='DESELECT');o.hide_set(False);o.select_set(True);bpy.context.view_layer.objects.active=o
def apply(o):
    m=o.matrix_world.copy();o.parent=None;o.matrix_world=m;select(o);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def mat(name,c,rough=.8,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
stone=mat('Granite proxy',(.29,.25,.20));crimson=mat('Crimson silk runner',(.24,.018,.026),.77);brass=mat('Antique brass',(.45,.30,.115),.32,.85)
def world(x,y,z): return (x,-z,y)
def cube(name,x,y,z,w,h,d,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=world(x,y,z));o=bpy.context.object;o.name=name;o.dimensions=(w,d,h);o.data.materials.append(m);return o
def point(name,x,y,z,power,radius):
    bpy.ops.object.light_add(type='POINT',location=world(x,y,z));o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=(1,.57,.27);o.data.shadow_soft_size=radius
    return o
def cylinder(name,x,y,z,r,depth,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=r,depth=depth,location=world(x,y,z));o=bpy.context.object;o.name=name;o.data.materials.append(m);return o
# Import ordinary GLB for the actual scanned assets. Reproducible from reconstruct.py.
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/reconstruction/heritage-kit.meshopt.glb'))
bpy.context.view_layer.update()
kit={}
for o in list(bpy.context.scene.objects):
    if o.type=='MESH':
        name=o.parent.name if o.parent else o.name
        apply(o);kit[name]=o
pillar=kit['Pillar'];lamp=kit['Lamp']
for o in kit.values():o.hide_render=True;o.hide_set(True)
def clone(src,x,y,z,angle=0,scale=1):
    o=src.copy();o.data=src.data;bpy.context.collection.objects.link(o);o.location=world(x,y,z);o.rotation_euler.z=-angle;o.scale=(scale,scale,scale);o.hide_render=False;o.hide_set(False);return o
# The runtime's only flame emitters are the scanned lamps with measured
# bowl height .79 m. No ghost lights from the deleted ground diyas.
for side in [-1,1]:
 for i in range(11):
    x=side*(2.02+.10*math.sin(i*2));z=31.5+i*3.55
    clone(lamp,x,-1.34,z,i*2.4)
    point('Aisle oil bowl',x,-.45,z,17,.18)
 for z in [23,20,17,14,3,-1,-5,-8]:
    if z>10:clone(pillar,side*2.8,-1.04,z,math.pi if side==1 else 0)
    clone(lamp,side*2.17,-1.34,z)
    point('Courtyard oil bowl',side*2.17,-.45,z,17,.18)
 for i in range(9):
    z=11-i*2.75;scale=.76;x=side*4.12
    clone(lamp,x,-1.34,z,i*2.4,scale)
    point('Lotus channel vilakku',x,-1.34+.79*scale,z,17*scale,.18*scale)
 cube('Portal stone pier',side*4.8,1.65,27,5,6,5,stone)
 cube('Gallery wall',side*7.8,.5,7,1.0,4,42,stone)
 for z in [14,17,20,23]:
    cube('Hall capital',side*2.8,2.74,z,1.2,.22,.88,stone)
 cube('Side hall architrave',side*2.8,2.92,19,1.02,.39,13.1,stone)
 for x,y,z,scale in [(side*3.45,-.91,-8.03,1.12),(side*4.06,-1.35,-9.18,.85)]:
    point('Mandapam oil bowl',x,y+.89*scale,z,20.0*scale,.20*scale)
cube('Hall roof',0,3.35,19,6.92,.28,12,stone)
cube('Portal architrave',0,4.7,27,15,1.25,6,stone)
# Receiver is the same world-space horizontal plane sampled by carpet / paving shaders.
def ground():
    x0,x1=-9,9; z0,z1=-15,73; y=-1.29
    mesh=bpy.data.meshes.new('Procession UV receiver')
    mesh.from_pydata([world(x0,y,z0),world(x0,y,z1),world(x1,y,z1),world(x1,y,z0)],[],[(0,1,2,3)]);mesh.update()
    uv=mesh.uv_layers.new(name='World bake UV')
    for i,v in enumerate([(0,0),(0,1),(1,1),(1,0)]):uv.data[i].uv=v
    obj=bpy.data.objects.new('Full procession floor receiver',mesh);bpy.context.collection.objects.link(obj);return obj
floor=ground();white=mat('White irradiance receiver',(1,1,1));floor.data.materials.append(white)
# Bake linear data, normalize HDR into 8-bit linear storage, scaling restored by runtime.
def bake(obj,name,w,h,kind='DIFFUSE',direct=True,indirect=True,scale=1,uv_index=0):
    select(obj);obj.data.uv_layers.active_index=uv_index
    im=bpy.data.images.new(name,width=w,height=h,alpha=False,float_buffer=True);im.colorspace_settings.name='Non-Color'
    nodes=obj.data.materials[0].node_tree.nodes;node=nodes.new('ShaderNodeTexImage');node.image=im;nodes.active=node
    scene.render.bake.use_selected_to_active=False;scene.render.bake.margin=8
    scene.render.bake.use_pass_direct=direct;scene.render.bake.use_pass_indirect=indirect;scene.render.bake.use_pass_color=False
    bpy.ops.object.bake(type=kind)
    data=np.empty(w*h*4,dtype=np.float32);im.pixels.foreach_get(data);a=data.reshape(-1,4)
    print('BAKE',name,'percentiles',np.percentile(a[:,:3],[25,50,90,95,99,99.9]),flush=True)
    a[:,:3]=np.clip(a[:,:3]/scale,0,1);a[:,3]=1
    encoded=bpy.data.images.new(name+' linear delivery',width=w,height=h,alpha=False,float_buffer=False);encoded.colorspace_settings.name='Non-Color';encoded.pixels.foreach_set(data)
    encoded.filepath_raw=str(OUT/(name+'.png'));encoded.file_format='PNG';encoded.save();encoded.pack()
    nodes.remove(node);return encoded
# Static direct and multi-bounce indirect separated for audit and control.
bake(floor,'floor-lamp-irradiance',384,1536,scale=3)
bake(floor,'floor-indirect',384,1536,direct=False,indirect=True,scale=.8)
scene.cycles.samples=12;bake(floor,'floor-contact-ao',384,1536,kind='AO',scale=1)
print('Completed updated Cycles floor irradiance, indirect and contact AO atlases',flush=True)
