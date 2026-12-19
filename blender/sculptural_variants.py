"""Four distinct cropped high-relief panels from Defoe Shamin's CC BY 4.0 Indian Temple Pillar.
Retains scan UVs and photographs, rotates each thin face to front before export."""
import bpy, pathlib, numpy as np, math
from mathutils import Vector,Matrix
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'assets/royal-stage'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/external-models/indian_temple_pillar.glb'));bpy.context.view_layer.update()
keep=[o for o in bpy.context.scene.objects if o.type=='MESH' and len(o.data.polygons)>50000]
for i,o in enumerate(keep):
 m=o.matrix_world.copy();o.parent=None;o.matrix_world=Matrix.Identity(4);o.data=o.data.copy();o.data.transform(m)
 # orient the shallow dimension toward the viewer; retain vertical direction from source
 pts=np.array([tuple(v.co) for v in o.data.vertices]);xy=pts[:,:2];_,vec=np.linalg.eigh(np.cov(xy.T));n=vec[:,0]
 o.data.calc_loop_triangles()
 norm=np.sum([np.array(tuple(p.normal)[:2])*p.area for p in o.data.polygons],axis=0)
 if float(np.dot(norm,n))<0:n=-n
 theta=-math.pi/2-math.atan2(n[1],n[0]);o.data.transform(Matrix.Rotation(theta,4,'Z'))
 pts=np.array([tuple(v.co) for v in o.data.vertices]);lo=pts.min(0);hi=pts.max(0);c=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]))
 height=hi[2]-lo[2]
 for v in o.data.vertices:v.co=(v.co-c)/height
 o.name='ReliefVariant'+str(i+1);o['source']='Indian Temple Pillar, Defoe Shamin, CC BY 4.0'
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 mod=o.modifiers.new('Runtime relief preservation','DECIMATE');mod.ratio=6500/len(o.data.loop_triangles);bpy.ops.object.modifier_apply(modifier=mod.name);o.data.calc_loop_triangles()
 print(o.name,len(o.data.loop_triangles),tuple(round(x,3) for x in o.dimensions),flush=True)
for o in list(bpy.context.scene.objects):
 if o not in keep:bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=str(OUT/'relief-variants.glb'),export_format='GLB',use_selection=True,export_apply=True)
