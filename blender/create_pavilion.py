import bpy
import math
import random
from array import array
from mathutils import Vector

random.seed(17)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
for datablocks in (bpy.data.materials, bpy.data.curves, bpy.data.meshes):
    for block in list(datablocks):
        if block.users == 0:
            datablocks.remove(block)

os_module = __import__("os")
os_path = os_module.path
SCRIPT_DIR = os_path.dirname(os_path.abspath(__file__))
OUT = os_path.normpath(os_path.join(SCRIPT_DIR, "..", "assets"))
os_module.makedirs(OUT, exist_ok=True)

def material(name, color, rough=0.55, metal=0.0, texture=None, bump=0.0, image_path=None):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if texture:
        size = 256
        seed = sum((i + 1) * ord(c) for i, c in enumerate(name))
        scale, detail = texture
        base_pixels = array("f")
        rough_pixels = array("f")
        normal_pixels = array("f")
        for y in range(size):
            v = y / size
            for x in range(size):
                u = x / size
                coarse = math.sin(2 * math.pi * (u * scale + 0.28 * math.sin(2 * math.pi * v * 2)))
                coarse += 0.58 * math.sin(2 * math.pi * (v * (scale * 0.74) + 0.2 * math.sin(2 * math.pi * u * 3)))
                fine = math.sin(2 * math.pi * (u * detail * 3 + v * detail * 1.7))
                h = 0.5 + 0.25 * coarse + 0.08 * fine
                noise = math.sin((x + seed) * 12.9898 + (y - seed) * 78.233) * 43758.5453
                speckle = (noise - math.floor(noise)) - 0.5
                tone = max(0.62, min(1.38, 1.0 + 0.11 * coarse + 0.055 * fine + 0.045 * speckle))
                base_pixels.extend((color[0] * tone, color[1] * tone, color[2] * tone, 1.0))
                rough_value = max(0.04, min(1.0, rough + 0.11 * coarse + 0.08 * speckle))
                rough_pixels.extend((rough_value, rough_value, rough_value, 1.0))
                dx = 0.16 * math.cos(2 * math.pi * (u * scale + 0.28 * math.sin(2 * math.pi * v * 2)))
                dy = 0.11 * math.cos(2 * math.pi * (v * (scale * 0.74) + 0.2 * math.sin(2 * math.pi * u * 3)))
                nx, ny, nz = -bump * dx, -bump * dy, 1.0
                length = math.sqrt(nx * nx + ny * ny + nz * nz)
                normal_pixels.extend((0.5 + 0.5 * nx / length, 0.5 + 0.5 * ny / length, 0.5 + 0.5 * nz / length, 1.0))
        for suffix, pixels in (("Albedo", base_pixels), ("Roughness", rough_pixels), ("Normal", normal_pixels)):
            if suffix == "Albedo" and image_path:
                image = bpy.data.images.load(image_path, check_existing=True)
                image.scale(size, size)
                image.name = name + " · Albedo"
            else:
                image = bpy.data.images.new(name + " · " + suffix, width=size, height=size, alpha=False, float_buffer=False)
                image.pixels.foreach_set(pixels)
                image.file_format = "PNG"
            image.pack()
            image.colorspace_settings.name = "Non-Color" if suffix != "Albedo" else "sRGB"
            tex = m.node_tree.nodes.new("ShaderNodeTexImage")
            tex.name = name + " · " + suffix
            tex.image = image
            tex.interpolation = "Linear"
            if suffix == "Albedo":
                m.node_tree.links.new(tex.outputs["Color"], p.inputs["Base Color"])
            elif suffix == "Roughness":
                m.node_tree.links.new(tex.outputs["Color"], p.inputs["Roughness"])
            else:
                normal = m.node_tree.nodes.new("ShaderNodeNormalMap")
                normal.inputs["Strength"].default_value = 0.48
                m.node_tree.links.new(tex.outputs["Color"], normal.inputs["Color"])
                m.node_tree.links.new(normal.outputs["Normal"], p.inputs["Normal"])
    return m

granite = material("Warm weathered granite", (0.31, 0.265, 0.22), 0.82, texture=(5.5, 5), bump=0.55, image_path=os_path.join(OUT, "texture-stone.png"))
dark_stone = material("Deep carved stone", (0.115, 0.085, 0.067), 0.71, texture=(8, 4), bump=0.42, image_path=os_path.join(OUT, "texture-stone.png"))
rosewood = material("Polished rosewood", (0.19, 0.055, 0.034), 0.3, texture=(4, 3), bump=0.27, image_path=os_path.join(OUT, "texture-rosewood.png"))
silk = material("Temple silk · oxblood", (0.24, 0.018, 0.035), 0.47, texture=(14, 7), bump=0.12, image_path=os_path.join(OUT, "texture-silk.png"))
gold = material("Aged hand-polished brass", (0.54, 0.285, 0.082), 0.24, 0.78, texture=(12, 8), bump=0.08)
ivory = material("Jasmine ivory", (0.91, 0.79, 0.57), 0.63)
green = material("Fresh mango leaves", (0.075, 0.19, 0.088), 0.73)
red = material("Rose petals", (0.59, 0.035, 0.092), 0.58)
warm = material("Lamplight", (1.0, 0.45, 0.12), 0.28)
limewash = material("Weathered temple lime plaster", (0.48, 0.32, 0.24), 0.9)
limewash_light = material("Faded limestone stucco", (0.68, 0.52, 0.37), 0.87)
terracotta = material("Old vermilion mineral paint", (0.34, 0.075, 0.053), 0.82)
teal = material("Weathered indigo teal paint", (0.11, 0.23, 0.22), 0.8)
warm.use_nodes = True
wp = warm.node_tree.nodes.get("Principled BSDF")
wp.inputs["Emission Color"].default_value = (1.0, 0.17, 0.025, 1)
wp.inputs["Emission Strength"].default_value = 2.3

def assign(obj, mat, name=None, bevel=0):
    if name:
        obj.name = name
    obj.data.materials.append(mat)
    if bevel and obj.type == "MESH":
        mod = obj.modifiers.new("Soft worn edges", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        norm = obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
        norm.keep_sharp = True
    return obj

primitive_cache = {}

def primitive_mesh(key, mat, build):
    cache_key=(key,mat.name)
    if cache_key not in primitive_cache:
        mesh=bpy.data.meshes.new("Cached · "+str(key))
        verts,faces=build()
        mesh.from_pydata(verts,[],faces)
        mesh.materials.append(mat)
        mesh.update()
        if isinstance(key,tuple) and key[0] in ("sphere","torus"):
            for poly in mesh.polygons: poly.use_smooth=True
        primitive_cache[cache_key]=mesh
    return primitive_cache[cache_key]

def instance(name, loc, scale, mat, key, build, bevel=0):
    obj=bpy.data.objects.new(name,primitive_mesh(key,mat,build))
    bpy.context.collection.objects.link(obj)
    obj.location=loc
    obj.scale=scale
    if bevel:
        mod=obj.modifiers.new("Soft worn edges","BEVEL")
        mod.width=bevel/max(scale)
        mod.segments=2
    return obj

def cube(name, loc, scale, mat, bevel=0):
    def build():
        return ([(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),(-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    return instance(name,loc,scale,mat,"cube",build,bevel)

def cyl(name, loc, radius, depth, mat, vertices=24, radius2=None, bevel=0):
    if radius2 is None:
        radius2 = radius
    ratio=radius2/radius if radius else 1
    def build():
        verts=[]
        for z,r in ((-.5,1),(.5,ratio)):
            verts.extend((math.cos(2*math.pi*i/vertices)*r,math.sin(2*math.pi*i/vertices)*r,z) for i in range(vertices))
        verts.extend([(0,0,-.5),(0,0,.5)])
        faces=[]
        for i in range(vertices):
            nxt=(i+1)%vertices
            faces.append((i,nxt,vertices+nxt,vertices+i))
            faces.append((2*vertices,nxt,i))
            faces.append((2*vertices+1,vertices+i,vertices+nxt))
        return verts,faces
    obj=instance(name,loc,(radius,radius,depth),mat,("cone",vertices,round(ratio,5)),build,bevel)
    return obj

def sphere(name, loc, scale, mat, segments=16, rings=10):
    def build():
        verts=[(0,0,1)]
        for j in range(1,rings):
            phi=math.pi*j/rings
            verts.extend((math.sin(phi)*math.cos(2*math.pi*i/segments),math.sin(phi)*math.sin(2*math.pi*i/segments),math.cos(phi)) for i in range(segments))
        bottom=len(verts); verts.append((0,0,-1)); faces=[]
        for i in range(segments): faces.append((0,1+i,1+(i+1)%segments))
        for j in range(rings-2):
            start=1+j*segments; next_start=start+segments
            for i in range(segments):
                nxt=(i+1)%segments
                faces.append((start+i,next_start+i,next_start+nxt,start+nxt))
        last=1+(rings-2)*segments
        for i in range(segments): faces.append((bottom,last+(i+1)%segments,last+i))
        return verts,faces
    return instance(name,loc,scale,mat,("sphere",segments,rings),build)

def torus(name, loc, major, minor, mat, rotation=None):
    ratio=minor/major if major else 0.1
    def build():
        verts=[]; faces=[]; major_segments=32; minor_segments=8
        for i in range(major_segments):
            u=2*math.pi*i/major_segments
            for j in range(minor_segments):
                v=2*math.pi*j/minor_segments
                rr=1+ratio*math.cos(v)
                verts.append((rr*math.cos(u),rr*math.sin(u),ratio*math.sin(v)))
        for i in range(major_segments):
            for j in range(minor_segments):
                a=i*minor_segments+j; b=((i+1)%major_segments)*minor_segments+j
                faces.append((a,b,((i+1)%major_segments)*minor_segments+(j+1)%minor_segments,i*minor_segments+(j+1)%minor_segments))
        return verts,faces
    obj=instance(name,loc,(major,major,major),mat,("torus",round(ratio,5)),build)
    if rotation:
        obj.rotation_euler = rotation
    return obj

def beam(name, a, b, radius, mat, vertices=12):
    p1, p2 = Vector(a), Vector(b)
    d = p2 - p1
    ratio=0.84
    def build():
        verts=[]
        for z,r in ((-.5,1),(.5,ratio)):
            verts.extend((math.cos(2*math.pi*i/vertices)*r,math.sin(2*math.pi*i/vertices)*r,z) for i in range(vertices))
        verts.extend([(0,0,-.5),(0,0,.5)])
        faces=[]
        for i in range(vertices):
            nxt=(i+1)%vertices
            faces.extend([(i,nxt,vertices+nxt,vertices+i),(2*vertices,nxt,i),(2*vertices+1,vertices+i,vertices+nxt)])
        return verts,faces
    obj=instance(name,(p1+p2)/2,(radius,radius,d.length),mat,("cone",vertices,ratio),build)
    obj.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return obj

def curve(name, points, mat, radius=0.035, cyclic=False):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = 12
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (*co, 1)
    sp.use_cyclic_u = cyclic
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    return assign(ob, mat, name)

def yali_relief(x, face_y, z, scale=1.0):
    """Small high-relief yali guardians, adapted from Vijayanagara pillar studies."""
    s = scale
    sphere("Yali relief · coiled haunch", (x, face_y - 0.035*s, z + 0.32*s), (0.22*s, 0.10*s, 0.3*s), dark_stone, 20, 12)
    sphere("Yali relief · chest", (x, face_y - 0.10*s, z + 0.59*s), (0.18*s, 0.13*s, 0.32*s), granite, 20, 12)
    sphere("Yali relief · leonine face", (x, face_y - 0.15*s, z + 0.91*s), (0.23*s, 0.13*s, 0.21*s), granite, 20, 12)
    sphere("Yali relief · muzzle", (x, face_y - 0.265*s, z + 0.84*s), (0.15*s, 0.065*s, 0.095*s), ivory, 16, 10)
    for side in (-1, 1):
        sphere("Yali relief · eye", (x + side*0.098*s, face_y - 0.285*s, z + 0.94*s), (0.034*s, 0.022*s, 0.04*s), gold, 12, 8)
        sphere("Yali relief · ear", (x + side*0.205*s, face_y - 0.09*s, z + 1.02*s), (0.08*s, 0.05*s, 0.11*s), dark_stone, 12, 8)
        beam("Yali relief · curling tusk", (x + side*0.075*s, face_y - 0.30*s, z + 0.80*s), (x + side*0.12*s, face_y - 0.31*s, z + 0.67*s), 0.035*s, ivory, 8)
        beam("Yali relief · raised foreleg", (x + side*0.12*s, face_y - 0.08*s, z + 0.59*s), (x + side*0.20*s, face_y - 0.14*s, z + 0.31*s), 0.055*s, granite, 10)
        sphere("Yali relief · paw", (x + side*0.20*s, face_y - 0.16*s, z + 0.29*s), (0.085*s, 0.075*s, 0.07*s), granite, 12, 8)
        for j in range(4):
            a = 2*math.pi*j/4
            sphere("Yali relief · carved mane curl", (x + (0.23*math.cos(a))*s, face_y - 0.235*s, z + (0.91 + 0.23*math.sin(a))*s), (0.068*s, 0.035*s, 0.08*s), gold if j % 2 else dark_stone, 12, 8)
        curve("Yali relief · spiral tail", [(x-side*0.12*s, face_y-0.07*s, z+0.30*s), (x-side*0.32*s, face_y-0.08*s, z+0.43*s), (x-side*0.35*s, face_y-0.08*s, z+0.66*s), (x-side*0.27*s, face_y-0.09*s, z+0.77*s)], granite, 0.045*s)
    for j in range(3):
        sphere("Yali relief · brow bead", (x + (j-1)*0.11*s, face_y-0.21*s, z+1.16*s), (0.035*s,0.03*s,0.045*s), gold, 10, 6)

def rangoli_medallion(x, y, z, radius=0.34, material=gold, prefix=""):
    for i in range(12):
        a = 2*math.pi*i/12
        petal = sphere(prefix+"Hand-cut rangoli petal", (x+radius*0.64*math.cos(a), y+radius*0.64*math.sin(a), z), (radius*0.27, radius*0.17, 0.018), material, 12, 8)
        petal.rotation_euler[2] = a
    torus(prefix+"Rangoli beaded halo", (x,y,z+0.018), radius*0.65, 0.012, gold)
    sphere(prefix+"Rangoli center stone", (x,y,z+0.03), (0.055,0.055,0.03), red, 12, 8)

def gopuram_figure(x, face_y, z, scale, pigment, name):
    """High-relief seated guardian/deity figure inside a painted plaster niche."""
    s=scale
    cube(name+" · recessed niche",(x,face_y+0.09,z+0.79),(0.94*s,0.18,1.68*s),dark_stone,0.055)
    cube(name+" · lotus seat",(x,face_y-0.1,z+0.12),(0.91*s,0.22,0.22*s),limewash_light,0.035)
    torus(name+" · halo",(x,face_y-0.13,z+1.08*s),(0.48*s),0.045*s,gold,(math.pi/2,0,0))
    sphere(name+" · torso",(x,face_y-0.23,z+0.78*s),(0.25*s,0.14*s,0.33*s),pigment,16,10)
    sphere(name+" · folded legs",(x,face_y-0.27,z+0.39*s),(0.35*s,0.16*s,0.16*s),pigment,16,10)
    sphere(name+" · head",(x,face_y-0.32,z+1.19*s),(0.19*s,0.14*s,0.21*s),limewash_light,16,10)
    cyl(name+" · crown",(x,face_y-0.31,z+1.43*s),0.16*s,0.28*s,gold,8,0.075*s,0.012)
    sphere(name+" · crown jewel",(x,face_y-0.32,z+1.59*s),(0.055*s,0.045*s,0.075*s),red,12,8)
    for side in (-1,1):
        beam(name+" · bent arm",(x+side*0.19*s,face_y-0.2,z+0.95*s),(x+side*0.35*s,face_y-0.28,z+0.71*s),0.065*s,pigment,10)
        sphere(name+" · hand",(x+side*0.35*s,face_y-0.31,z+0.7*s),(0.07*s,0.055*s,0.075*s),gold,12,8)
        sphere(name+" · earring",(x+side*0.2*s,face_y-0.44,z+1.14*s),(0.035*s,0.025*s,0.06*s),gold,10,6)
    for j in range(5):
        sphere(name+" · necklace bead",(x+(j-2)*0.075*s,face_y-0.38,z+0.75*s),(0.027*s,0.022*s,0.028*s),gold,10,6)

# A low granite stage with a darker, veined inset and three worn stone courses.
cube("Single raised granite mandapam", (0, 0, 0.24), (8.3, 5.2, 0.48), granite, 0.12)
cube("Polished dark plinth course", (0, 0, 0.51), (8.05, 4.95, 0.12), dark_stone, 0.035)
cube("Granite walking surface", (0, 0, 0.61), (7.82, 4.72, 0.1), granite, 0.035)
for y in (-2.24, 2.24):
    cube("Brass floor inlay", (0, y, 0.67), (7.7, 0.035, 0.018), gold, 0.008)
for x in (-3.7, 3.7):
    cube("Brass floor inlay", (x, 0, 0.67), (0.035, 4.45, 0.018), gold, 0.008)

# Handwoven bridal carpet: layered brocade, stitched selvedges and kolam-inspired medallions.
cube("Oxblood woven bridal carpet", (0, -0.34, 0.715), (3.5, 3.45, 0.075), silk, 0.035)
for w, y, z in ((3.34, -0.34, 0.758), (3.16, -0.34, 0.762)):
    for side in (-1, 1):
        cube("Carpet gold selvedge", (side*w/2, y, z), (0.035, 3.25, 0.018), gold, 0.008)
    for side in (-1, 1):
        cube("Carpet gold selvedge", (0, y + side*1.59, z), (3.32, 0.035, 0.018), gold, 0.008)
for x in (-1.42, -1.18, -0.94, -0.70, -0.46, -0.22, 0, 0.22, 0.46, 0.70, 0.94, 1.18, 1.42):
    for y in (-1.83, 1.15):
        sphere("Carpet border brocade bead", (x,y,0.779), (0.038,0.035,0.016), ivory, 10, 6)
for y in (-1.30, -0.35, 0.58):
    rangoli_medallion(0, y, 0.78, 0.3)
    for side in (-1,1):
        rangoli_medallion(side*1.13, y, 0.78, 0.17, ivory)
for i in range(16):
    # Tiny inlaid lozenges create a repeating handwoven field between the medallions.
    x = -1.35 + (i % 4)*0.9
    y = -1.5 + (i // 4)*0.74
    gem = sphere("Carpet woven lozenge", (x,y,0.779), (0.07,0.025,0.012), gold if i % 3 else ivory, 10, 6)
    gem.rotation_euler[2] = math.pi/4
for j in range(22):
    x = -1.5 + j*0.14
    curve("Fine warp thread", [(x,-1.96,0.756),(x,1.28,0.756)], dark_stone, 0.002)

# Four square monolithic pillars with octagonal feet, fluted shafts, mouldings and carved capitals.
for x in (-2.85, 2.85):
    for y in (-1.55, 1.55):
        front = y < 0
        tag = "Front" if front else "Rear"
        cube(tag + " pillar lotus foot", (x, y, 0.91), (0.92, 0.92, 0.34), dark_stone, 0.12)
        cyl(tag + " octagonal foot", (x, y, 1.12), 0.47, 0.18, granite, 8, 0.39)
        cyl(tag + " stepped torus base", (x, y, 1.26), 0.385, 0.12, gold, 24, 0.37)
        cyl(tag + " monolithic pillar", (x, y, 2.98), 0.34, 3.3, granite, 16, 0.3)
        # Shallow vertical ribs catch the grazing lamplight.
        for k in range(12):
            a = 2 * math.pi * k / 12
            xx, yy = x + 0.306 * math.cos(a), y + 0.306 * math.sin(a)
            beam("Pillar fluting", (xx, yy, 1.56), (xx, yy, 4.39), 0.022, dark_stone, 8)
        for z, r, h in ((1.47, 0.39, 0.1), (4.44, 0.38, 0.1), (4.58, 0.47, 0.16), (4.75, 0.55, 0.18)):
            cyl("Lotus moulding", (x, y, z), r, h, gold if z in (1.47, 4.58) else dark_stone, 24, r * 0.95)
        cube("Pillar abacus", (x, y, 4.91), (1.26, 1.26, 0.22), granite, 0.08)
        # A ring of lotus buds below each cap.
        for k in range(12):
            a = 2 * math.pi * k / 12
            sphere("Stone lotus bud", (x + 0.42 * math.cos(a), y + 0.42 * math.sin(a), 4.75), (0.11, 0.11, 0.18), ivory, 12, 8)
        yali_relief(x, y - 0.355, 1.52, 0.82)
        # A band of miniature floral rosettes above the guardian relief.
        for j in range(5):
            xx = x + (j-2)*0.12
            sphere("Pillar floral bead carving", (xx, y-0.36, 3.75), (0.045,0.024,0.05), gold, 10, 6)
            sphere("Pillar floral bead carving", (xx, y-0.36, 3.86), (0.025,0.018,0.027), ivory, 10, 6)

# Carved beams and a hipped silk canopy, its edges finished with brass beading.
for z, depth, height, mat in ((5.08, 4.0, 0.22, dark_stone), (5.3, 4.2, 0.14, gold), (5.47, 4.3, 0.18, rosewood)):
    for y in (-depth / 2, depth / 2):
        cube("Carved lintel", (0, y, z), (6.75, 0.2, height), mat, 0.04)
    for x in (-3.28, 3.28):
        cube("Carved lintel", (x, 0, z), (0.2, depth, height), mat, 0.04)
for x in range(-3, 4):
    for y in (-2.14, 2.14):
        sphere("Lintel brass bosses", (x, y, 5.48), (0.055, 0.035, 0.055), gold, 12, 8)

# Four sloping canopy panels form a shaded roof; the underside remains open to the mandapam.
eave_z, peak_z = 5.55, 7.55
corners = [(-3.55, -2.2), (3.55, -2.2), (3.55, 2.2), (-3.55, 2.2)]
for i in range(4):
    a, b = corners[i], corners[(i + 1) % 4]
    verts = [(a[0], a[1], eave_z), (b[0], b[1], eave_z), (0, 0, peak_z)]
    mesh = bpy.data.meshes.new("Hand-tailored canopy panel")
    mesh.from_pydata(verts, [], [(0, 1, 2)])
    mesh.materials.append(silk)
    ob = bpy.data.objects.new("Oxblood silk canopy", mesh)
    bpy.context.collection.objects.link(ob)
    solid = ob.modifiers.new("Silk thickness", "SOLIDIFY")
    solid.thickness = 0.045
    for v in verts[:2]:
        sphere("Canopy tassel", (v[0], v[1], eave_z - 0.12), (0.09, 0.09, 0.19), gold, 12, 8)
for z, w, d in ((5.65, 7.1, 4.45), (6.05, 5.7, 3.65), (6.42, 4.2, 2.65)):
    cube("Tiered temple roof cornice", (0, 0, z), (w, d, 0.15), rosewood, 0.055)
    cube("Gilt cornice edge", (0, 0, z + 0.085), (w + 0.12, d + 0.12, 0.04), gold, 0.018)
    for x in (-w * 0.43, w * 0.43):
        for y in (-d * 0.43, d * 0.43):
            sphere("Corner lotus finial", (x, y, z + 0.17), (0.12, 0.12, 0.17), gold, 12, 8)
cyl("Canopy finial base", (0, 0, 6.95), 0.35, 0.5, gold, 12, 0.15)
sphere("Lotus canopy crown", (0, 0, 7.3), (0.2, 0.2, 0.35), gold)

# A sculpted wedding torana in front of the rear silk wall.
cube("Back wall · deep red silk", (0, 1.77, 3.05), (5.5, 0.16, 4.45), silk, 0.12)
for w, height, y, mat, radius in ((2.15, 2.55, 1.66, gold, 0.11), (1.89, 2.35, 1.57, ivory, 0.06), (1.68, 2.16, 1.51, gold, 0.045)):
    pts = []
    for i in range(101):
        t = i / 100
        a = math.pi * t
        scallop = 0.055 * abs(math.sin(a * 10))
        x = (w + scallop) * math.cos(a)
        z = 1.15 + height * math.sin(a) + 0.2 * math.sin(a) ** 16
        pts.append((x, y, z))
    curve("Hand-carved scalloped torana", pts, mat, radius)
    for side in (-1, 1):
        cube("Torana jamb", (side * w, y, 1.1), (0.18, 0.18, 2.2), gold, 0.035)
        for z in (0.38, 0.66, 1.02, 1.38, 1.72):
            sphere("Torana jewel", (side * w, y - 0.12, z), (0.09, 0.09, 0.12), red, 12, 8)
for i in range(13):
    x = -1.5 + 0.25 * i
    z = 3.1 + 0.16 * math.cos(i * math.pi / 12)
    sphere("Torana lotus rosette", (x, 1.42, z), (0.105, 0.07, 0.13), gold, 12, 8)
    sphere("Rosette ruby", (x, 1.34, z), (0.035, 0.025, 0.045), red, 12, 8)

# Dense jasmine and marigold garlands, formed as curved stems with individual petals.
for strand in range(9):
    x0 = -2.6 + strand * 0.65
    drop = 0.68 + 0.18 * math.sin(strand * 2.4)
    pts = []
    for j in range(33):
        t = j / 32
        pts.append((x0 + 0.25 * math.sin(t * math.pi), 1.36, 4.65 - drop * math.sin(math.pi * t)))
    curve("Jasmine garland thread", pts, green, 0.014)
    for j in range(25):
        t = (j + 0.5) / 25
        x, y, z = x0 + 0.25 * math.sin(t * math.pi), 1.33, 4.65 - drop * math.sin(math.pi * t)
        col = ivory if j % 4 else warm
        sphere("Fresh jasmine florets", (x, y, z), (0.065, 0.055, 0.07), col, 10, 6)
        if j % 5 == 0:
            sphere("Rose accent in garland", (x, y - 0.04, z - 0.05), (0.09, 0.06, 0.085), red, 10, 6)
for side in (-1, 1):
    for j in range(14):
        z = 4.55 - j * 0.24
        sphere("Mango leaf in torana", (side * (2.25 + 0.09 * math.sin(j)), 1.28, z), (0.055, 0.025, 0.14), green, 10, 6)

# Hanging kuthu vilakku lamps with turned brass stems, flower dishes and glowing wicks.
for x in (-2.1, 2.1):
    y = -0.15
    cyl("Lamp chain", (x, y, 4.55), 0.018, 1.4, gold, 12, 0.018, 0.004)
    for z, r, h in ((3.83, 0.04, 0.1), (3.58, 0.075, 0.12), (3.32, 0.12, 0.17), (3.07, 0.23, 0.09)):
        cyl("Turned brass lamp", (x, y, z), r, h, gold, 32, r * 0.8)
    sphere("Oil lamp flame", (x, y, 3.19), (0.045, 0.045, 0.13), warm, 12, 8)
    bpy.ops.object.light_add(type="POINT", location=(x, y - 0.12, 3.4))
    light = bpy.context.object
    light.name = "Soft brass lamp glow"
    light.data.energy = 38
    light.data.color = (1.0, 0.42, 0.13)
    light.data.shadow_soft_size = 0.7

# Small, carved lotus medallion centered on the back wall.
for i in range(16):
    a = i * 2 * math.pi / 16
    sphere("Crown lotus petals", (0.42 * math.cos(a), 1.28, 3.25 + 0.42 * math.sin(a)), (0.12, 0.06, 0.2), gold, 12, 8).rotation_euler[1] = -a
sphere("Crown ruby", (0, 1.2, 3.25), (0.14, 0.08, 0.14), red, 16, 10)

# Paired rosewood wedding seats with carved backs, silk upholstery and turned brass details.
for index, x in enumerate((-0.53, 0.53)):
    tag = "Bride" if index == 0 else "Groom"
    cube(tag + " throne · carved seat frame", (x, 0.60, 1.16), (0.94, 0.78, 0.20), rosewood, 0.075)
    cube(tag + " throne · velvet cushion", (x, 0.56, 1.30), (0.78, 0.62, 0.18), silk, 0.09)
    cube(tag + " throne · back frame", (x, 1.12, 1.91), (0.94, 0.20, 1.15), rosewood, 0.075)
    cube(tag + " throne · back velvet", (x, 0.994, 1.95), (0.69, 0.045, 0.91), silk, 0.055)
    for side in (-1, 1):
        # Sculpted, splayed legs and the projecting arm rails.
        beam(tag + " throne · cabriole leg", (x+side*0.34,0.34,0.73), (x+side*0.32,0.43,1.14), 0.075, rosewood, 12)
        beam(tag + " throne · rear leg", (x+side*0.34,0.88,0.73), (x+side*0.34,0.97,1.22), 0.067, rosewood, 12)
        beam(tag + " throne · turned arm support", (x+side*0.37,0.49,1.18), (x+side*0.37,0.72,1.58), 0.057, gold, 12)
        beam(tag + " throne · rosewood arm", (x+side*0.37,0.35,1.55), (x+side*0.37,0.86,1.55), 0.064, rosewood, 12)
        for z in (0.83,0.93,1.04):
            sphere(tag + " throne · brass leg collar", (x+side*0.34,0.39,z), (0.082,0.068,0.035), gold, 12, 8)
        # Dense nail-head upholstery details catch the grazing light.
        for j in range(5):
            sphere(tag + " throne · upholstery tack", (x+side*0.31,0.966,1.62+j*0.15), (0.022,0.022,0.022), gold, 10, 6)
    for z in (1.23, 1.37):
        cube(tag + " throne · cushion piping", (x,0.56,z), (0.80,0.64,0.018), gold, 0.012)
    for j in range(7):
        sphere(tag + " throne · backrest button", (x-0.24+j*0.08,0.961,1.95), (0.022,0.018,0.025), gold, 10, 6)
    # Three concentric, cusped wooden arches frame a miniature lotus crown.
    for scale, mat, radius in ((1.0,rosewood,0.085),(0.88,gold,0.035),(0.76,ivory,0.022)):
        points=[]
        for j in range(49):
            a=math.pi*j/48
            scallop=0.035*abs(math.sin(a*8))
            points.append((x+0.48*scale*math.cos(a),0.98,2.31+0.42*scale*math.sin(a)+scallop))
        curve(tag + " throne · carved cusped crest", points, mat, radius)
    for j in range(13):
        a=math.pi*j/12
        sphere(tag + " throne · crest bead", (x+0.43*math.cos(a),0.92,2.31+0.39*math.sin(a)), (0.028,0.027,0.035), gold, 10, 6)
    for j in range(5):
        a=2*math.pi*j/5
        sphere(tag + " throne · lotus crown petal", (x+0.16*math.cos(a),0.91,2.69+0.09*math.sin(a)), (0.07,0.04,0.11), gold, 12, 8).rotation_euler[1]=-a
    sphere(tag + " throne · ruby crest", (x,0.87,2.69), (0.07,0.035,0.07), red, 12, 8)
    for z in (1.48,1.56):
        cube(tag + " throne · back carving rail", (x,0.94,z), (0.72,0.045,0.022), gold, 0.009)

# A continuous canopy frieze of lotus bosses and pendant bells under the roof.
for x in [i*0.42 for i in range(-7,8)]:
    sphere("Undercanopy lotus rosette", (x,-2.12,5.40), (0.09,0.045,0.075), gold, 12, 8)
    cyl("Undercanopy brass bell", (x,-2.12,5.24), 0.048, 0.09, gold, 12, 0.028, 0.006)

# Full temple approach, composed as a gopuram beyond the carpeted wedding courtyard.
# The stepped tower uses brick-and-lime proportions, layered cornices and figurative niches.
gopuram_y = -37.0
cube("Gopuram · broad granite plinth", (0,gopuram_y,0.38), (19.4,11.3,0.76), dark_stone, 0.16)
cube("Gopuram · lower moulded course", (0,gopuram_y,0.88), (19.0,11.0,0.22), limewash_light, 0.055)
front = gopuram_y - 5.66
# The gate is deliberately open to frame the procession and reveal the pavilion behind it.
for side in (-1,1):
    cube("Gopuram · gatehouse wing", (side*6.1,gopuram_y,2.56), (7.2,10.6,3.38), limewash, 0.09)
    for xoff in (-2.7,2.7):
        x=side*6.1+xoff
        cube("Gopuram · gate jamb", (x,front-0.16,2.27), (0.25,0.32,3.15), limewash_light, 0.035)
        for z in (0.85,1.28,1.74,2.2,2.66,3.08):
            sphere("Gopuram · jamb jewel", (x,front-0.36,z), (0.08,0.035,0.09), gold, 12, 8)
cube("Gopuram · gateway lintel", (0,gopuram_y,4.35), (19.1,11.0,0.55), limewash_light, 0.07)
cube("Gopuram · deep gate shadow", (0,front-0.04,2.05), (5.25,0.15,3.85), dark_stone, 0.07)
cube("Gopuram · carved doorway threshold", (0,front-0.24,0.23), (6.3,1.3,0.34), granite, 0.07)
for side in (-1,1):
    for z in (0.72,0.92,3.48,3.68):
        cube("Gopuram · doorway brass moulding", (side*2.78,front-0.43,z), (0.11,0.06,0.16), gold, 0.018)
door_arch=[]
for j in range(65):
    a=math.pi*j/64
    door_arch.append((2.7*math.cos(a),front-0.49,2.38+1.66*math.sin(a)))
curve("Gopuram · carved stone doorway arch", door_arch, limewash_light, 0.16)
curve("Gopuram · vermilion inner arch", [(2.48*math.cos(math.pi*j/64),front-0.52,2.38+1.48*math.sin(math.pi*j/64)) for j in range(65)], terracotta, 0.055)
for i in range(15):
    x=-1.4+i*0.2
    sphere("Gopuram · doorway flower torana", (x,front-0.62,4.0+0.08*math.cos(i*math.pi/14)), (0.11,0.05,0.13), ivory if i%3 else red, 12, 8)

# Closed rosewood double doors with individually framed lotus reliefs and cast-brass hardware.
door_y=front-0.72
for side in (-1,1):
    cx=side*1.30
    cube("Gopuram · rosewood door leaf",(cx,door_y,2.28),(2.56,0.22,4.12),rosewood,0.045)
    for xoff in (-1.18,1.18):
        cube("Gopuram · door stile",(cx+xoff,door_y-0.14,2.28),(0.12,0.07,4.02),gold,0.018)
    for z in (0.32,0.55,1.35,2.23,3.11,3.98,4.22):
        cube("Gopuram · door rail",(cx,door_y-0.14,z),(2.43,0.07,0.10),gold,0.016)
    for row in range(3):
        for col in range(2):
            px=cx+(col-0.5)*1.08
            pz=0.91+row*1.15
            cube("Gopuram · recessed door panel",(px,door_y-0.135,pz),(0.91,0.055,0.91),dark_stone,0.035)
            cube("Gopuram · inset rosewood panel",(px,door_y-0.17,pz),(0.77,0.045,0.77),rosewood,0.025)
            torus("Gopuram · carved panel halo",(px,door_y-0.215,pz),0.29,0.025,gold,(math.pi/2,0,0))
            for petal in range(8):
                a=2*math.pi*petal/8
                sphere("Gopuram · hand-carved door lotus",(px+0.20*math.cos(a),door_y-0.235,pz+0.20*math.sin(a)),(0.09,0.035,0.13),limewash_light,12,8)
            sphere("Gopuram · door panel gemstone",(px,door_y-0.255,pz),(0.07,0.035,0.07),red,12,8)
    for z in (0.72,1.18,1.64,2.10,2.56,3.02,3.48,3.94):
        sphere("Gopuram · forged door stud",(cx-side*1.04,door_y-0.22,z),(0.045,0.035,0.045),gold,10,6)
    torus("Gopuram · cast door ring pull",(cx-side*0.19,door_y-0.31,2.16),0.14,0.035,gold,(math.pi/2,0,0))
    sphere("Gopuram · ring pull boss",(cx-side*0.19,door_y-0.34,2.34),(0.11,0.05,0.11),gold,12,8)

tiers=[(16.8,9.0,3.0),(14.6,8.0,2.85),(12.4,7.0,2.68),(10.3,6.0,2.5),(8.25,5.0,2.32),(6.25,4.0,2.12),(4.25,3.0,1.92)]
base_z=4.66
paint=[limewash_light,limewash,terracotta,teal,limewash_light,terracotta,limewash]
for level,(width,depth,height) in enumerate(tiers):
    center_z=base_z+height*0.5
    cube("Gopuram · story %02d masonry" % (level+1),(0,gopuram_y,center_z),(width,depth,height),paint[level],0.085)
    front_y=gopuram_y-depth/2-0.14
    for z,material_obj,thickness in ((base_z+0.08,dark_stone,0.15),(base_z+height-0.12,limewash_light,0.19),(base_z+height+0.08,terracotta,0.13)):
        cube("Gopuram · horizontal carved cornice",(0,front_y,z),(width+0.5,0.24,thickness),material_obj,0.035)
        for side in (-1,1):
            cube("Gopuram · side cornice return",(side*(width/2+0.12),gopuram_y,z),(0.24,depth+0.3,thickness),material_obj,0.03)
    count=max(2,round(width/2.5))
    niche_z=base_z+0.48
    for j in range(count):
        x=(j-(count-1)/2)*width/(count+0.35)
        niche_w=min(1.62,width/(count+0.8))
        cube("Gopuram · painted statue niche",(x,front_y-0.17,niche_z+0.83),(niche_w,0.19,1.72),dark_stone,0.045)
        cube("Gopuram · niche sill",(x,front_y-0.33,niche_z+0.06),(niche_w+0.12,0.29,0.17),limewash_light,0.025)
        figure_palette=(limewash_light,terracotta,teal,gold)
        gopuram_figure(x,front_y-0.34,niche_z,0.82,figure_palette[(j+level)%len(figure_palette)],"Gopuram · sculpted guardian")
        arch=[]
        for k in range(33):
            a=math.pi*k/32
            arch.append((x+(niche_w*0.54)*math.cos(a),front_y-0.44,niche_z+1.42+(0.38*math.sin(a))))
        curve("Gopuram · stucco niche cusping",arch,limewash_light,0.055)
        for side in (-1,1):
            cube("Gopuram · niche pilaster",(x+side*niche_w*0.54,front_y-0.34,niche_z+0.72),(0.11,0.19,1.42),terracotta,0.02)
            sphere("Gopuram · painted pilaster capital",(x+side*niche_w*0.54,front_y-0.47,niche_z+1.5),(0.11,0.05,0.13),gold,12,8)
    # A small repeating bead course catches raking sunset on each receding story.
    for j in range(max(5,round(width/0.48))):
        x=-width/2+j*width/(max(5,round(width/0.48))-1)
        sphere("Gopuram · story bead course",(x,front_y-0.20,base_z+height-0.27),(0.06,0.055,0.06),gold if j%3 else ivory,10,6)
    base_z += height
cube("Gopuram · crown platform",(0,gopuram_y,base_z+0.12),(4.8,3.5,0.24),dark_stone,0.06)
for i in range(9):
    x=(i-4)*0.48
    sphere("Gopuram · crown finial",(x,gopuram_y,base_z+0.42),(0.14,0.14,0.19),gold,12,8)
    cyl("Gopuram · finial neck",(x,gopuram_y,base_z+0.60),0.075,0.22,limewash_light,8,0.05,0.012)

# Weathered paving, a long brocade aisle, paired flowering awnings, and rows of oil lamps.
cube("Courtyard · cut granite ground",(0,-41,-0.30),(36,89,0.55),granite,0.08)
for x in range(-17,18,2):
    curve("Courtyard · paving joint",[(x,-84,-0.015),(x,2,-0.015)],dark_stone,0.012)
for y in range(-83,3,2):
    curve("Courtyard · paving joint",[(-18,y,-0.015),(18,y,-0.015)],dark_stone,0.012)
cube("Approach · long crimson woven runner",(0,-41.8,0.035),(4.5,81,0.09),silk,0.035)
for side in (-1,1):
    for x in (side*2.17,side*2.04):
        cube("Approach · gilt carpet border",(x,-41.8,0.092),(0.035,80.6,0.025),gold,0.009)
    cube("Approach · ivory carpet selvedge",(side*1.91,-41.8,0.092),(0.018,80.6,0.018),ivory,0.006)
for i in range(14):
    y=-78+i*5.65
    rangoli_medallion(0,y,0.095,0.24 if i%2==0 else 0.18,prefix="Approach · aisle ")
    for side in (-1,1):
        sphere("Approach · runner border flower",(side*1.76,y,0.10),(0.075,0.05,0.025),red if i%2 else ivory,10,6)

# Long silk awnings stretch from the gateway along each side of the wedding aisle.
for side in (-1,1):
    verts=[(side*4.3,-80,6.1),(side*9.0,-80,4.35),(side*9.0,-3.0,4.35),(side*4.3,-3.0,6.1)]
    mesh=bpy.data.meshes.new("Approach silk canopy mesh")
    mesh.from_pydata(verts,[],[(0,1,2,3)])
    mesh.materials.append(silk)
    canopy_obj=bpy.data.objects.new("Approach · crimson silk canopy",mesh)
    bpy.context.collection.objects.link(canopy_obj)
    canopy_obj.modifiers.new("Tailored canopy hem","SOLIDIFY").thickness=0.055
    for j in range(8):
        y=-78+j*10.7
        x=side*(8.7-0.06*math.sin(j))
        cyl("Approach · canopy support post",(x,y,2.17),0.10,4.25,gold,12,0.065,0.012)
        cube("Approach · post granite foot",(x,y,0.24),(0.55,0.55,0.42),dark_stone,0.06)
    hem=[(side*9.0,-80+j*0.48,4.33-0.10*math.sin(j*math.pi/12)) for j in range(161)]
    curve("Approach · brass canopy hem",hem,gold,0.035)
    for j in range(161):
        if j%12: continue
        y=-80+j*0.48
        x=side*8.92
        sphere("Approach · jasmine and marigold torana",(x,y,4.17),(0.08,0.055,0.12),ivory if j%5 else red,10,6)
        sphere("Approach · mango leaf torana",(x-side*0.11,y,4.29),(0.07,0.045,0.09),green,10,6)
    for j in range(5):
        y=-78+j*17.5
        x=side*5.05
        cyl("Approach · brass floor lamp stem",(x,y,0.82),0.075,1.45,gold,20,0.045,0.01)
        cyl("Approach · broad oil dish",(x,y,1.53),0.31,0.13,gold,24,0.19,0.018)
        sphere("Approach · amber flame envelope",(x,y,1.77),(0.095,0.09,0.22),warm,14,10)
        sphere("Approach · golden flame core",(x-0.018,y-0.015,1.76),(0.052,0.05,0.16),ivory,12,8)
        sphere("Approach · cotton wick",(x,y-0.01,1.67),(0.018,0.018,0.055),dark_stone,8,6)
        bpy.ops.object.light_add(type="POINT",location=(x,y-0.12,1.9))
        fire_light=bpy.context.object
        fire_light.name="Approach · warm diya bounce"
        fire_light.data.energy=78
        fire_light.data.color=(1.0,0.31,0.105)
        fire_light.data.shadow_soft_size=1.1

# Render camera, soft warm key light and cool blue-hour fill.
bpy.ops.object.camera_add(location=(0, -72, 4.2))
camera = bpy.context.object
camera.name = "Courtyard · cinematic entrance camera"
target = Vector((0, -43.15, 10.2))
camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.lens = 38
bpy.context.scene.camera = camera

bpy.ops.object.light_add(type="AREA", location=(-6, -9, 12))
key = bpy.context.object
key.name = "Warm sunset through the courtyard"
key.data.energy = 1700
key.data.shape = "DISK"
key.data.size = 8
key.data.color = (1.0, 0.69, 0.43)
key.rotation_euler = (Vector((0, 0, 2.2)) - key.location).to_track_quat("-Z", "Y").to_euler()
bpy.ops.object.light_add(type="AREA", location=(5, 5, 8))
fill = bpy.context.object
fill.name = "Blue-hour fill"
fill.data.energy = 950
fill.data.shape = "DISK"
fill.data.size = 9
fill.data.color = (0.29, 0.43, 0.78)
fill.rotation_euler = (Vector((0, 0, 2.5)) - fill.location).to_track_quat("-Z", "Y").to_euler()
bpy.ops.object.light_add(type="AREA", location=(0, 5, 11))
rim = bpy.context.object
rim.name = "Warm temple rim light"
rim.data.energy = 2100
rim.data.shape = "DISK"
rim.data.size = 7
rim.data.color = (1.0, 0.43, 0.21)
rim.rotation_euler = (Vector((0, 0, 3.1)) - rim.location).to_track_quat("-Z", "Y").to_euler()

# A broad sunset key and soft cool fill light the entire approach, not only the dais.
bpy.ops.object.light_add(type="SUN", location=(-18,-50,42))
sun=bpy.context.object
sun.name="Courtyard · low amber sunset"
sun.data.energy=1.45
sun.data.color=(1.0,0.66,0.44)
sun.data.angle=math.radians(11)
sun.rotation_euler=(Vector((0,-33,0))-sun.location).to_track_quat("-Z","Y").to_euler()
bpy.ops.object.light_add(type="AREA", location=(0,-57,27))
approach_key=bpy.context.object
approach_key.name="Courtyard · large soft key"
approach_key.data.energy=7200
approach_key.data.shape="DISK"
approach_key.data.size=16
approach_key.data.color=(1.0,0.72,0.51)
approach_key.rotation_euler=(Vector((0,-37,11))-approach_key.location).to_track_quat("-Z","Y").to_euler()
bpy.ops.object.light_add(type="AREA", location=(18,-37,17))
approach_fill=bpy.context.object
approach_fill.name="Courtyard · blue hour fill"
approach_fill.data.energy=3600
approach_fill.data.shape="DISK"
approach_fill.data.size=13
approach_fill.data.color=(0.38,0.54,0.86)
approach_fill.rotation_euler=(Vector((0,-37,11))-approach_fill.location).to_track_quat("-Z","Y").to_euler()

scene = bpy.context.scene
# Keep flower beads legible in the wider review frame without letting them
# overpower the carved timber, oil lamps, and stone entrance.
for obj in scene.objects:
    if obj.name.startswith(("Gopuram · doorway flower torana", "Approach · jasmine and marigold torana", "Approach · mango leaf torana")):
        obj.scale *= 0.52
    if obj.type == "CURVE":
        obj.hide_render = True
    if obj.name.startswith(("Gopuram · doorway flower torana", "Approach · crimson silk canopy", "Approach · canopy support post", "Approach · brass canopy hem", "Approach · jasmine and marigold torana", "Approach · mango leaf torana")):
        obj.hide_render = True
scene.render.engine = "CYCLES"
scene.cycles.samples = 28
scene.cycles.use_denoising = True
scene.render.resolution_x = 1200
scene.render.resolution_y = 750
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = os_path.join(OUT, "courtyard-hero.png")
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get("Background")
background.inputs["Color"].default_value = (0.045, 0.078, 0.15, 1)
background.inputs["Strength"].default_value = 0.62
scene.view_settings.view_transform = "AgX"
scene.render.film_transparent = False

# Free CC BY 4.0 scanned details downloaded from Sketchfab for this scene.
external_assets = bpy.data.collections.new("04 · Licensed scanned details")
scene.collection.children.link(external_assets)
def import_scanned_group(filepath, label, scale, location):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.import_scene.gltf(filepath=filepath)
    members = list(bpy.context.selected_objects)
    root = bpy.data.objects.new(label, None)
    external_assets.objects.link(root)
    root.empty_display_type = "CUBE"
    root.empty_display_size = 0.4
    for obj in members:
        world = obj.matrix_world.copy()
        for coll in list(obj.users_collection): coll.objects.unlink(obj)
        external_assets.objects.link(obj)
        obj.parent = root
        obj.matrix_parent_inverse = root.matrix_world.inverted()
        obj.matrix_world = world
    root.location = location
    root.scale = (scale, scale, scale)
    for obj in members: obj["source_asset"] = label
    return root, members

def clone_group(label, members, scale, location):
    root = bpy.data.objects.new(label, None)
    external_assets.objects.link(root)
    root.empty_display_type = "CUBE"
    root.empty_display_size = 0.4
    for source in members:
        copy = source.copy()
        if source.data: copy.data = source.data
        external_assets.objects.link(copy)
        copy.parent = root
        copy.matrix_parent_inverse = root.matrix_world.inverted()
        copy.matrix_local = source.matrix_local.copy()
        copy["source_asset"] = label
    root.location = location
    root.scale = (scale, scale, scale)
    root["attribution"] = label
    return root

pillar_path = os_path.join(OUT, "external-models", "indian_temple_pillar.glb")
pillar_scale = 0.0103
pillar_center_x, pillar_center_y = 5.246, 1.621
pillar_y = front - 0.52
pillar_root, pillar_parts = import_scanned_group(pillar_path, "Indian Temple Pillar · left", pillar_scale,
    (-3.28-pillar_center_x*pillar_scale, pillar_y-pillar_center_y*pillar_scale, 0.003))
pillar_root["attribution"] = "Indian Temple Pillar by Defoe Shamin (Sketchfab), CC BY 4.0"
clone_group("Indian Temple Pillar · right", pillar_parts, pillar_scale,
    (3.28-pillar_center_x*pillar_scale, pillar_y-pillar_center_y*pillar_scale, 0.003))

lamp_path = os_path.join(OUT, "external-models", "temple_oil_lamp.glb")
lamp_scale = 0.78
lamp_left, lamp_parts = import_scanned_group(lamp_path, "Temple Oil Lamp · left", lamp_scale, (-4.18, front-2.1, 0.0))
lamp_left["attribution"] = "Temple Oil Lamp by Srinuart (Sketchfab), CC BY 4.0"
clone_group("Temple Oil Lamp · right", lamp_parts, lamp_scale, (4.18, front-2.1, 0.0))
flame_mat = material("Diya flame · gold core", (1.0, 0.2, 0.025), 0.22)
flame_shader = flame_mat.node_tree.nodes.get("Principled BSDF")
flame_shader.inputs["Emission Color"].default_value = (1.0, 0.18, 0.025, 1.0)
flame_shader.inputs["Emission Strength"].default_value = 6.0
for side in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, location=(side*4.18, front-2.1, 0.83))
    flame = bpy.context.object
    flame.name = "Temple Oil Lamp · live flame"
    flame.scale = (0.065, 0.055, 0.18)
    flame.data.materials.append(flame_mat)
    for poly in flame.data.polygons: poly.use_smooth = True
    for coll in list(flame.users_collection): coll.objects.unlink(flame)
    external_assets.objects.link(flame)
    bpy.ops.object.light_add(type="POINT", location=(side*4.18, front-2.18, 0.91))
    bounce = bpy.context.object
    bounce.name = "Temple Oil Lamp · amber bounce"
    bounce.data.energy = 68
    bounce.data.color = (1.0, 0.29, 0.09)
    bounce.data.shadow_soft_size = 0.6
    for coll in list(bounce.users_collection): coll.objects.unlink(bounce)
    external_assets.objects.link(bounce)

# Keep the outliner useful: model and lighting rig live in separate collections.
model_collection = bpy.data.collections.new("01 · Pavilion architecture and ornament")
studio_collection = bpy.data.collections.new("02 · Camera and blue-hour lighting")
temple_collection = bpy.data.collections.new("03 · Gopuram, courtyard and wedding approach")
scene.collection.children.link(model_collection)
scene.collection.children.link(studio_collection)
scene.collection.children.link(temple_collection)
for obj in list(scene.objects):
    if obj.name.startswith(("Indian Temple Pillar", "Temple Oil Lamp")) or obj.get("source_asset"):
        continue
    if obj.name.startswith(("Gopuram", "Approach", "Courtyard")):
        destination = temple_collection
    else:
        destination = model_collection if obj.type in {"MESH", "CURVE"} else studio_collection
    for collection in list(obj.users_collection):
        collection.objects.unlink(obj)
    destination.objects.link(obj)

# Keep the view presentable when the user opens the project.
bpy.ops.object.select_all(action="DESELECT")
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        area.spaces.active.region_3d.view_distance = 62
        area.spaces.active.region_3d.view_location = (0, -33, 10)
        area.spaces.active.region_3d.view_rotation = camera.rotation_euler.to_quaternion()
        area.spaces.active.shading.type = "MATERIAL"

bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os_path.join(OUT, "thirunaal-courtyard-vfx.blend"))
scene.render.filepath = os_path.join(OUT, "courtyard-hero.png")
bpy.ops.render.render(write_still=True)
# Export one merged mesh per material so the website pays only a handful of draw calls.
model_objects = [o for o in model_collection.objects if o.type == "MESH" and o.data.materials]
for obj in list(external_assets.objects):
    if obj.type == "MESH" and obj.data.materials:
        model_objects.append(obj)
for obj in model_objects:
    if obj.get("source_asset") and obj.type == "MESH":
        reducer = obj.modifiers.new("Website mesh optimization", "DECIMATE")
        reducer.decimate_type = "COLLAPSE"
        reducer.ratio = 0.12 if "Pillar" in obj.get("source_asset", "") else 0.65
    if obj.modifiers and obj.data.users > 1:
        obj.data = obj.data.copy()
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    for modifier in list(obj.modifiers):
        try:
            bpy.ops.object.modifier_apply(modifier=modifier.name)
        except RuntimeError:
            pass
curves = [o for o in scene.objects if o.type == "CURVE"]
if curves:
    bpy.ops.object.select_all(action="DESELECT")
    for obj in curves:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = curves[0]
    bpy.ops.object.convert(target="MESH")
model_objects = [o for o in model_collection.objects if o.type == "MESH" and o.data.materials]
model_objects.extend(o for o in external_assets.objects if o.type == "MESH" and o.data.materials)
by_material = {}
for obj in model_objects:
    mat = obj.data.materials[0]
    by_material.setdefault(mat, []).append(obj)
for mat, objects in by_material.items():
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    bpy.context.view_layer.objects.active.name = "PAVILION · " + mat.name
bpy.ops.object.select_all(action="DESELECT")
for obj in list(model_collection.objects) + list(external_assets.objects):
    if obj.type == "MESH" and obj.data.materials:
        obj.select_set(True)
bpy.context.view_layer.objects.active = next(o for o in model_collection.objects if o.type == "MESH" and o.data.materials)
bpy.ops.export_scene.gltf(filepath=os_path.join(OUT, "ceremony-pavilion.glb"), export_format="GLB", use_selection=True, export_apply=True, export_cameras=False, export_lights=False, export_materials="EXPORT", export_image_format="AUTO")
print("Created Blender project and GLB:", OUT)
