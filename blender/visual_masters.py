"""High-detail scan-derived capital, baked tangent normals, and original stone gopuram.
Run with Blender 4.3: blender -b -t 4 --python blender/visual_masters.py -- /tmp/heritage-source
"""
import bpy,bmesh,math,random,sys,pathlib
from mathutils import Vector
from math import pi,sin,cos
ROOT=pathlib.Path(__file__).resolve().parents[1]; OUT=ROOT/'assets/visual-master'
SRC=pathlib.Path(sys.argv[sys.argv.index('--')+1]);OUT.mkdir(exist_ok=True)
random.seed(81)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def select(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def apply(o):
    m=o.matrix_world.copy();o.parent=None;o.matrix_world=m;select(o);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def merge(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();o=bpy.context.object;apply(o);o.name=name;return o
def normalize(o,h):
    ps=[v.co for v in o.data.vertices];lo=Vector([min(p[i] for p in ps) for i in range(3)]);hi=Vector([max(p[i] for p in ps) for i in range(3)])
    center=Vector(((lo.x+hi.x)*.5,(lo.y+hi.y)*.5,lo.z))
    for v in o.data.vertices:v.co=(v.co-center)*h/(hi.z-lo.z)
    o.data.update()
def decimate(o,n,name):
    q=o.copy();q.data=o.data.copy();bpy.context.collection.objects.link(q);select(q)
    q.data.calc_loop_triangles();mod=q.modifiers.new('Runtime LOD preserving silhouette','DECIMATE');mod.ratio=min(1,n/len(q.data.loop_triangles));bpy.ops.object.modifier_apply(modifier=mod.name);q.name=name;return q
def material(name,colour,roughness,maps=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*colour,1);p.inputs['Roughness'].default_value=roughness
    if maps:
        for kind,input in [('Diffuse','Base Color'),('Rough','Roughness'),('nor_gl','Normal')]:
            # Existing licensed photographed PBR source; use full resolution when available.
            im=bpy.data.images.load(str(SRC/(maps+'-'+kind+'.jpg')),check_existing=True);im.colorspace_settings.name='sRGB' if kind=='Diffuse' else 'Non-Color';im.pack()
            t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=im
            if kind=='nor_gl':
                nm=m.node_tree.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.72;m.node_tree.links.new(t.outputs['Color'],nm.inputs['Color']);m.node_tree.links.new(nm.outputs['Normal'],p.inputs[input])
            else:m.node_tree.links.new(t.outputs['Color'],p.inputs[input])
    return m
stone=material('Photographed weathered granite',(.45,.39,.31),.81,'granite_wall')
# Scan capital: the four high-resolution pieces are the sculptural group,
# not the low-resolution shaft. All source UVs and original albedo retained.
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/external-models/indian_temple_pillar.glb'));bpy.context.view_layer.update()
parts=[o for o in bpy.context.scene.objects if o.type=='MESH'];cap=[o for o in parts if len(o.data.polygons)>50000]
discard=[o for o in parts if o not in cap]
for o in parts:apply(o)
master=merge(cap,'Sculpture_Master');normalize(master,1.0);master['attribution']='Indian Temple Pillar by Defoe Shamin, CC BY 4.0; sculptural capital cropped.'
for o in discard:bpy.data.objects.remove(o,do_unlink=True)
relief=decimate(master,12000,'Sculpture')
# Bake tangent-space normals from the 359k master onto the 12k runtime mesh.
# Use a fresh non-overlapping UV atlas; bake diffuse colour from the source too.
select(relief);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(76),island_margin=.007);bpy.ops.object.mode_set(mode='OBJECT')
m=material('Sculptural stone baked',(.5,.46,.40),.79)
relief.data.materials.clear();relief.data.materials.append(m)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=False
scene.render.bake.use_selected_to_active=True;scene.render.bake.cage_extrusion=.012;scene.render.bake.max_ray_distance=.045;scene.render.bake.margin=12
def bake(kind,name,size):
    image=bpy.data.images.new(name,width=size,height=size,alpha=False);image.colorspace_settings.name='Non-Color' if kind!='DIFFUSE' else 'sRGB'
    node=m.node_tree.nodes.new('ShaderNodeTexImage');node.image=image;m.node_tree.nodes.active=node
    bpy.ops.object.select_all(action='DESELECT');master.select_set(True);relief.select_set(True);bpy.context.view_layer.objects.active=relief
    if kind=='DIFFUSE':
        scene.render.bake.use_pass_direct=False;scene.render.bake.use_pass_indirect=False;scene.render.bake.use_pass_color=True
    bpy.ops.object.bake(type=kind);image.filepath_raw=str(OUT/(name+'.png'));image.file_format='PNG';image.save();image.pack()
    return node
normal=bake('NORMAL','capital-tangent-normal',1024)
colour=bake('DIFFUSE','capital-albedo',1024)
p=m.node_tree.nodes.get('Principled BSDF');nm=m.node_tree.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.85;m.node_tree.links.new(normal.outputs['Color'],nm.inputs['Color']);m.node_tree.links.new(nm.outputs['Normal'],p.inputs['Normal']);m.node_tree.links.new(colour.outputs['Color'],p.inputs['Base Color'])
# Actual master geometry is preserved in the editable .blend; LOD1 derives from the baked runtime mesh.
master.hide_render=True;master.hide_set(True)
# Weld coincident split-normal vertices before the distant decimation.
# Preserve the already baked UV loops while simplifying geometric seams.
weld=relief.copy();weld.data=relief.data.copy();bpy.context.collection.objects.link(weld)
bm=bmesh.new();bm.from_mesh(weld.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00035);bm.to_mesh(weld.data);bm.free()
relief_far=decimate(weld,3500,'SculptureFar');bpy.data.objects.remove(weld,do_unlink=True)
# Stone tower: original tiered Dravidian-inspired composition using architectural
# profiles (kapota cornices, pilasters, arched niches, sala roof and kalasas).
# This is not a monument reconstruction or a claimed historical survey.
def mesh_obj(name,verts,faces,mat=stone):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(mat);return o
def uv_world(o):
    mesh=o.data;uv=mesh.uv_layers.new(name='Stone UV') if not mesh.uv_layers else mesh.uv_layers.active
    for p in mesh.polygons:
        n=p.normal;axis=max(range(3),key=lambda k:abs(n[k]));a,b=[i for i in range(3) if i!=axis]
        for li in p.loop_indices:
            v=mesh.vertices[mesh.loops[li].vertex_index].co;uv.data[li].uv=(v[a]*.43,v[b]*.43)
def profile(name,loc,points,segments=32):
    verts=[];faces=[]
    for r,z in points:
        for i in range(segments):
            a=i*2*pi/segments;verts.append((loc[0]+r*cos(a),loc[1]+r*sin(a),loc[2]+z))
    for k in range(len(points)-1):
        for i in range(segments):
            a=k*segments+i;b=k*segments+(i+1)%segments;faces.append((a,b,b+segments,a+segments))
    o=mesh_obj(name,verts,faces)
    for p in o.data.polygons:p.use_smooth=True
    uv_world(o);return o
def cornice(name,z,sections):
    # Rectangular moulding profile with actual recessed and projecting contours.
    verts=[];faces=[]
    for w,d,h in sections:
        verts.extend([(-w/2,-d/2,z+h),(w/2,-d/2,z+h),(w/2,d/2,z+h),(-w/2,d/2,z+h)])
    for k in range(len(sections)-1):
        for i in range(4):
            a=k*4+i;b=k*4+(i+1)%4;faces.append((a,b,b+4,a+4))
    faces.extend([(3,2,1,0),tuple(range(len(verts)-4,len(verts)))])
    o=mesh_obj(name,verts,faces);uv_world(o);return o
def block(name,x,y,z,w,d,h,bevel=.025):
    o=cornice(name,z,[(w-2*bevel,d-2*bevel,0),(w,d,bevel),(w,d,h-bevel),(w-2*bevel,d-2*bevel,h)])
    o.location.x=x;o.location.y=y;apply(o);return o
def arch(name,x,y,z,r,thickness,depth,side,segments=18):
    # Projecting stone arch voussoir with a real hole and a recessed key.
    vs=[];fs=[]
    for i in range(segments+1):
        a=pi*i/segments
        for rr,dd in [(r,0),(r+thickness,0),(r+thickness,depth),(r,depth)]:
            vs.append((x+rr*cos(a),y+side*dd,z+rr*sin(a)))
    for i in range(segments):
        for j in range(4):fs.append((i*4+j,(i+1)*4+j,(i+1)*4+(j+1)%4,i*4+(j+1)%4))
    fs.extend([(0,1,2,3),tuple(range(len(vs)-4,len(vs)))])
    o=mesh_obj(name,vs,fs);uv_world(o);return o
pieces=[];placements=[]
for tier in range(7):
    z=tier*2.45;w=15.4-tier*1.64;d=6.25-tier*.54
    # recessed wall with pronounced base and overhanging cornice
    pieces.append(cornice('Adhisthana',z,[(w,d,0),(w,d,.14),(w-.35,d-.22,.20),(w-.35,d-.22,.29),(w+.04,d+.04,.35),(w+.04,d+.04,.45),(w-.75,d-.45,.54)]))
    pieces.append(block('Tier masonry',0,0,z+.54,w-.78,d-.48,1.49,.045))
    pieces.append(cornice('Kapota and drip edge',z+1.98,[(w-.72,d-.44,0),(w-.36,d-.20,.12),(w+.12,d+.12,.28),(w+.12,d+.12,.40),(w-.10,d-.08,.46)]))
    # Repeated rhythm is intentional masonry, alternate the niche scales and center shrine.
    count=max(3,9-tier)
    for side in [-1,1]:
        y=side*(d/2-.22)
        for j in range(count):
            x=(j-(count-1)/2)*(w-.9)/count
            pitch=(w-.9)/count;r=min(.39,pitch*.25);h=.75
            pieces.append(block('Niche pedestal',x,y+side*.13,z+.56,pitch*.76,.38,.18))
            for s in [-1,1]:
                pieces.append(profile('Carved pilaster',(x+s*(r+.15),y+side*.11,z+.73),[(.13,0),(.15,.08),(.10,.16),(.085,.24),(.085,.73),(.13,.79),(.16,.94),(.11,1)],12))
            pieces.append(arch('Makara-inspired moulded niche',x,y,z+1.22,r,.14,.28,side))
            # Leaf medallions on the central and alternating niches.
            for s in [-1,1]:
                pieces.append(profile('Lotus bead',(x+s*(r+.06),y+side*.22,z+1.7),[(.09,0),(.13,.07),(.09,.13),(.035,.18)],12))
            # Sculptural tier rhythm: full central shrines, paired side
            # niches with varied projecting depth, and carved rooflets.
            center=j==count//2
            if center or (j+tier)%2==0 or tier>=4:
                placements.append((x,y+side*.30,z+.73,side,min(1.13 if center else .88,pitch*(.72 if center else .61))))
            elif tier<4:
                for k2 in [-1,1]:
                    placements.append((x+k2*.21,y+side*.28,z+.73,side,min(.55,pitch*.32)))
            if center or j in (0,count-1):
                # Miniature shrine pediment: stacked curved mouldings,
                # crowning urn and a deep projected cornice.
                pieces.append(arch('Shrine raised pediment',x,y+side*.27,z+1.37,r+.10,.10,.14,side,24))
                pieces.append(block('Shrine lintel',x,y+side*.22,z+1.89,pitch*.78,.52,.085,.015))
                pieces.append(profile('Shrine kalasa',(x,y+side*.35,z+1.84),[(.15,0),(.19,.07),(.13,.12),(.09,.19),(.13,.26),(.06,.37),(0,.43)],16))
    # Deep horizontal frieze with a varied corbel rhythm. It casts actual shadows.
    for side in [-1,1]:
        for j in range(max(5,count*3)):
            xx=(j-(max(5,count*3)-1)/2)*(w-.65)/max(5,count*3)
            if j%3==1:
                pieces.append(block('Carved cornice bracket',xx,side*(d/2-.14),z+2.05,.19,.43,.24,.035))
    for x in [-w/2+.32,w/2-.32]:
        for y in [-d/2+.32,d/2-.32]:
            pieces.append(profile('Corner pilaster',(x,y,z+.54),[(.24,0),(.28,.10),(.17,.26),(.15,1.10),(.25,1.28),(.22,1.47)],16))
# Long barrel-vault sala crown, distinct from the tiered body.
z=17.15;w=5.4;d=2.65
pieces.append(cornice('Crowning cornice',z,[(w+.6,d+.4,0),(w+.6,d+.4,.20),(w,d,.38)]))
verts=[];faces=[]
for i in range(33):
    a=pi*i/32;y=cos(a)*d/2;h=sin(a)*1.55
    verts.extend([(-w/2,y,z+.36+h),(w/2,y,z+.36+h)])
for i in range(32):faces.append((2*i,2*i+1,2*i+3,2*i+2))
faces.extend([tuple(range(0,len(verts),2)),tuple(range(1,len(verts),2))])
o=mesh_obj('Sala barrel roof',verts,faces);uv_world(o);pieces.append(o)
# Ribbed roof end gables and ceremonial spine.
for xx in [-w/2,w/2]:
    for n in range(3):
        pieces.append(block('Sala end-band',xx,0,z+.43+n*.28,.16,d*(.93-n*.19),.21,.025))
for i in range(7):
    x=(i-3)*.72
    pieces.append(profile('Kalasa finial',(x,0,z+1.82),[(.23,0),(.24,.10),(.15,.16),(.11,.25),(.15,.39),(.09,.50),(.045,.65),(.0,.72)],24))
tower=merge(pieces,'TowerCrown');tower.data.calc_loop_triangles()
# Sculptural capital instances are separate genuine high-detail surface-baked assets.
# Export tower relief positions as scene metadata to place them without extra material joins.
import json
(OUT/'tower-reliefs.json').write_text(json.dumps(placements))
far=decimate(tower,18000,'TowerFar')
# Baked ambient occlusion of the detailed stone architecture. A separate atlas
# uses UV1, while photo material UV0 remains tiled. Bake is real Cycles AO.
for o in [far,relief,relief_far]:o.hide_render=True
select(tower);tower.data.uv_layers.new(name='Baked AO');tower.data.uv_layers.active_index=1
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(70),island_margin=.004);bpy.ops.object.mode_set(mode='OBJECT')
ao=bpy.data.images.new('Tower baked occlusion',1024,1024);ao.colorspace_settings.name='Non-Color'
mt=stone.node_tree.nodes.new('ShaderNodeTexImage');mt.image=ao;stone.node_tree.nodes.active=mt
scene.render.bake.use_selected_to_active=False;scene.cycles.samples=12;scene.render.bake.margin=8
bpy.ops.object.bake(type='AO');ao.filepath_raw=str(OUT/'tower-ao.png');ao.file_format='PNG';ao.save();ao.pack()
# Three.js supplies AO texture through glTF's standard occlusion slot.
uv=stone.node_tree.nodes.new('ShaderNodeUVMap');uv.uv_map='Baked AO';stone.node_tree.links.new(uv.outputs['UV'],mt.inputs['Vector'])
group=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree');group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
gn=stone.node_tree.nodes.new('ShaderNodeGroup');gn.node_tree=group;stone.node_tree.links.new(mt.outputs['Color'],gn.inputs['Occlusion'])
# LOD1 lacks AO atlas, use its own material without the AO connection.
fmat=stone.copy();fmat.node_tree.nodes.remove(next(n for n in fmat.node_tree.nodes if n.type=='GROUP'));far.data.materials.clear();far.data.materials.append(fmat)
# Keep the actual high-resolution master and all derived assets editable.
for o in [tower,far,relief,relief_far]:
    o.data.calc_loop_triangles();print('ASSET',o.name,len(o.data.loop_triangles),flush=True)
# Render hero tower with capital instances in niches.
relief.hide_render=True;far.hide_render=True;relief_far.hide_render=True
for x,y,z,side,scale in placements:
    o=relief.copy();o.data=relief.data;bpy.context.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler.z=0 if side<0 else pi;o.scale=(scale,scale,scale);o.hide_render=False
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(15,-33,13));camera=bpy.context.object;camera.data.lens=45;look(camera,(0,0,9.4));scene.camera=camera
for loc,power,col,size in [((-13,-21,21),9500,(1,.79,.52),9),((12,-13,17),5000,(.46,.64,1),6),((0,6,25),7200,(1,.50,.28),7)]:
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.size=size;look(o,(0,0,9))
scene.world.color=(.13,.15,.19);scene.render.resolution_x=840;scene.render.resolution_y=1000;scene.render.resolution_percentage=100;scene.cycles.samples=36;scene.render.filepath=str(OUT/'tower-master-cycles.png')
# Save before rendering, then export just the actual reusable scene assets.
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'sculptural-master.blend'),compress=True)
bpy.ops.object.select_all(action='DESELECT')
for o in [tower,far,relief,relief_far]:o.hide_set(False);o.select_set(True)
bpy.context.view_layer.objects.active=tower
bpy.ops.export_scene.gltf(filepath=str(OUT/'sculptural-kit.glb'),export_format='GLB',use_selection=True,export_image_format='AUTO')
bpy.ops.render.render(write_still=True)
