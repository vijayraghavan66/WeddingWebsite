"""Render/export original wedding modules with licensed asset and material sources.
Usage: blender -b -t 3 --python blender/reconstruct.py -- /tmp/heritage-source
The source download script prepares that directory; the meshopt step is documented.
"""
import bpy, bmesh, math, random, sys, pathlib
from mathutils import Vector
from math import sin, cos, pi
ROOT=pathlib.Path(__file__).resolve().parents[1]
SRC=pathlib.Path(sys.argv[sys.argv.index('--')+1])
OUT=ROOT/'assets'/'reconstruction'
OUT.mkdir(exist_ok=True)
random.seed(23)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)

def selected(obj):
    bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
def imported(path):
    prev=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(path));bpy.context.view_layer.update()
    return [o for o in bpy.data.objects if o not in prev and o.type=='MESH']
def apply_world(o):
    m=o.matrix_world.copy();o.parent=None;o.matrix_world=m;selected(o)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def normalize(o,height):
    co=[v.co for v in o.data.vertices];mi=Vector([min(v[i] for v in co) for i in range(3)]);ma=Vector([max(v[i] for v in co) for i in range(3)])
    center=Vector(((mi.x+ma.x)/2,(mi.y+ma.y)/2,mi.z)); fac=height/(ma.z-mi.z)
    for v in o.data.vertices: v.co=(v.co-center)*fac
    o.data.update()
def shrink(o,target):
    o.data.calc_loop_triangles(); n=len(o.data.loop_triangles)
    if n>target:
        selected(o);m=o.modifiers.new('Reduce for real-time','DECIMATE');m.ratio=target/n;bpy.ops.object.modifier_apply(modifier=m.name)
def mat(name,color,rough,metal=0,source=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
    nd=m.node_tree.nodes;links=m.node_tree.links;p=nd.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if source:
        for kind,inp in [('Diffuse','Base Color'),('Rough','Roughness'),('nor_gl','Normal')]:
            img=bpy.data.images.load(str(SRC/(source+'-'+kind+'-web.jpg')),check_existing=True)
            img.colorspace_settings.name='sRGB' if kind=='Diffuse' else 'Non-Color';img.pack()
            n=nd.new('ShaderNodeTexImage');n.image=img
            if kind=='nor_gl':
                normal=nd.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.65;links.new(n.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs['Normal'],p.inputs[inp])
            else:links.new(n.outputs['Color'],p.inputs[inp])
    return m
wood=mat('Aged teak | scanned rough wood',(.25,.105,.036),.67,source='rough_wood')
brass=mat('Antique hammered brass',(.43,.24,.075),.32,.83)
stone=mat('Weathered granite | PBR',(.48,.42,.34),.82,source='granite_wall')
floor=mat('Worn stone paving | PBR',(.45,.41,.36),.85,source='monastery_stone_floor')
ivory=mat('Jasmine petals',(.94,.88,.69),.69)
ivory.node_tree.nodes.get('Principled BSDF').inputs['Subsurface Weight'].default_value=.12
rose=mat('Rose silk petal',(.55,.035,.05),.52)
rose.node_tree.nodes.get('Principled BSDF').inputs['Subsurface Weight'].default_value=.10
green=mat('Lotus leaf',(.065,.22,.075),.51)
def cube(name,loc,dims,m,bevel=.015):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    if bevel:
        b=o.modifiers.new('Worn rounded edges','BEVEL');b.width=bevel;b.segments=2;selected(o);bpy.ops.object.modifier_apply(modifier=b.name)
    return o
def torus(loc,major,minor,m,xy=False):
    bpy.ops.mesh.primitive_torus_add(major_segments=20,minor_segments=6,location=loc,major_radius=major,minor_radius=minor,rotation=(pi/2,0,0) if not xy else (0,0,0))
    o=bpy.context.object;o.data.materials.append(m);return o
def sphere(loc,scale,m,segments=12,rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=loc);o=bpy.context.object;o.scale=scale;o.data.materials.append(m);return o
def merge(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();o=bpy.context.object;apply_world(o);o.name=name
    return o
# Two licensed photographic assets, normalized to useful metric dimensions.
pillar=imported(ROOT/'assets'/'heritage-pillar.glb')[0];apply_world(pillar);shrink(pillar,5200);normalize(pillar,4.2);pillar.name='Pillar'
lamp=imported(ROOT/'assets'/'external-models'/'temple_oil_lamp.glb')[0];apply_world(lamp);shrink(lamp,2600);normalize(lamp,1.14);lamp.name='Lamp'
for m in lamp.data.materials:
    if m and m.use_nodes:
        p=m.node_tree.nodes.get('Principled BSDF')
        if p:p.inputs['Metallic'].default_value=.86;p.inputs['Roughness'].default_value=.32
# Extract an actual textured tower crown from the CC0 model. This is a generated
# landmark interpretation, not a scan. Preserve original UVs and normal atlas.
tower=imported(SRC/'mint-temple.glb')[0];apply_world(tower)
bm=bmesh.new();bm.from_mesh(tower.data)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.y>-.38 or abs(v.co.x)>.40 or v.co.z<-.13],context='VERTS')
bm.to_mesh(tower.data);bm.free();normalize(tower,20.25);tower.name='TowerCrown'
for m in tower.data.materials:
    if m and m.use_nodes:
        p=m.node_tree.nodes.get('Principled BSDF')
        if p:
            for l in list(p.inputs['Metallic'].links):m.node_tree.links.remove(l)
            p.inputs['Metallic'].default_value=0
# Original temple door. Real beveled joinery, raised/recessed panels, metal petals,
# embossed medallions, rivets and knocker. Front faces -Y (glTF +Z).
timber=[cube('Core',(0,0,2.67),(2.28,.17,5.34),wood,.025)]
metal=[]
for front in [-1,1]:
    for x in [-1.04,0,1.04]:
        timber.append(cube('Stile',(x,front*.111,2.67),(.18,.13,5.31),wood,.018))
    for z in [.12,1.16,2.18,3.2,4.22,5.22]:
        timber.append(cube('Rail',(0,front*.115,z),(2.12,.14,.15),wood,.015))
    for x in [-.53,.53]:
        for z in [.64,1.67,2.69,3.71,4.72]:
            timber.append(cube('Raised panel',(x,front*.097,z),(.80,.072,.81),wood,.045))
            for dx in [-.37,.37]:
                metal.append(cube('Beaded border',(x+dx,front*.146,z),(.022,.023,.74),brass,.006))
            for dz in [-.36,.36]:
                metal.append(cube('Beaded border',(x,front*.146,z+dz),(.72,.023,.022),brass,.006))
            metal.append(torus((x,front*.171,z),.20,.014,brass))
            for j in range(8):
                a=j*pi/4;o=sphere((x+.12*cos(a),front*.174,z+.12*sin(a)),(.13,.023,.035),brass,8,5);o.rotation_euler.y=-a;metal.append(o)
            metal.append(sphere((x,front*.196,z),(.061,.036,.061),brass,10,5))
    for z in [.28,1.17,2.18,3.2,4.22,5.1]:
        for x in [-1.04,1.04]:
            metal.append(sphere((x,front*.21,z),(.042,.028,.042),brass,10,6))
    metal.append(torus((.77,front*.22,2.63),.13,.026,brass))
doorwood=merge(timber,'DoorWood');doormetal=merge(metal,'DoorBrass');shrink(doormetal,10500)
# Original individually curved flower petals. Mesh geometry only, no image planes.
def flower(name,m,layers,petals,rad,height):
    vs=[];fs=[]
    for layer in range(layers):
        count=petals+layer*2
        for j in range(count):
            angle=(j+layer*.45)*2*pi/count;start=len(vs)
            for i in range(5):
                t=i/4; r=rad*(.05+t*(.76+.24*layer/max(1,layers-1)))
                for side in [-1,0,1]:
                    width=rad*(.04+.29*sin(pi*t*.9));x=side*width
                    z=height*(.12+(.9-.38*layer/max(1,layers-1))*sin(t*pi*.70)+.14*side*side*t)
                    vs.append((r*cos(angle)-x*sin(angle),r*sin(angle)+x*cos(angle),z))
            for i in range(4):
                for j2 in range(2):
                    a=start+i*3+j2;fs.append((a,a+1,a+4,a+3))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(m)
    for p in mesh.polygons:p.use_smooth=True
    return o
jasmine=flower('Jasmine',ivory,1,5,1,.52)
lotus=flower('Lotus',rose,3,7,1,.64)
# A bevelled gallery module and floor tile share physically based photo maps.
gallery=cube('GalleryStone',(0,0,.15),(1,1,.3),stone,.025);apply_world(gallery);gallery.name='GalleryStone'
paving=cube('Paving',(0,0,.05),(1,1,.1),floor,.008);apply_world(paving);paving.name='Paving'
kit=[pillar,lamp,tower,doorwood,doormetal,jasmine,lotus,gallery,paving]
for o in kit:
    o.data.calc_loop_triangles(); print('KIT',o.name,len(o.data.loop_triangles),o.dimensions[:],flush=True)
# Each module is authored at local origin; selection-only GLB.
bpy.ops.object.select_all(action='DESELECT')
for o in kit:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'heritage-kit.glb'),export_format='GLB',use_selection=True,export_image_format='JPEG',export_jpeg_quality=85)
# Render the exact exported objects as a coherent entry vignette using Cycles.
scene=bpy.context.scene
tower.hide_render=True;gallery.hide_render=True;jasmine.hide_render=True;lotus.hide_render=True;paving.hide_render=True
def copy_obj(o,loc,scale=(1,1,1)):
    q=o.copy();q.data=o.data;bpy.context.collection.objects.link(q);q.location=loc;q.scale=scale;q.hide_render=False;return q
doorwood.location=(-1.14,0,0);doormetal.location=(-1.14,0,0)
copy_obj(doorwood,(1.14,0,0),(-1,1,1));copy_obj(doormetal,(1.14,0,0),(-1,1,1))
pillar.location=(-2.8,-.15,0);pillar.scale.z=1.27;copy_obj(pillar,(2.8,-.15,0),(1,1,1.27))
lamp.location=(-1.95,-1.0,0);copy_obj(lamp,(1.95,-1,0))
for x in [-4,4]: cube('Stone abutment',(x,.3,2.6),(1.6,1.5,5.2),stone,.06)
cube('Lintel',(0,.2,5.65),(9.6,1.65,.65),stone,.05)
cube('Stone floor',(0,-3,-.09),(11,9,.18),floor,.01)
carpet=mat('Oxblood carpet',(.21,.013,.024),.93)
cube('Carpet',(0,-3,.015),(3.35,7,.04),carpet,.015)
for side in [-1,1]:
    for i in range(44):
        f=(i/43);x=side*2.9*f;z=5.18-.65*sin(f*pi)
        q=copy_obj(jasmine,(x,-.85,z),(.105,.105,.105));q.rotation_euler=(pi/2,.1,i*.77)
for x in [-2.1,2.1]:
    for i in range(7):copy_obj(lotus,(x+random.uniform(-.22,.22),-1.8+random.uniform(-.22,.22),.12),(.14,.14,.14))
scene.render.engine='CYCLES';scene.cycles.samples=40;scene.cycles.use_denoising=False
scene.render.resolution_x=800;scene.render.resolution_y=640;scene.render.resolution_percentage=100;scene.world.color=(.16,.17,.21)
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.8,-9.0,3.15));cam=bpy.context.object;cam.data.lens=44;look(cam,(0,0,2.65));scene.camera=cam
for loc,power,col,size in [((-4,-4,7),1250,(1,.75,.47),4),((4,-2,6),850,(.5,.66,1),3),((0,3,5),1200,(1,.52,.23),2)]:
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.size=size;look(o,(0,0,2.4))
scene.render.filepath=str(OUT/'entrance-cycles.png');bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'entrance-workshop.blend'),compress=True);bpy.ops.render.render(write_still=True)

# Wide portal composition with the textured tower in place.
tower.hide_render=False; tower.location=(0,.35,5.94); tower.scale=(.73, .47, .75)
cam.location=(0,-31,7.4);cam.data.lens=42;look(cam,(0,0,10.6))
scene.render.resolution_x=720;scene.render.resolution_y=900;scene.cycles.samples=28
bpy.ops.object.light_add(type='AREA',location=(-10,-13,24));o=bpy.context.object;o.data.energy=4200;o.data.color=(1,.81,.6);o.data.size=12;look(o,(0,0,11))
scene.render.filepath=str(OUT/'gopuram-cycles.png');bpy.ops.render.render(write_still=True)
