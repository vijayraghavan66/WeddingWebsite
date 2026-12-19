"""Original 3D rose mesh: overlapping curled petals with linear color variation.
Dense master and simplified runtime mesh authored from the same petal surfaces."""
import bpy,math,random,pathlib
from math import pi,sin,cos
from mathutils import Vector
out=pathlib.Path(__file__).resolve().parents[1]/'assets/royal-lighting'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
m=bpy.data.materials.new('Fresh velvet rose petal');m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Roughness'].default_value=.58;p.inputs['Subsurface Weight'].default_value=.15
p.inputs['Sheen Weight'].default_value=.25
vc=m.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='Petal';m.node_tree.links.new(vc.outputs['Color'],p.inputs['Base Color'])
def rose(name,nu,nv):
    v=[];f=[];colors=[]
    for layer,(n,r,h,spread) in enumerate([(4,.22,.85,.28),(5,.39,.74,.42),(7,.62,.57,.49),(9,.84,.39,.55),(11,1,.21,.59)]):
        for j in range(n):
            a=2*pi*j/n+layer*.72+.095*sin(j*14.1+layer);start=len(v)
            variation=1+.065*sin(j*13.7+layer*5)
            for i in range(nu+1):
                t=i/nu;rr=r*(.18+.82*t)*variation;w=spread*r*(.08+.92*sin(pi*t*.85)**.66)
                for k in range(nv+1):
                    u=k/nv*2-1
                    # Rounded curled petal lip, deeply cupped center and asymmetrical ruffles.
                    side=w*u;radial=rr-.26*r*u*u*t**3;curl=(.15+.16*u*u)*sin(pi*t)**2
                    z=h*(.25+.75*sin(t*pi*.73))+curl+.08*t**4*sin(u*6+j*.8)-.12*t**5
                    v.append((radial*cos(a)-side*sin(a),radial*sin(a)+side*cos(a),z))
                    edge=(abs(u)**3*.15+t*.23);pigment=.65+.35*variation
                    colors.append((.16*pigment+.22*edge,.008+.024*edge,.017+.045*edge,1))
            for i in range(nu):
                for k in range(nv):
                    q=start+i*(nv+1)+k;f.append((q,q+1,q+nv+2,q+nv+1))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],f);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);mesh.materials.append(m)
    c=mesh.color_attributes.new(name='Petal',type='FLOAT_COLOR',domain='POINT')
    for idx,color in enumerate(colors):c.data[idx].color=color
    for poly in mesh.polygons:poly.use_smooth=True
    return o
master=rose('Rose_Master',28,16);master.hide_render=True;master.hide_set(True)
runtime=rose('Rose',10,5)
bpy.ops.object.select_all(action='DESELECT');runtime.select_set(True);bpy.context.view_layer.objects.active=runtime
bpy.ops.export_scene.gltf(filepath=str(out/'rose.glb'),export_format='GLB',use_selection=True,export_all_vertex_colors=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.world.color=(.18,.19,.22)
bpy.ops.object.camera_add(location=(2.8,-4.2,4.5));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.4))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=58;scene.camera=cam
for loc,energy,col in [((-3,-4,4),540,(1,.81,.68)),((3,0,3),450,(.75,.86,1))]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=energy;o.data.color=col;o.data.size=4;o.rotation_euler=(Vector((0,0,.4))-o.location).to_track_quat('-Z','Y').to_euler()
scene.render.resolution_x=600;scene.render.resolution_y=600;scene.render.resolution_percentage=100;scene.render.filepath=str(out/'rose-cycles.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'rose-master.blend'),compress=True);bpy.ops.render.render(write_still=True)
