"""Cycles-baked static diffuse lamp illumination, contact AO and reusable stone pillar lightmap.
Coordinates mirror the runtime's processional aisle and courtyard. This is a bake
proxy for the complete environment, not an exact architectural lightmap of every mesh.
Usage: blender -b -t 6 --python blender/bake_royal_lighting.py
"""
import bpy, math, pathlib, numpy as np
from mathutils import Vector
ROOT=pathlib.Path(__file__).resolve().parents[1]; OUT=ROOT/'assets/royal-lighting'; OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.cycles.max_bounces=7;scene.cycles.diffuse_bounces=4;scene.cycles.glossy_bounces=3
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
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/reconstruction/heritage-kit.glb'))
bpy.context.view_layer.update()
kit={}
for o in list(bpy.context.scene.objects):
    if o.type=='MESH':apply(o);kit[o.name]=o
pillar=kit['Pillar'];lamp=kit['Lamp']
for o in kit.values():o.hide_render=True;o.hide_set(True)
def clone(src,x,y,z,angle=0):
    o=src.copy();o.data=src.data;bpy.context.collection.objects.link(o);o.location=world(x,y,z);o.rotation_euler.z=-angle;o.hide_render=False;o.hide_set(False);return o
# Aisle: floor lamps and larger raised five-wick bowls at the authored positions.
for side in [-1,1]:
    for i in range(80):
        z=29+i*.53
        cylinder('Diya bowl',side*1.65,-1.285,z,.12,.045,brass)
        point('Low oil wick',side*1.65,-1.105,z,1.25,.045)
    for i in range(8):
        z=61-i*4
        clone(lamp,side*2.22,-1.58,z)
        point('Raised five-wick lamp',side*2.22,-.12,z,5.2,.13)
    for z in [23,20,17,14,3,-1,-5,-8]:
        clone(pillar,side*2.8,-1.5,z,math.pi if side==1 else 0)
        clone(lamp,side*2.17,-1.5,z)
        point('Courtyard vilakku',side*2.17,-.22,z,5.9,.16)
    for j in range(6):
        z=30; x=side*(2.61+j*.35); y=-.25+j*.24
        point('Portal lamp tier',x,y+.23,z,2.0,.07)
    cube('Portal stone pier',side*4.8,1.65,27,5,6,5,stone)
    cube('Gallery',side*7.8,.5,7,1.0,4,42,stone)
    cube('Stone tank coping',side*7.15,-1.43,0,.65,.34,25,stone)
cube('Portal architrave',0,4.7,27,15,1.25,6,stone)
cube('Ceremony platform',0,-1.13,-10.0,8,.32,5,stone)
for side in [-1,1]:
    clone(pillar,side*3.28,-1.35,-8.53)
    clone(lamp,side*4.18,-1.35,-8.03);point('Mandapam oil lamp',side*4.18,-.10,-8.03,7.5,.15)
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
bake(floor,'floor-lamp-irradiance',384,1536,scale=2)
bake(floor,'floor-indirect',384,1536,direct=False,indirect=True,scale=.4)
scene.cycles.samples=12;bake(floor,'floor-contact-ao',384,1536,kind='AO',scale=1)
# Representative actual left pillar, with actual neighbouring brass lamp,
# same local geometry and orientation as runtime. UV1 is a non-overlapping atlas.
p=clone(pillar,-2.8,-1.5,23);p.name='PillarLit';p.data=p.data.copy();p.data.materials.clear();p.data.materials.append(mat('Stone irradiance receiver',(1,1,1)))
# Hide coincident original instance, then unwrap actual geometry.
for o in scene.objects:
    if o!=p and o.type=='MESH' and o.data==pillar.data and (o.location-p.location).length<.01:o.hide_render=True
select(p);p.data.uv_layers.new(name='Baked lighting');p.data.uv_layers.active_index=1
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(68),island_margin=.006);bpy.ops.object.mode_set(mode='OBJECT')
scene.cycles.samples=24;bake(p,'pillar-lamp-irradiance',512,512,scale=2,uv_index=1)
scene.cycles.samples=12;ao=bake(p,'pillar-contact-ao',512,512,kind='AO',uv_index=1)
# Restore the original photographed material and bind AO with glTF standard slot.
p.data.materials.clear();m=pillar.data.materials[0].copy();p.data.materials.append(m)
nd=m.node_tree.nodes;tx=nd.new('ShaderNodeTexImage');tx.image=ao;uv=nd.new('ShaderNodeUVMap');uv.uv_map='Baked lighting';m.node_tree.links.new(uv.outputs['UV'],tx.inputs['Vector'])
grp=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree');grp.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat');g=nd.new('ShaderNodeGroup');g.node_tree=grp;m.node_tree.links.new(tx.outputs['Color'],g.inputs['Occlusion'])
# Render representative illuminated courtyard with actual source meshes and graded materials.
floor.data.materials.clear();floor.data.materials.append(stone)
cube('Crimson runner',0,-1.281,50,3,.008,42,crimson)
bpy.ops.object.camera_add(location=world(0,.5,25.5));cam=bpy.context.object;cam.data.lens=29;cam.rotation_euler=(Vector(world(-.4,.25,19))-cam.location).to_track_quat('-Z','Y').to_euler();scene.camera=cam
scene.render.resolution_x=900;scene.render.resolution_y=600;scene.render.resolution_percentage=100;scene.cycles.samples=48;scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=1.1
scene.render.filepath=str(OUT/'royal-lighting-cycles.png')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'royal-lighting-master.blend'),compress=True)
bpy.ops.render.render(write_still=True)
# Export the normalized pillar (no placement transform) as an interchangeable GLB.
p.location=(0,0,0);select(p);bpy.ops.export_scene.gltf(filepath=str(OUT/'pillar-lit.glb'),export_format='GLB',use_selection=True,export_image_format='AUTO')
