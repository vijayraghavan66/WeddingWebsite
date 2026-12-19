"""Royal Tamil kalyana mandapam master (replaces royal_stone_mandapam for the stage).
Original geometry; materials reuse the licensed CC0 granite/teak scans already shipped in
heritage-kit.meshopt.glb plus the project's own silk texture. Blender: front -Y, floor Z=0.
Footprint matches the runtime: carved scan pillars at (+-3.24, +-1.62), vilakku at
(+-3.45,-2.15)/(+-4.06,-1.0), runtime floral arch on the thiruvachi (r~2.08, y~1.4).
Usage: blender -b -t 0 --python blender/royal_kalyana_mandapam.py [-- --no-render]
"""
import bpy, math, pathlib, random, sys
from array import array
from mathutils import Vector
from math import sin, cos, pi
ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT/'assets/royal-kalyana'; OUT.mkdir(exist_ok=True)
RENDER = '--no-render' not in sys.argv
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
random.seed(7)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/reconstruction/heritage-kit.meshopt.glb'))
kit = {m.name: m.copy() for m in bpy.data.materials if m.name in ('Weathered granite | PBR', 'Aged teak | scanned rough wood')}
for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o, do_unlink=True)

def tinted(name, source, tint):
    m = kit[source].copy(); m.name = name
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for link in list(p.inputs['Base Color'].links):
        n = link.from_node
        if n.type == 'TEX_IMAGE' and n.image:
            im = n.image.copy(); im.name = name+' | albedo'
            px = array('f', [0.0])*(im.size[0]*im.size[1]*4); n.image.pixels.foreach_get(px)
            for i in range(0, len(px), 4): px[i] *= tint[0]; px[i+1] *= tint[1]; px[i+2] *= tint[2]
            im.pixels.foreach_set(px); im.pack(); n.image = im
    return m

def material(name, color, rough=.6, metal=0., image=None, tint=None, sheen=0., grain=.02, bump=.15):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.diffuse_color = (*color, 1)
    nd = m.node_tree.nodes; ln = m.node_tree.links; p = nd['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal; p.inputs['Sheen Weight'].default_value = sheen
    if image:
        t = nd.new('ShaderNodeTexImage'); src = bpy.data.images.load(str(ROOT/'assets'/image), check_existing=True)
        im = src.copy(); im.name = name+' | albedo'
        if tint:
            px = array('f', [0.0])*(im.size[0]*im.size[1]*4); src.pixels.foreach_get(px)
            for i in range(0, len(px), 4): px[i] *= tint[0]; px[i+1] *= tint[1]; px[i+2] *= tint[2]
            im.pixels.foreach_set(px)
        im.pack(); t.image = im; ln.new(t.outputs['Color'], p.inputs['Base Color'])
    nz = nd.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.0/max(grain, .002); nz.inputs['Detail'].default_value = 4
    b = nd.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = grain*.3
    ln.new(nz.outputs['Fac'], b.inputs['Height']); ln.new(b.outputs['Normal'], p.inputs['Normal'])
    return m

granite = material('Kalyana granite', (.62, .58, .52), .62, image='texture-stone.png', tint=(.95, .9, .82), grain=.01, bump=.3)
graniteDark = material('Polished black granite', (.12, .115, .11), .22, image='texture-stone.png', tint=(.22, .21, .2), grain=.01, bump=.08)
teak = tinted('Carved temple teak | scanned PBR', 'Aged teak | scanned rough wood', (.70, .44, .26))
gold = material('Burnished gold leaf on copper', (1.0, .66, .26), .26, 1.0, grain=.006, bump=.25)
brass = material('Antique temple brass', (.72, .46, .17), .36, 1.0, grain=.01)
silkRed = material('Kanchipuram crimson silk', (.36, .02, .04), .48, image='texture-silk.png', tint=(.42, .035, .05), sheen=.8, grain=.003, bump=.05)
silkMaroon = material('Maroon silk velvet', (.16, .01, .025), .6, image='texture-silk.png', tint=(.2, .02, .035), sheen=.9, grain=.003, bump=.05)
silkGold = material('Zari silk border', (.82, .5, .14), .35, .55, image='texture-silk.png', tint=(1., .72, .3), sheen=.5, grain=.003, bump=.08)
jasmine = material('Fresh jasmine buds', (.90, .86, .72), .55, sheen=.4, grain=.002)
marigold = material('Saffron marigold', (.92, .36, .03), .6, sheen=.35, grain=.002)
rose = material('Deep red rose', (.42, .015, .03), .55, sheen=.45, grain=.002)
leaf = material('Mango and banana leaf', (.08, .20, .04), .55, grain=.008)
cord = material('Garland cord', (.16, .2, .06), .8)

# ---------------- geometry helpers ----------------
def mesh(name, v, f, mat, uvs=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(mat)
    uv = me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth = smooth
        ax = max(range(3), key=lambda q: abs(p.normal[q])); a, b = [i for i in range(3) if i != ax]
        for li in p.loop_indices:
            k = me.loops[li].vertex_index; co = me.vertices[k].co
            uv.data[li].uv = uvs[k] if uvs else (co[a]*.42, co[b]*.42)
    return o

def box(name, loc, dim, mat, bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.dimensions = dim
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(mat)
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL'); m.width = bevel; m.segments = 2
        o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    return o

def molding(name, z, profile, mat, cx=0, cy=0):
    v = []; f = []
    for w, d, h in profile: v += [(cx-w/2, cy-d/2, z+h), (cx+w/2, cy-d/2, z+h), (cx+w/2, cy+d/2, z+h), (cx-w/2, cy+d/2, z+h)]
    for j in range(len(profile)-1):
        for i in range(4): f.append((j*4+i, j*4+(i+1) % 4, (j+1)*4+(i+1) % 4, (j+1)*4+i))
    f += [(3, 2, 1, 0), tuple(range(len(v)-4, len(v)))]
    return mesh(name, v, f, mat)

def lathe(name, x, y, z, prof, mat, seg=24):
    v = []; f = []
    for r, h in prof: v += [(x+r*cos(2*pi*i/seg), y+r*sin(2*pi*i/seg), z+h) for i in range(seg)]
    for j in range(len(prof)-1):
        for i in range(seg): f.append((j*seg+i, j*seg+(i+1) % seg, (j+1)*seg+(i+1) % seg, (j+1)*seg+i))
    return mesh(name, v, f, mat, smooth=True)

def tube(name, pts, mat, r=.02, res=2):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res
    sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for p, c in zip(sp.points, pts): p.co = (*c, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(mat); return o

def sheet(name, fn, mat, nu, nv):
    v = []; f = []; uv = []
    for j in range(nv+1):
        for i in range(nu+1): v.append(fn(i/nu, j/nv)); uv.append((i/nu*2, j/nv*2))
    for j in range(nv):
        for i in range(nu): a = j*(nu+1)+i; f.append((a, a+1, a+nu+2, a+nu+1))
    o = mesh(name, v, f, mat, uv, True)
    s = o.modifiers.new('thickness', 'SOLIDIFY'); s.thickness = .012
    return o

def flowers(name, spots, mat, petals, length, layers=2):
    """Batched petal rosettes: (x,y,z,r,phase). Each petal is a cupped tapered strip."""
    v = []; f = []
    for x, y, z, r, ph in spots:
        for L in range(layers):
            n = petals+L*3; ln = r*length*(1-.25*L)
            for j in range(n):
                a = 2*pi*j/n+ph+L*.4; dx, dz = cos(a), sin(a); px, pz = -dz, dx; s = len(v)
                for t in (0, .3, .65, 1):
                    w = ln*(.02+.3*sin(pi*t)**.8); cup = -(.25+.35*L)*ln*t*t
                    for sd in (-1, 1): v.append((x+dx*ln*t+px*w*sd, y+cup, z+dz*ln*t+pz*w*sd))
                for k in range(3): q = s+k*2; f.append((q, q+2, q+3, q+1))
    return mesh(name, v, f, mat, smooth=True)

# ---------------- adhisthana: three-tier moulded granite base ----------------
box('Temple court flagstones', (0, 0, -.08), (40, 44, .16), granite, .01)
molding('Upana and jagati', 0, [(9.2, 5.9, 0), (9.2, 5.9, .07), (9.0, 5.7, .09), (9.0, 5.7, .15)], graniteDark)
molding('Kumuda roll moulding', .15, [(9.0, 5.7, 0), (9.12, 5.82, .05), (9.12, 5.82, .12), (8.9, 5.6, .16)], granite)
molding('Pattika band', .31, [(8.7, 5.4, 0), (8.7, 5.4, .05), (8.86, 5.56, .07), (8.86, 5.56, .13)], granite)
box('Polished granite dais floor', (0, 0, .44-.005), (8.84, 5.54, .01), graniteDark, 0)
for i in range(3):
    box('Granite processional step', (0, -3.05-i*.3, .33-i*.11), (3.4+.4*i, .34, .11+.11*i), granite, .012)
for s in (-1, 1):  # yali-less balustrade: carved elephant-trunk parapets flanking the steps
    pts = [(s*(1.82+.03*t), -3.0-.95*t, .44+.42*(1-t)**1.6) for t in [j/24 for j in range(25)]]
    box('Granite stair wing', (s*1.85, -3.45, .3), (.22, .95, .6), granite, .03)
    lathe('Parapet kalasa', s*1.82, -3.0, .86, [(.05, 0), (.11, .06), (.09, .16), (.04, .22), (0, .3)], brass)

# carpet runner with zari borders
box('Kanchipuram silk runner', (0, -.5, .448), (2.2, 4.6, .012), silkRed, .004)
for s in (-1, 1):
    box('Zari runner border', (s*1.04, -.5, .456), (.1, 4.6, .006), silkGold, 0)

# ---------------- throne platform (simhasana peetam) ----------------
y0 = .55
molding('Simhasana peetam', .44, [(3.8, 1.9, 0), (3.8, 1.9, .06), (3.6, 1.7, .1), (3.6, 1.7, .26), (3.86, 1.94, .3), (3.86, 1.94, .36)], teak, 0, y0)
for i in range(15):
    x = -1.68+i*.24
    tube('Gilded peetam lotus band', [(x+.08*cos(t*pi/10), y0-.86, .62+.05*sin(t*pi/10)) for t in range(11)], gold, .011)
tube('Peetam gold fillet', [(-1.9, y0-.95, .78), (1.9, y0-.95, .78)], gold, .014)
tube('Peetam gold fillet', [(-1.9, y0-.95, .47), (1.9, y0-.95, .47)], gold, .014)

# Throne: gilded frame, crimson upholstery, lion-paw legs, high crested back
ts = .80
box('Throne seat frame', (0, y0, ts+.06), (2.7, 1.05, .16), teak, .04)
box('Crimson silk seat cushion', (0, y0-.03, ts+.2), (2.56, .95, .14), silkRed, .06)
for x in (-.66, .66):
    tube('Cushion zari piping', [(x-.6, y0-.5, ts+.24), (x+.6, y0-.5, ts+.24)], gold, .012)
for x in (-1.25, 1.25):
    for yy in (-.42, .42):
        lathe('Lion-paw gilded leg', x, y0+yy, ts-.36, [(.1, 0), (.13, .04), (.08, .12), (.06, .22), (.09, .3), (.07, .36)], gold, 20)
def back(u, v):
    x = (u-.5)*2.6; top = 2.55+.6*cos(x*pi/2.6)**2
    return (x, y0+.45+.06*sin(pi*u)*v, ts+.25+v*(top-ts-.25))
sheet('Tufted crimson throne back', back, silkRed, 48, 30)
for e in (0, 1): tube('Gilded throne stile', [back(e, j/30) for j in range(31)], gold, .07)
crest = [back(j/80, 1) for j in range(81)]
tube('Gilded throne crest', [(a, b-.02, c+.04) for a, b, c in crest], gold, .085)
# flame-tongue crown (jvala) on the crest
for j in range(1, 20):
    a, b, c = back(j/20, 1); h = .16+.1*cos((j/20-.5)*pi)
    tube('Jvala flame tongue', [(a-.05, b-.03, c+.08), (a-.01, b-.03, c+.08+h*.6), (a+.02, b-.03, c+.08+h), (a+.05, b-.03, c+.08)], gold, .018)
for x in (-1.3, 1.3):  # scroll arms ending in lotus bosses
    arm = [(x, y0-.5+t*.95, ts+.26+.36*sin(pi*t*.9)+.1*t) for t in [j/36 for j in range(37)]]
    tube('Gilded scroll armrest', arm, gold, .07)
    lathe('Armrest lotus boss', x, y0-.52, ts+.2, [(.0, 0), (.1, .02), (.13, .08), (.09, .14), (0, .17)], gold)
for r in (.26, .18):
    tube('Back lotus medallion', [(r*cos(2*pi*j/64), y0+.38, 1.95+r*sin(2*pi*j/64)) for j in range(65)], gold, .02)
for j in range(12):
    a = j*pi/6; tube('Medallion petal', [(.08*cos(a), y0+.38, 1.95+.08*sin(a)), (.17*cos(a), y0+.37, 1.95+.17*sin(a))], gold, .016)

# ---------------- thiruvachi (prabhavali) arch behind the throne ----------------
ay = 1.42; ac = 2.81
def arc(r, n, y=ay): return [(r*cos(pi*i/n), y, ac+r*sin(pi*i/n)) for i in range(n+1)]
for x in (-2.08, 2.08): box('Thiruvachi gilded post', (x, ay, ac/2+.22), (.2, .2, ac-.0), gold, .03)
tube('Thiruvachi outer rim', arc(2.12, 96), gold, .09)
tube('Thiruvachi inner rim', arc(1.9, 96), gold, .05)
tube('Thiruvachi bead line', arc(2.01, 96, ay-.05), brass, .025)
for i in range(1, 44):  # radiating flame tongues
    t = pi*i/44; d = Vector((cos(t), 0, sin(t))); n = Vector((-sin(t), 0, cos(t))); base = Vector((0, ay, ac))+2.17*d
    tube('Thiruvachi jvala', [tuple(base-.06*n), tuple(base+.13*d-.03*n), tuple(base+.26*d+.02*n), tuple(base+.06*n)], gold, .02)
lathe('Kirtimukha crown boss', 0, ay-.05, ac+2.12, [(0, -.2), (.2, -.1), (.24, .05), (.16, .2), (.07, .32), (0, .42)], gold, 28)
# deep maroon silk tapestry filling the arch, with zari lattice
def tap(u, v):
    x = (u-.5)*3.8; lim = ac+math.sqrt(max(0, 1.9**2-x*x)) if abs(x) < 1.9 else ac
    return (x, ay+.12+.025*cos(u*40*pi), .44+v*(lim-.44))
sheet('Maroon silk tapestry', tap, silkMaroon, 64, 36)
for i in range(1, 8):
    x = -1.9+i*.475; top = ac+math.sqrt(max(0, 1.9**2-x*x))
    tube('Zari pleat line', [(x, ay+.08, .5), (x, ay+.08, top-.05)], silkGold, .008)

# ---------------- rear wall with carved niches ----------------
box('Rear granite wall', (0, 2.45, 2.45), (8.6, .32, 4.0), granite, .02)
for z in (.62, 1.0, 4.05, 4.3): box('Wall cornice course', (0, 2.27, z), (8.7, .12, .1), granite, .015)
for s in (-1, 1):
    for x in (2.75, 3.7):
        xx = s*x
        box('Devakoshta niche recess', (xx, 2.3, 2.3), (.62, .04, 1.7), graniteDark, 0)
        box('Niche pilaster', (xx-.36, 2.24, 2.3), (.1, .12, 1.9), granite, .015)
        box('Niche pilaster', (xx+.36, 2.24, 2.3), (.1, .12, 1.9), granite, .015)
        tube('Niche torana', [(xx+.42*cos(pi*i/20), 2.2, 3.25+.32*sin(pi*i/20)) for i in range(21)], granite, .05)
        lathe('Niche brass lamp', xx, 2.15, 1.45, [(0, 0), (.1, .01), (.12, .05), (.03, .08), (.03, .4), (.12, .46), (.0, .5)], brass)

# ---------------- gilded canopy (vimana) on the granite entablature ----------------
molding('Granite uttira beam', 4.1, [(7.6, 4.7, 0), (7.6, 4.7, .2), (7.9, 5.0, .28), (7.9, 5.0, .42)], granite)
molding('Kapota cornice', 4.52, [(8.0, 5.1, 0), (8.5, 5.6, .12), (8.6, 5.7, .22), (8.2, 5.3, .3)], granite)
for i in range(13):  # kudu arches along the cornice front
    x = -3.6+i*.6
    tube('Kudu horseshoe arch', [(x+.17*cos(pi*k/14-.25), -2.83, 4.62+.17*sin(pi*k/14-.25)) for k in range(15)], granite, .03)
# fluted gold barrel roof (curved shell) over the throne
def shell(u, v):
    x = (u-.5)*6.6; y = (v-.5)*3.9; z = 4.82+.9*math.sqrt(max(0, 1-(2*y/3.9)**2))
    return (x, y, z+.018*cos(u*120*pi))
sheet('Gilded fluted vimana roof', shell, gold, 120, 24)
for s in (-1, 1):  # gable ends: kirtimukha shala-shikhara
    pts = [(s*3.3, (k/40-.5)*3.9, 4.82+.9*math.sqrt(max(0, 1-(2*(k/40-.5))**2))) for k in range(41)]
    tube('Shala gable gilded rim', pts, gold, .07)
    lathe('Gable kirtimukha disc', s*3.36, 0, 5.62, [(0, -.25), (.26, -.18), (.3, .0), (.26, .18), (0, .25)], gold, 24).rotation_euler = (0, pi/2, 0)
for i, x in enumerate([-2.6, -1.3, 0, 1.3, 2.6]):  # stupi kalasam finials on the ridge
    s = 1.3 if i == 2 else 1.0
    lathe('Gold stupi kalasam', x, 0, 5.7, [(.0, 0), (.17*s, .02), (.21*s, .13*s), (.15*s, .24*s), (.08*s, .3*s), (.12*s, .36*s), (.05*s, .46*s), (.07*s, .55*s), (0, .72*s)], gold, 24)
# ceiling: carved lotus panel visible from the low approach
box('Teak coffered ceiling', (0, 0, 4.12), (7.4, 4.5, .04), teak, 0)
for r in (.5, .8, 1.1):
    tube('Ceiling lotus ring', [(r*cos(2*pi*j/72), -.2, 4.09+0*j) for j in range(73)] if False else [(r*cos(2*pi*j/72), -.2+r*.6*sin(2*pi*j/72), 4.09) for j in range(73)], gold, .02)

# ---------------- hanging thookku vilakku and bell chains ----------------
for x in (-2.0, 2.0):
    tube('Brass lamp chain', [(x, -1.6, 4.1), (x, -1.6, 3.15)], brass, .012)
    lathe('Thookku vilakku', x, -1.6, 2.92, [(0, 0), (.06, .02), (.16, .1), (.2, .18), (.17, .21), (.05, .22), (.04, .28), (.08, .32), (0, .36)], brass, 24)

# ---------------- garlands: marigold-jasmine strings + front toran ----------------
jas = []; mar = []; ros = []
for i in range(34):  # dense vertical strings hanging behind the front beam
    x = -3.0+i*(6.0/33)
    if abs(x) < 1.0: continue  # keep the throne sightline open
    L = 1.2+.5*abs(sin(i*1.7)); pts = [(x, -2.45, 4.1-L*t) for t in [k/24 for k in range(25)]]
    tube('Garland string', pts, cord, .006, 1)
    for k, (px, py, pz) in enumerate(pts[1::2]):
        (mar if (k+i) % 3 else jas).append((px, py-.02, pz, .045, i*.7+k))
top = [(-3.6+7.2*u, -2.92, 4.48-.5*4*u*(1-u)) for u in [i/90 for i in range(91)]]
tube('Toran cord', top, cord, .012)
for i, (x, y, z) in enumerate(top):
    (ros if i % 6 == 0 else mar if i % 2 else jas).append((x, y-.02, z, .06, .37*i))
for i in range(0, 91, 6):  # mango-leaf pendants on the toran
    x, y, z = top[i]
    def blade(u, v, x=x, z=z): return (x+(u-.5)*.09*sin(pi*v), y-.01, z-.04-.26*v)
    sheet('Mango leaf pendant', blade, leaf, 2, 6)
for s in (-1, 1):  # swags of jasmine wound around the pillar fronts
    for k in range(40):
        t = k/39; a = t*6*pi
        jas.append((s*3.24+.36*cos(a), -1.62-.36*abs(sin(a))-.12, .9+3.0*t, .04, a))
flowers('Jasmine garlands', jas, jasmine, 7, .8)
flowers('Marigold garlands', mar, marigold, 14, .7, 3)
flowers('Rose clusters', ros, rose, 9, .7, 3)

# ---------------- silk drapes tied back at the front pillars ----------------
for s in (-1, 1):
    def drape(u, v, s=s):
        return (s*(3.75+.35*u)+.04*sin(u*14*pi), -2.62-.05*cos(u*14*pi), 4.1-3.66*v*(1-.08*sin(pi*u)))
    sheet('Hanging crimson silk drape', drape, silkRed, 28, 20)
# ---------------- banana plants and sugarcane flanking the steps ----------------
for s in (-1, 1):
    for n in range(3):
        bx = s*(4.15+.2*n); by = -2.4+.3*n; h = 1.9+.35*n
        tube('Banana pseudostem', [(bx, by, .44), (bx+.03, by, .44+h*.6), (bx+s*.06, by+.05, .44+h)], leaf, .06, 3)
        for j in range(6):
            a = j*2.4+n; L = 1.0+.4*random.random(); w = .2+.08*random.random(); dx, dy = cos(a), sin(a)
            def blade(u, v, bx=bx, by=by, h=h, a=a, L=L, w=w, dx=dx, dy=dy):
                sp = (u-.5)*2*w*sin(pi*v)**.7; d = L*v; z = .44+h+.8*sin(pi*v*.8)-.25*v*v
                return (bx+dx*d-dy*sp, by+dy*d+dx*sp, z-.2*abs(sp))
            sheet('Banana leaf', blade, leaf, 6, 18)
    for k in range(0):
        tube('Sugarcane stalk', [(s*(3.0+.08*k), -2.75, .44), (s*(3.05+.08*k), -2.75, 3.6+.2*k)], cord, .025)

# ---------------- ritual brass on the dais ----------------
for s in (-1, 1):
    x = s*2.4
    box('Teak offering chowki', (x, -1.25, .6), (.7, .6, .32), teak, .03)
    lathe('Brass thambalam', x, -1.25, .77, [(0, 0), (.24, 0), (.28, .03), (.27, .055), (0, .03)], brass, 40)
    lathe('Purna kumbham', x, -1.25, .82, [(.1, 0), (.17, .04), (.2, .15), (.15, .27), (.09, .31), (.13, .35), (.08, .37)], brass, 32)
    flowers('Kumbham mango crown', [(x, -1.25, 1.22, .12, s)], leaf, 8, 1.4, 1)
    flowers('Coconut-top marigold', [(x+.12*cos(k), -1.38+.1*sin(k), .9, .05, k) for k in range(6)], marigold, 12, .7)

# ---------------- render setup (Cycles on Apple Metal) ----------------
scene = bpy.context.scene; scene.render.engine = 'CYCLES'
scene.cycles.samples = 96; scene.cycles.use_denoising = True
scene.cycles.max_bounces = 8; scene.cycles.diffuse_bounces = 4; scene.cycles.glossy_bounces = 4
prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'METAL'; prefs.get_devices()
metal = [d for d in prefs.devices if d.type == 'METAL']
for d in prefs.devices: d.use = d.type == 'METAL'
scene.cycles.device = 'GPU' if metal else 'CPU'
print('Kalyana mandapam device:', [(d.name, d.type, d.use) for d in prefs.devices], flush=True)
w = scene.world; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
sky = nt.nodes.new('ShaderNodeTexGradient'); ramp = nt.nodes.new('ShaderNodeValToRGB'); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord')
mp.inputs['Rotation'].default_value = (0, -pi/2, 0)
ramp.color_ramp.elements[0].color = (.95, .45, .16, 1); ramp.color_ramp.elements[1].color = (.10, .13, .30, 1)
nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], sky.inputs['Vector'])
nt.links.new(sky.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = .6

def area(name, loc, target, power, size, color):
    bpy.ops.object.light_add(type='AREA', location=loc); o = bpy.context.object; o.name = name
    o.data.energy = power; o.data.shape = 'DISK'; o.data.size = size; o.data.color = color
    o.rotation_euler = (Vector(target)-o.location).to_track_quat('-Z', 'Y').to_euler(); o['renderOnly'] = True
area('Low dusk sun through the court', (-7, -8, 5.5), (0, 0, 2), 3200, 4, (1, .62, .34))
area('Sky fill', (5, -6, 7), (0, 0, 2), 900, 7, (.55, .66, 1))
area('Silk and gold rim', (0, 5, 7), (0, 1, 2.5), 900, 4, (1, .55, .25))
area('Throne key', (0, -5, 4.5), (0, .6, 1.9), 650, 2.5, (1, .78, .55))

renderOnly = []
def import_one(path, root_name):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(path))
    added = [o for o in bpy.data.objects if o not in before]
    root = next(o for o in added if o.name.startswith(root_name) and o.type == 'EMPTY')
    m = next(o for o in added if o.parent == root and o.type == 'MESH'); mw = m.matrix_world.copy(); m.parent = None; m.matrix_world = mw
    bpy.context.view_layer.objects.active = m; m.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); m.select_set(False)
    for o in added:
        if o != m: bpy.data.objects.remove(o, do_unlink=True)
    m.hide_render = True; m['renderOnly'] = True; return m
pillar = import_one(ROOT/'assets/royal-lighting/pillar-lit.meshopt.glb', 'PillarLit')
lamp = import_one(ROOT/'assets/reconstruction/heritage-kit.meshopt.glb', 'Lamp')
for x in (-3.24, 3.24):  # runtime adds these; render-only here to judge composition
    for rz in (-1.62, 1.62):
        q = pillar.copy(); bpy.context.collection.objects.link(q); q.location = (x, -rz, .68); q.scale = (1.4, 1.3, .89)
        q.rotation_euler.z = pi if rz < 0 else 0; q.hide_render = False; q['renderOnly'] = True
flame = bpy.data.materials.new('Vilakku flame'); flame.use_nodes = True; fn = flame.node_tree.nodes; fn.clear()
em = fn.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1, .42, .1, 1); em.inputs['Strength'].default_value = 25
out = fn.new('ShaderNodeOutputMaterial'); flame.node_tree.links.new(em.outputs[0], out.inputs[0])
for x, y, sc in [(-3.45, -2.15, 1.12), (3.45, -2.15, 1.12), (-4.06, -1.0, .85), (4.06, -1.0, .85)]:
    q = lamp.copy(); bpy.context.collection.objects.link(q); q.location = (x, y, .44); q.scale = (sc,)*3; q.hide_render = False; q['renderOnly'] = True
    bowl = .44+.79*sc
    for k in range(5):
        a = k*2*pi/5; bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=1, location=(x+.17*sc*cos(a), y+.17*sc*sin(a), bowl+.08*sc))
        f = bpy.context.object; f.scale = (.025*sc, .025*sc, .08*sc); f.data.materials.append(flame); f['renderOnly'] = True
    L = bpy.data.lights.new('Vilakku glow', 'POINT'); L.energy = 60*sc; L.color = (1, .45, .16); L.shadow_soft_size = .25
    o = bpy.data.objects.new('Vilakku glow', L); bpy.context.collection.objects.link(o); o.location = (x, y, bowl+.1); o['renderOnly'] = True
for x in (-2.0, 2.0):
    L = bpy.data.lights.new('Hanging lamp glow', 'POINT'); L.energy = 40; L.color = (1, .5, .2); L.shadow_soft_size = .15
    o = bpy.data.objects.new('Hanging lamp glow', L); bpy.context.collection.objects.link(o); o.location = (x, -1.6, 3.2); o['renderOnly'] = True

scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = .1
scene.render.resolution_x = 1280; scene.render.resolution_y = 960
bpy.ops.object.camera_add(location=(0, -13.5, 2.6)); cam = bpy.context.object; scene.camera = cam; cam.data.lens = 38
cam.rotation_euler = (Vector((0, 0, 2.5))-cam.location).to_track_quat('-Z', 'Y').to_euler(); cam['renderOnly'] = True
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'mandapam-master.blend'), compress=True)

bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
    if o.type in ('MESH', 'CURVE') and not o.get('renderOnly'): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'mandapam.glb'), export_format='GLB', use_selection=True, export_apply=True, export_materials='EXPORT')
if RENDER:
    for name, loc, look, lens in [('hero', (0, -13.5, 2.6), (0, 0, 2.5), 38), ('three-quarter', (-7.5, -8.5, 2.2), (0, .3, 2.2), 32), ('throne', (0, -5.2, 1.5), (0, .8, 1.9), 35)]:
        cam.location = loc; cam.data.lens = lens; cam.rotation_euler = (Vector(look)-cam.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(OUT/f'cycles-{name}.png'); bpy.ops.render.render(write_still=True)
