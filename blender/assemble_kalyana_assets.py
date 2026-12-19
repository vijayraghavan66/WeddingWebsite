"""Assemble the royal kalyana mandapam from licensed scanned assets.

Starts from the 45bb195 master (assets/royal-kalyana/mandapam-master.blend) and replaces the
procedural throne, ritual brass and silk shading with Poly Haven CC0 scans
(see assets/external-models/CREDITS.md). Their high-resolution scan detail is carried
by the shipped normal/ARM maps; meshes are decimated to a runtime budget.
Usage: blender -b assets/royal-kalyana/mandapam-master.blend --python blender/assemble_kalyana_assets.py [-- --no-render]
"""
import bpy, pathlib, sys
from math import pi
from mathutils import Vector
ROOT = pathlib.Path(__file__).resolve().parents[1]
PH = ROOT/'work/polyhaven'; OUT = ROOT/'assets/royal-kalyana'
RENDER = '--no-render' not in sys.argv

# 1. Remove procedural pieces that scanned assets replace.
DROP = ('Throne seat frame', 'Crimson silk seat cushion', 'Cushion zari piping', 'Lion-paw gilded leg',
        'Gilded scroll armrest', 'Armrest lotus boss', 'Tufted crimson throne back', 'Gilded throne stile',
        'Gilded throne crest', 'Jvala flame tongue', 'Back lotus medallion', 'Medallion petal',
        'Brass thambalam', 'Purna kumbham', 'Niche brass lamp', 'Thookku vilakku', 'Parapet kalasa',
        'Coconut-top marigold', 'Kumbham mango crown')
for o in list(bpy.data.objects):
    if o.name.split('.')[0] in DROP: bpy.data.objects.remove(o, do_unlink=True)

def load(name, budget):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(PH/name/f'{name}.gltf'))
    new = [o for o in bpy.data.objects if o not in before]; meshes = [o for o in new if o.type == 'MESH']
    for o in meshes:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1: bpy.ops.object.join()
    src = bpy.context.object; src.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    tris = sum(len(p.vertices)-2 for p in src.data.polygons)
    if tris > budget:
        d = src.modifiers.new('runtime budget', 'DECIMATE'); d.ratio = budget/tris
        bpy.ops.object.modifier_apply(modifier=d.name)
    bb = [Vector(c) for c in src.bound_box]
    lo = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
    hi = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
    src.data.transform(__import__('mathutils').Matrix.Translation(-Vector(((lo.x+hi.x)/2, (lo.y+hi.y)/2, lo.z))))
    src['licence'] = 'CC0 Poly Haven'; src.hide_render = src.hide_viewport = True; src['template'] = True
    return src

def place(src, loc, height=None, scale=None, rz=0.):
    o = src.copy(); bpy.context.collection.objects.link(o); o.hide_render = o.hide_viewport = False
    o.pop('template', None)
    s = scale or height/src.dimensions.z
    o.scale = (s,)*3; o.location = loc; o.rotation_euler.z = rz; return o

def principled(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

def gild(m, tint=(1.0, .74, .34), rough_scale=.35):
    """Turn a scanned painted-wood albedo into gilt: luminance -> gold, keep scanned normal/ARM."""
    nt = m.node_tree; p = principled(m); link = p.inputs['Base Color'].links[0]; tex = link.from_socket
    # Bake luminance->gold into the albedo pixels (glTF export cannot carry a colour ramp).
    img = link.from_node.image.copy(); img.name = m.name+' | gilded albedo'
    import numpy as np
    px = np.empty(img.size[0]*img.size[1]*4, np.float32); img.pixels.foreach_get(px); px = px.reshape(-1, 4)
    lum = np.clip((px[:, :3]@np.array([.3, .59, .11], np.float32)-.12)/.6, 0, 1)[:, None]
    lo, hi = np.array([.30, .14, .03], np.float32), np.array(tint, np.float32)
    px[:, :3] = lo+(hi-lo)*lum; img.pixels.foreach_set(px.ravel()); img.pack(); link.from_node.image = img
    p.inputs['Metallic'].default_value = .6  # runtime has no env map; full metal reads black
    for l in list(p.inputs['Metallic'].links): nt.links.remove(l)
    r = p.inputs['Roughness'].links
    if r:
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = rough_scale
        nt.links.new(r[0].from_socket, mul.inputs[0]); nt.links.new(mul.outputs[0], p.inputs['Roughness'])

# 2. Throne: Poly Haven painted wooden sofa (carved frame, scanned) re-gilded.
sofa = load('painted_wooden_sofa', 5826)
for m in sofa.data.materials: gild(m)
y0, ts = .55, .80
throne = place(sofa, (0, y0+.05, .44+.36), scale=1.22, rz=0)
throne.name = 'Gilded simhasana | Poly Haven painted_wooden_sofa (CC0)'
bpy.ops.object.select_all(action='DESELECT')
for nm, loc, dim in [('Crimson silk seat cushion', (0, y0-.02, .44+.36+.50), (2.3, .72, .12)), ('Crimson silk back cushion', (0, y0+.36, .44+.36+.86), (2.1, .12, .62))]:
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); c = bpy.context.object; c.name = nm; c.dimensions = dim
    bpy.ops.object.transform_apply(scale=True); b = c.modifiers.new('round', 'BEVEL'); b.width = .05; b.segments = 4
    c.data.materials.append(None); c['cushion'] = True
# 3. Swap silk shading to scanned jacquard / crepe satin fabrics (keep the authored drape geometry).
def fabric(src_name, name, tint):
    src = load(src_name, 10); m = src.data.materials[0].copy(); m.name = name
    p = principled(m); nt = m.node_tree; tex = p.inputs['Base Color'].links[0].from_socket
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    nt.links.new(tex, mix.inputs['A']); mix.inputs['B'].default_value = (*tint, 1); nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    p.inputs['Sheen Weight'].default_value = .6; p.inputs['Sheen Tint'].default_value = (1, .7, .4, 1)
    mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Scale'].default_value = (6, 6, 6)
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
    for n in nt.nodes:
        if n.type == 'TEX_IMAGE': nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    bpy.data.objects.remove(src, do_unlink=True); return m
crimson = fabric('floral_jacquard', 'Kanchipuram jacquard silk | Poly Haven floral_jacquard', (.75, .035, .045))
maroon = fabric('quatrefoil_jacquard_fabric', 'Maroon zari brocade | Poly Haven quatrefoil_jacquard', (.42, .02, .035))
for o in bpy.data.objects:
    if o.get('cushion'): o.data.materials[0] = crimson
    if o.type != 'MESH': continue
    for i, m in enumerate(o.data.materials):
        if m and m.name == 'Kanchipuram crimson silk': o.data.materials[i] = crimson
        elif m and m.name == 'Maroon silk velvet': o.data.materials[i] = maroon

# 4. Ritual brass: scanned Poly Haven vessels and diya lanterns.
vase = load('brass_vase_01', 6000); pot = load('brass_pot_01', 3760); small = load('brass_vase_03', 2616); diya = load('brass_diya_lantern', 5000)
for s in (-1, 1):
    place(pot, (s*2.4, -1.25, .44), height=.42)                     # purna kumbham
    place(vase, (s*1.75, .75, .44), height=1.05)                    # tall vases flanking the throne
    place(small, (s*2.15, -1.55, .44), height=.32)
    for x in (2.75, 3.7): place(diya, (s*x, 2.18, 1.45), height=.52)  # niche lamps
    place(diya, (s*2.0, -1.6, 2.85), height=.62)                     # hanging lamps (chains kept)
    place(vase, (s*1.82, -3.0, .86), height=.42)                     # parapet kalasa

for o in list(bpy.data.objects):
    if o.get('template'): bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'mandapam-assembled.blend'), compress=True)

scene = bpy.context.scene
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
    if o.type in ('MESH', 'CURVE') and not o.get('renderOnly') and not o.hide_render: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'mandapam-assembled.glb'), export_format='GLB', use_selection=True,
                          export_apply=True, export_materials='EXPORT', export_image_format='AUTO')
if RENDER:
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'METAL'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'METAL'
    scene.cycles.device = 'GPU'; print('Assembled device:', [(d.name, d.use) for d in prefs.devices], flush=True)
    cam = scene.camera
    for name, loc, look, lens in [('hero', (0, -13.5, 2.6), (0, 0, 2.5), 38), ('three-quarter', (-7.5, -8.5, 2.2), (0, .3, 2.2), 32), ('throne', (0, -5.2, 1.5), (0, .8, 1.9), 35)]:
        cam.location = loc; cam.data.lens = lens; cam.rotation_euler = (Vector(look)-cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(OUT/f'assembled-{name}.png'); bpy.ops.render.render(write_still=True)
