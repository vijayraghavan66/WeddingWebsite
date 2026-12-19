"""Bake actual diffuse indirect lighting from the tower's authored Cycles scene.
Uses its existing nonoverlapping UV atlas for runtime light map.
"""
import bpy,sys,pathlib
root=pathlib.Path(__file__).resolve().parents[1];out=root/'assets/visual-master'
bpy.ops.wm.open_mainfile(filepath=str(out/'sculptural-master.blend'))
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
tower=bpy.data.objects['TowerCrown'];tower.hide_set(False);tower.hide_render=False
for name in ['TowerFar','Sculpture_Master','Sculpture','SculptureFar']:
 o=bpy.data.objects.get(name)
 if o:o.hide_render=True
# Existing niche instances remain in the scene, so they contribute to bounce.
mat=tower.data.materials[0];node=mat.node_tree.nodes.new('ShaderNodeTexImage')
im=bpy.data.images.new('Tower bounced irradiance',1024,1024,alpha=False);node.image=im;mat.node_tree.nodes.active=node
tower.data.uv_layers.active_index=1
bpy.ops.object.select_all(action='DESELECT');tower.select_set(True);bpy.context.view_layer.objects.active=tower
scene.render.bake.use_selected_to_active=False;scene.render.bake.margin=12
scene.render.bake.use_pass_direct=False;scene.render.bake.use_pass_indirect=True;scene.render.bake.use_pass_color=False
bpy.ops.object.bake(type='DIFFUSE')
im.filepath_raw=str(out/'tower-indirect.png');im.file_format='PNG';im.save()
print('Indirect lightmap baked in Cycles.')
