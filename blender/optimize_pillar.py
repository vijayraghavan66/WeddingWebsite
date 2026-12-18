"""Build a reusable web column from Defoe Shamin's CC BY 4.0 temple scan.
Run: blender -b -t 2 --python blender/optimize_pillar.py
"""
from pathlib import Path
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
source = root / "assets/external-models/indian_temple_pillar.glb"
output = root / "assets/heritage-pillar.glb"
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(source))
parts = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.context.view_layer.update()
points = [o.matrix_world @ Vector(c) for o in parts for c in o.bound_box]
minimum = Vector(tuple(min(p[i] for p in points) for i in range(3)))
maximum = Vector(tuple(max(p[i] for p in points) for i in range(3)))
center = Vector(((minimum.x + maximum.x)/2, (minimum.y + maximum.y)/2, minimum.z))
scale = 3.65 / (maximum.z - minimum.z)
print("Source bounds:", minimum, maximum)
for obj in parts:
    matrix = obj.matrix_world.copy()
    obj.parent = None
    obj.matrix_world = matrix
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(obj.data.polygons) > 5000:
        mod = obj.modifiers.new("Preserve carved silhouette", "DECIMATE")
        mod.ratio = 0.065
        bpy.ops.object.modifier_apply(modifier=mod.name)
    for v in obj.data.vertices:
        v.co = (v.co - center) * scale
    obj.data.update()
bpy.ops.object.select_all(action="DESELECT")
for obj in parts:
    obj.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
column = bpy.context.object
column.name = "Heritage carved granite pillar"
column["attribution"] = "Indian Temple Pillar by Defoe Shamin, CC BY 4.0; decimated and normalized"
column.data.calc_loop_triangles()
print("Output triangles:", len(column.data.loop_triangles))
bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB",
                          use_selection=True, export_extras=True,
                          export_image_format="JPEG", export_jpeg_quality=88)
print("Output bytes:", output.stat().st_size)
