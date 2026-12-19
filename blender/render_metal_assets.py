"""Render saved Blender scene masters with Cycles on Apple Silicon Metal.

Usage:
  blender --background --threads 8 --python blender/render_metal_assets.py -- \
    assets/reconstruction/entrance-workshop.blend=work/entrance-metal.png \
    assets/visual-master/sculptural-master.blend=work/gopuram-metal.png
"""
import bpy
import pathlib
import sys

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if not args:
    raise SystemExit('Pass one or more source.blend=output.png pairs after --')

preferences=bpy.context.preferences.addons['cycles'].preferences
preferences.compute_device_type='METAL'
preferences.get_devices()
metal=[device for device in preferences.devices if device.type=='METAL']
if not metal:
    raise RuntimeError('Blender did not expose an Apple Metal Cycles device')
for device in preferences.devices:
    device.use=device.type=='METAL'
print('Cycles Metal devices:',[(d.name,d.type,d.use) for d in preferences.devices],flush=True)

for pair in args:
    source,output=pair.split('=',1)
    bpy.ops.wm.open_mainfile(filepath=str(pathlib.Path(source).resolve()))
    scene=bpy.context.scene
    if scene.camera is None:
        raise RuntimeError(f'No camera in {source}')
    scene.render.engine='CYCLES'
    scene.cycles.device='GPU'
    scene.cycles.samples=48
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=9
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    output_path=pathlib.Path(output).resolve()
    output_path.parent.mkdir(parents=True,exist_ok=True)
    scene.render.filepath=str(output_path)
    print(f'Metal render: {source} -> {output_path}',flush=True)
    bpy.ops.render.render(write_still=True)
