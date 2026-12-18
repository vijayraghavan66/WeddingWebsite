"""Run blender -b -t 2 -P bell.py from the project root."""
import bpy, math, json
bpy.ops.wm.read_factory_settings(use_empty=True)
# Bronze casting profile, outer lip through shoulder and inner return
profile=[(.39,-.56),(.44,-.54),(.44,-.51),(.39,-.48),(.37,-.43),(.37,-.41),(.34,-.4),(.27,-.24),(.24,-.1),(.256,-.08),(.256,-.056),(.23,-.044),(.205,.005),(.14,.057),(.103,.068),(.103,.1),(.065,.125),(.044,.17),(.06,.205),(.036,.25),(0,.26),(0,.01),(.16,-.046),(.194,-.11),(.224,-.24),(.29,-.415),(.36,-.53)]
n=36
verts=[(r*math.cos(i*math.tau/n),h,r*math.sin(i*math.tau/n)) for r,h in profile for i in range(n)]
faces=[]
for j in range(len(profile)):
 for i in range(n):
  a=j*n+i;b=j*n+(i+1)%n
  faces.append((a,(a+n)%len(verts),(b+n)%len(verts),b))
mesh=bpy.data.meshes.new("Kovil bell")
mesh.from_pydata(verts,[],faces)
mesh.calc_loop_triangles()
json.dump(dict(vertices=[round(x,5) for v in mesh.vertices for x in v.co],indices=[x for tri in mesh.loop_triangles for x in tri.vertices]),open("bell.json","w"),separators=(',',':'))
