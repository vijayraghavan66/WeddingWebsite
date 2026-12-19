"""Original South Indian royal simhasana (two-seat kalyana throne).

High-resolution sculpted master (skinned yali legs, displaced gold relief bands, cusped
prabhavali backrest with jvala flame tongues, lotus pedestal) baked onto a decimated
runtime mesh: base colour, normal, roughness/metal (glTF ORM) at 1024 px.
Cushions are separate velvet meshes (Poly Haven velour_velvet, CC0).
Blender frame: front -Y, floor Z=0, throne base on Z=0, centred on X.
Usage: blender -b --python blender/simhasana.py [-- --no-render]
Outputs: assets/royal-kalyana/simhasana-master.blend, simhasana.glb, simhasana-cycles.png
"""
import bpy, bmesh, pathlib, sys, random
import numpy as np
from math import pi, sin, cos
from mathutils import Vector, Matrix
ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT/'assets/royal-kalyana'; TEX = ROOT/'work/polyhaven/tex'
RENDER = '--no-render' not in sys.argv
rng = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene; scene.render.engine = 'CYCLES'

# ---------- materials used on the high-res master (baked down) ----------
def mat(name, color, metal, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough; return m
def worn(m, scale=38., lo=.18, hi=.5):
    """Roughness variation (tarnish in recesses / polish on highs) for the bake."""
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 8
    r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value = lo; r.inputs[4].default_value = hi
    nt.links.new(n.outputs['Fac'], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Roughness'])
    c = nt.nodes.new('ShaderNodeMix'); c.data_type = 'RGBA'; c.inputs['Factor'].default_value = .35
    c.inputs['A'].default_value = p.inputs['Base Color'].default_value[:]
    c.inputs['B'].default_value = (.42, .27, .09, 1)  # tarnished gold
    nt.links.new(n.outputs['Fac'], c.inputs['Factor']); nt.links.new(c.outputs['Result'], p.inputs['Base Color'])
    return m
GOLD = worn(mat('Antique gold relief', (.83, .58, .24), 1, .3))
TEAK = mat('Carved teak', (.19, .085, .035), 0, .55)
tn = TEAK.node_tree; wv = tn.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.inputs['Scale'].default_value = 3.5
wv.inputs['Distortion'].default_value = 6; wv.inputs['Detail'].default_value = 6
cr = tn.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.12, .05, .02, 1); cr.color_ramp.elements[1].color = (.27, .13, .055, 1)
tn.links.new(wv.outputs['Fac'], cr.inputs[0]); tn.links.new(cr.outputs[0], tn.nodes['Principled BSDF'].inputs['Base Color'])

# ---------- original ornament heightmap (scrolling vine + rosettes) ----------
def ornament(w=1024, h=256, rose=8):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); u, v = x/w, y/h
    vine = np.exp(-((v-.5-.28*np.sin(u*rose*2*pi))/.06)**2)
    cx = (np.floor(u*rose)+.5)/rose; cy = .5-.28*np.sin(cx*rose*2*pi+pi)
    d = np.hypot((u-cx)*w/h*1.0, v-cy)
    petals = np.clip(1-d/.22, 0, 1)*(.6+.4*np.cos(8*np.arctan2(v-cy, (u-cx)*w/h)))
    bead = (np.abs(v-.06) < .035)|(np.abs(v-.94) < .035)
    hgt = np.clip(np.maximum(vine*.8, petals)+bead*.7, 0, 1)
    img = bpy.data.images.new('ornament', w, h, float_buffer=True)
    px = np.ones((h, w, 4), np.float32); px[..., :3] = hgt[..., None]; img.pixels.foreach_set(px.ravel())
    t = bpy.data.textures.new('ornament', 'IMAGE'); t.image = img; t.extension = 'REPEAT'; return t
ORN = ornament()
stucci = bpy.data.textures.new('carve', 'STUCCI'); stucci.noise_scale = .03

def obj(name, me, material):
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); me.materials.append(material); return o
def apply_all(o):
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def relief_band(name, size, loc, strength=.018, cuts=(160, 24), mat_=GOLD):
    """A subdivided slab whose front face is displaced by the ornament heightmap."""
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=cuts[0], y_segments=cuts[1], size=.5)
    for vtx in bm.verts: vtx.co = Vector((vtx.co.x*size[0], 0, vtx.co.y*size[2]))
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x/size[0]+.5, l.vert.co.z/size[2]+.5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = obj(name, me, mat_)
    d = o.modifiers.new('relief', 'DISPLACE'); d.texture = ORN; d.texture_coords = 'UV'; d.strength = -strength; d.direction = 'Y'
    s = o.modifiers.new('thick', 'SOLIDIFY'); s.thickness = size[1]; s.offset = 1
    o.location = loc; apply_all(o); return o
def box(name, size, loc, material, bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True); o.data.materials.append(material)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; apply_all(o); return o
def revolve(name, prof, material, seg=96, sx=1., sy=1.):
    bm = bmesh.new(); rings = []
    for r, z in prof: rings.append([bm.verts.new((r*cos(2*pi*i/seg)*sx, r*sin(2*pi*i/seg)*sy, z)) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i+1) % seg], b[(i+1) % seg], b[i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return obj(name, me, material)
def skin(name, pts, material, subd=2, carve=.008):
    """Organic sculpture from a radius-weighted spine (skin + subdivision + carving noise)."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); vs = [bm.verts.new(p[0]) for p in pts]
    for a, b in zip(vs, vs[1:]): bm.edges.new((a, b))
    bm.to_mesh(me); bm.free(); o = obj(name, me, material); o.modifiers.new('skin', 'SKIN')
    for sv, p in zip(o.data.skin_vertices[0].data, pts): sv.radius = (p[1], p[1])
    o.data.skin_vertices[0].data[0].use_root = True
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = subd
    d = o.modifiers.new('carve', 'DISPLACE'); d.texture = stucci; d.strength = carve
    apply_all(o); return o

parts = []
W, D = 2.7, .95            # two-seat throne width/depth
# Lotus pedestal (elliptical, carved petals with per-petal variation)
parts.append(revolve('Lotus pedestal', [(0, 0), (1.0, 0), (1.04, .05), (.98, .09), (.9, .12), (.86, .2), (.92, .24), (.95, .28), (0, .28)], GOLD, sx=1.5, sy=.62))
for row, (rad, z, n, tilt) in enumerate([(1.0, .06, 34, .9), (.93, .15, 30, 1.15)]):
    for i in range(n):
        a = 2*pi*(i+.5*row)/n; bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1)
        p = bpy.context.object; p.data.materials.append(GOLD)
        p.scale = (.075*rng.uniform(.9, 1.1), .022, .11*rng.uniform(.92, 1.08))
        p.location = (rad*1.5*cos(a)*1.02, rad*.62*sin(a)*1.02, z+.03); p.rotation_euler = (tilt, 0, a+pi/2)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); parts.append(p)
# Seat box: teak carcass with gold ornament bands front and sides
parts.append(box('Teak seat carcass', (W, D, .42), (0, 0, .5), TEAK))
parts.append(relief_band('Seat front relief', (W-.1, .02, .26), (0, -D/2-.012, .5)))
for s in (-1, 1):
    b = relief_band('Seat side relief', (D-.12, .02, .26), (s*(W/2+.012), 0, .5)); b.rotation_euler.z = s*pi/2; parts.append(b)
parts.append(box('Gold seat moulding', (W+.08, D+.08, .05), (0, 0, .735), GOLD, .015))
parts.append(box('Gold base moulding', (W+.06, D+.06, .06), (0, 0, .3), GOLD, .015))
# Yali legs: front corners rear up as armrest supports; back legs are crouching lion legs
def yali(x, y, s):
    head = [((x, y, .28), .11), ((x, y-.02, .36), .07), ((x+.02*s, y-.03, .55), .085), ((x+.03*s, y-.05, .78), .11),
            ((x+.02*s, y-.07, .98), .12), ((x, y-.09, 1.14), .1), ((x, y-.14, 1.24), .085), ((x, y-.23, 1.27), .06),
            ((x, y-.30, 1.24), .045)]
    parts.append(skin('Yali body', head, GOLD))
    parts.append(skin('Yali horn', [((x, y-.07, 1.25), .03), ((x+.04*s, y-.02, 1.37), .022), ((x+.09*s, y+.05, 1.4), .016), ((x+.1*s, y+.09, 1.33), .01)], GOLD))
    parts.append(skin('Yali raised paw', [((x+.02*s, y-.08, .95), .05), ((x+.01*s, y-.2, .9), .04), ((x, y-.27, .82), .045)], GOLD))
    parts.append(skin('Yali tusk', [((x, y-.25, 1.2), .016), ((x, y-.3, 1.12), .01)], GOLD, 1))
def paw(x, y):
    parts.append(skin('Lion leg', [((x, y, .28), .1), ((x, y, .22), .06), ((x, y-.04, .15), .06), ((x, y-.07, .1), .09)], GOLD))
    for k in (-1, 0, 1): parts.append(skin('Lion claw', [((x+k*.045, y-.1, .1), .03), ((x+k*.05, y-.16, .07), .02)], GOLD, 1))
for s in (-1, 1):
    yali(s*(W/2-.08), -D/2+.06, s); paw(s*(W/2-.08), D/2-.08)
    # Scrolled armrest (teak core, gold cap) from yali head back to the backrest
    arm = [((s*(W/2-.08), -D/2+.02+.08*t, 1.08+.06*sin(pi*t)), .055) for t in np.linspace(0, 1, 6)] + [((s*(W/2-.08), D/2-.15, 1.1), .06)]
    parts.append(skin('Armrest scroll', arm, TEAK, 2, .004))
    parts.append(relief_band('Armrest gold band', (D-.25, .012, .06), (s*(W/2-.02), 0, 1.03), .006, (80, 8)))
    parts[-1].rotation_euler.z = s*pi/2
# Prabhavali backrest: cusped ogee outline, teak panel with gold border & jvala flame tongues
def outline(n=140):
    pts = []
    for i in range(n+1):
        t = i/n; x = (t-.5)*W
        top = 2.2+.55*(1-abs(2*t-1))**1.6+.06*sin(t*pi*14)
        pts.append((x, top))
    return pts
bm = bmesh.new(); top = outline(); bot = [bm.verts.new((x, 0, .76)) for x, _ in top]; tv = [bm.verts.new((x, 0, z)) for x, z in top]
for i in range(len(top)-1): bm.faces.new((bot[i], bot[i+1], tv[i+1], tv[i]))
bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.x-e.verts[1].co.x) < 1e-5], cuts=40)
uv = bm.loops.layers.uv.new()
for f in bm.faces:
    for l in f.loops: l[uv].uv = (l.vert.co.x/W+.5, (l.vert.co.z-.76)/1.6)
me = bpy.data.meshes.new('Backrest'); bm.to_mesh(me); bm.free(); back = obj('Teak prabhavali panel', me, TEAK)
carve = back.modifiers.new('carve', 'DISPLACE'); carve.texture = ORN; carve.texture_coords = 'UV'; carve.strength = -.012; carve.direction = 'Y'
sol = back.modifiers.new('thick', 'SOLIDIFY'); sol.thickness = .09; back.location = (0, D/2-.02, 0); apply_all(back); parts.append(back)
# Gold border following the outline, and flame tongues with varied size/lean
for i in range(len(top)-1):
    (x0, z0), (x1, z1) = top[i], top[i+1]
    parts.append(skin('Gold prabhavali rim', [((x0, D/2-.07, z0), .028), ((x1, D/2-.07, z1), .028)], GOLD, 1, .002))
for i in range(4, len(top)-4, 5):
    x, z = top[i]; lean = (x/W)*.6+rng.uniform(-.08, .08); h = rng.uniform(.13, .2)
    parts.append(skin('Jvala flame tongue', [((x, D/2-.07, z), .035), ((x+lean*h*.5, D/2-.07, z+h*.55), .022), ((x+lean*h, D/2-.07, z+h), .006)], GOLD, 1, .003))
for s in (-1, 1):
    parts.append(box('Gold backrest stile', (.09, .1, 1.5), (s*(W/2-.02), D/2-.06, 1.5), GOLD))
# Crown: kirtimukha from the project's carved relief scans (gilded)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/royal-stage/relief-variants.meshopt.glb'))
rel = [o for o in bpy.context.selected_objects if o.type == 'MESH']
for o in rel[1:]: bpy.data.objects.remove(o, do_unlink=True)
crown = rel[0]; mw = crown.matrix_world.copy(); crown.parent = None; crown.matrix_world = mw
for o in list(bpy.data.objects):
    if o.type == 'EMPTY': bpy.data.objects.remove(o, do_unlink=True)
crown.data.materials.clear(); crown.data.materials.append(GOLD)
bpy.context.view_layer.objects.active = crown; crown.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bb = [Vector(c) for c in crown.bound_box]; c = sum(bb, Vector())/8; zmin = min(v.z for v in bb)
crown.data.transform(Matrix.Translation(-Vector((c.x, c.y, zmin))))
s = .5/crown.dimensions.z; crown.scale = (s, s, s); crown.location = (0, D/2-.11, 2.62); parts.append(crown); apply_all(crown)
bpy.ops.object.transform_apply(scale=True)

# ---------- bake: high-res master -> runtime mesh ----------
bpy.ops.object.select_all(action='DESELECT')
for p in parts: p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); hi = bpy.context.object; hi.name = 'Simhasana HIGH master'
print('HIGH tris', sum(len(p.vertices)-2 for p in hi.data.polygons), flush=True)
lo = hi.copy(); lo.data = hi.data.copy(); scene.collection.objects.link(lo); lo.name = 'Simhasana runtime'
bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True); bpy.context.view_layer.objects.active = lo
tris = sum(len(p.vertices)-2 for p in lo.data.polygons)
dm = lo.modifiers.new('runtime', 'DECIMATE'); dm.ratio = min(1, 22000/tris); bpy.ops.object.modifier_apply(modifier=dm.name)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
print('LOW tris', sum(len(p.vertices)-2 for p in lo.data.polygons), flush=True)
R = 1024
imgs = {k: bpy.data.images.new(f'simhasana_{k}', R, R, float_buffer=False, is_data=k != 'color') for k in ('color', 'normal', 'rough', 'metal')}
bake = bpy.data.materials.new('Simhasana baked'); bake.use_nodes = True; lo.data.materials.clear(); lo.data.materials.append(bake)
node = bake.node_tree.nodes.new('ShaderNodeTexImage'); bake.node_tree.nodes.active = node
prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'METAL'; prefs.get_devices()
for d in prefs.devices: d.use = d.type == 'METAL'
scene.cycles.device = 'GPU'; scene.cycles.samples = 16
rb = scene.render.bake; rb.use_selected_to_active = True; rb.cage_extrusion = .03; rb.max_ray_distance = .08; rb.margin = 6
bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
def do(kind, key, **kw):
    node.image = imgs[key]; bpy.ops.object.bake(type=kind, **kw)
do('NORMAL', 'normal'); do('ROUGHNESS', 'rough')
# Albedo via emission: metals have zero diffuse colour, so route Base Color into Emission.
for m in (GOLD, TEAK):
    nt_ = m.node_tree; p = nt_.nodes['Principled BSDF']; bc = p.inputs['Base Color']
    if bc.links: nt_.links.new(bc.links[0].from_socket, p.inputs['Emission Color'])
    else: p.inputs['Emission Color'].default_value = bc.default_value[:]
    p.inputs['Emission Strength'].default_value = 1
do('EMIT', 'color')
for m in (GOLD, TEAK):
    nt_ = m.node_tree; p = nt_.nodes['Principled BSDF']
    for l in list(p.inputs['Emission Color'].links): nt_.links.remove(l)
# Metallic via emission bake (Principled metallic -> emission strength 1)
for m in (GOLD, TEAK):
    p = m.node_tree.nodes['Principled BSDF']; mv = p.inputs['Metallic'].default_value
    p.inputs['Emission Color'].default_value = (mv, mv, mv, 1); p.inputs['Emission Strength'].default_value = 1
do('EMIT', 'metal')
# Gold carries diffuse colour on the Metallic path; DIFFUSE colour pass of metals is its base colour already.
def arr(i): a = np.empty(R*R*4, np.float32); i.pixels.foreach_get(a); return a.reshape(R, R, 4)
orm = np.ones((R, R, 4), np.float32); orm[..., 1] = arr(imgs['rough'])[..., 0]; orm[..., 2] = arr(imgs['metal'])[..., 0]
ormi = bpy.data.images.new('simhasana_orm', R, R, is_data=True); ormi.pixels.foreach_set(orm.ravel())
for k, i in [('color', imgs['color']), ('normal', imgs['normal']), ('orm', ormi)]:
    i.filepath_raw = str(OUT/f'simhasana-{k}.png'); i.file_format = 'PNG'; i.save(); i.pack()
nt = bake.node_tree; p = nt.nodes['Principled BSDF']; nt.nodes.remove(node)
def tex(i, data):
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = i
    if data: i.colorspace_settings.name = 'Non-Color'
    return t
c = tex(imgs['color'], False); nt.links.new(c.outputs['Color'], p.inputs['Base Color'])
o_ = tex(ormi, True); sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(o_.outputs['Color'], sep.inputs[0])
nt.links.new(sep.outputs[1], p.inputs['Roughness']); nt.links.new(sep.outputs[2], p.inputs['Metallic'])
n = tex(imgs['normal'], True); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
hi.hide_render = hi.hide_viewport = True; hi['renderOnly'] = True

# ---------- velvet cushions (Poly Haven velour_velvet, CC0) ----------
vel = bpy.data.materials.new('Crimson velvet | Poly Haven velour_velvet'); vel.use_nodes = True
vn = vel.node_tree; vp = vn.nodes['Principled BSDF']
def ph(file, data):
    i = bpy.data.images.load(str(TEX/'velour_velvet'/file)); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    t = vn.nodes.new('ShaderNodeTexImage'); t.image = i; return t
dif = ph('Diffuse.jpg', False); mix = vn.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
mix.inputs['B'].default_value = (.62, .03, .05, 1); vn.links.new(dif.outputs['Color'], mix.inputs['A']); vn.links.new(mix.outputs['Result'], vp.inputs['Base Color'])
arm = ph('arm.jpg', True); sp = vn.nodes.new('ShaderNodeSeparateColor'); vn.links.new(arm.outputs['Color'], sp.inputs[0]); vn.links.new(sp.outputs[1], vp.inputs['Roughness'])
nor = ph('nor_gl.jpg', True); nmp = vn.nodes.new('ShaderNodeNormalMap'); vn.links.new(nor.outputs['Color'], nmp.inputs['Color']); vn.links.new(nmp.outputs['Normal'], vp.inputs['Normal'])
vp.inputs['Sheen Weight'].default_value = 1; vp.inputs['Sheen Tint'].default_value = (1, .45, .45, 1); vp.inputs['Sheen Roughness'].default_value = .35
def cushion(name, size, loc, tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); c = bpy.context.object; c.name = name; c.scale = size
    bpy.ops.object.transform_apply(scale=True); c.rotation_euler.x = tilt
    b = c.modifiers.new('b', 'BEVEL'); b.width = min(size)*.45; b.segments = 6
    s = c.modifiers.new('s', 'SUBSURF'); s.levels = 1
    d = c.modifiers.new('puff', 'DISPLACE'); t = bpy.data.textures.new('puff', 'CLOUDS'); t.noise_scale = .4; d.texture = t; d.strength = .012
    apply_all(c); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.cube_project(cube_size=.6)
    bpy.ops.object.mode_set(mode='OBJECT'); c.data.materials.append(vel)
    dm = c.modifiers.new('runtime', 'DECIMATE'); dm.ratio = .35; apply_all(c); return c
cushion('Crimson velvet seat cushion', (W-.32, D-.2, .14), (0, -.04, .82))
cushion('Crimson velvet back cushion', (W-.5, .14, .9), (0, D/2-.17, 1.38), -.12)

bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'simhasana-master.blend'), compress=True)
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
    if o.type == 'MESH' and not o.get('renderOnly'): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'simhasana.glb'), export_format='GLB', use_selection=True, export_apply=True)
if RENDER:
    w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True
    env = w.node_tree.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(str(ROOT/'assets/env/evening_museum_courtyard_1k.hdr'))
    w.node_tree.links.new(env.outputs['Color'], w.node_tree.nodes['Background'].inputs['Color'])
    for loc, e in [((-2, -3, 3.5), 260), ((2.5, -2.5, 2), 120), ((0, -1.5, 3.2), 90)]:
        l = bpy.data.lights.new('k', 'POINT'); l.energy = e; l.color = (1, .72, .45); l.shadow_soft_size = .3
        lo_ = bpy.data.objects.new('k', l); lo_.location = loc; scene.collection.objects.link(lo_)
    cd = bpy.data.cameras.new('c'); cd.lens = 42; cam = bpy.data.objects.new('c', cd); scene.collection.objects.link(cam); scene.camera = cam
    cam.location = (-1.6, -5.2, 1.55); cam.rotation_euler = (Vector((0, 0, 1.35))-cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.view_settings.view_transform = 'AgX'; scene.cycles.samples = 96; scene.render.resolution_x, scene.render.resolution_y = 1200, 900
    scene.render.filepath = str(OUT/'simhasana-cycles.png'); bpy.ops.render.render(write_still=True)
