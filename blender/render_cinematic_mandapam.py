"""Cycles verification of the runtime composition, including the scan-derived pillars."""
import bpy, pathlib, math
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parents[1]
out=root/'assets/cinematic-hall'
bpy.ops.wm.open_mainfile(filepath=str(out/'mandapam-master.blend'))
scene=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(root/'assets/royal-lighting/pillar-lit.glb'))
pieces=[o for o in bpy.context.selected_objects if o.type=='MESH']
for o in pieces:
 # Flatten imported hierarchy; use the scan's normalized local coordinates.
 m=o.matrix_world.copy();o.parent=None;o.matrix_world=m
 bpy.context.view_layer.objects.active=o
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 for i,(x,y) in enumerate([(-3.24,-1.62),(3.24,-1.62),(-3.24,1.62),(3.24,1.62)]):
  col=o if i==0 else o.copy()
  if i: bpy.context.collection.objects.link(col)
  col.location=(x,y,.68);col.scale=(1,1.15,.79)
  if y>0: col.rotation_euler.z=math.pi
scene.cycles.use_denoising=False
scene.cycles.samples=24
scene.render.filepath=str(out/'mandapam-cycles.png')
bpy.ops.render.render(write_still=True)
