"""Cycles/Metal previs of the runtime camera curve inside the royal stone mandapam master.

The camera and aim control points are copied from `scene.ts`; three.js (x, y, z) maps to
Blender (x, -z, y) and the pavilion root sits at three (0, -1.35, -10.18).
Usage: blender --background --python blender/previs_journey.py -- OUT_DIR [samples]
"""
import bpy, sys, pathlib
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
out = pathlib.Path(args[0]).resolve(); out.mkdir(parents=True, exist_ok=True)
samples = int(args[1]) if len(args) > 1 else 32
ROOT = pathlib.Path(__file__).resolve().parent.parent

prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'; prefs.get_devices()
if not any(d.type == 'METAL' for d in prefs.devices): raise RuntimeError('No Metal device')
for d in prefs.devices: d.use = d.type == 'METAL'
print('METAL', [(d.name, d.use) for d in prefs.devices], flush=True)

PATH = [(-1.15, .85, 67.2), (-.72, .52, 57.8), (-.40, .42, 46), (0, .52, 35.7), (0, .5, 24), (-.68, .30, 19), (-.85, .52, 12),
        (0, -.22, 8.3), (-.23, .14, 2.3), (-.58, .55, -1.1), (-.24, .55, -1.7), (0, .05, 4.75), (0, 2.1, 12.3)]
AIM = [(0, 10.1, 27), (0, 5.0, 26), (0, 1.62, 27), (0, 1.05, 26), (0, .75, 12), (.10, .75, 2), (.20, .75, -5), (0, -.37, -3),
       (0, .45, -8), (0, 1.25, -10), (0, 1.25, -10), (0, -.65, 1.75), (0, -.65, 4)]

def catmull(points, u):
    # centripetal-free uniform Catmull-Rom, matching THREE.CatmullRomCurve3 default ('centripetal' differs slightly; previs only)
    n = len(points) - 1; t = min(u * n, n - 1e-6); i = int(t); f = t - i
    p = [Vector(points[max(0, min(n, j))]) for j in (i - 1, i, i + 1, i + 2)]
    return .5 * ((2 * p[1]) + (-p[0] + p[2]) * f + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * f * f + (-p[0] + 3 * p[1] - 3 * p[2] + p[3]) * f ** 3)

def to_blender(v):  # three world -> mandapam-local Blender space
    return Vector((v.x, -(v.z + 10.18), v.y + 1.35))

bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'assets/royal-stone/mandapam-master.blend'))
scene = bpy.context.scene
scene.render.engine = 'CYCLES'; scene.cycles.device = 'GPU'; scene.cycles.samples = samples; scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 640, 960
cam = scene.camera; cam.data.angle_y = 0.927  # 53.13° vertical, as in scene.ts
cam.data.sensor_fit = 'VERTICAL'
for name, u in [('pillared-hall', .40), ('water-channels', .50), ('mandapam-approach', .62), ('throne', .72), ('invitation', .84), ('blessings', .95)]:
    eye, look = to_blender(catmull(PATH, u)), to_blender(catmull(AIM, u))
    cam.location = eye; cam.rotation_euler = (look - eye).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = str(out / f'previs-{u:.2f}-{name}.png')
    print('render', name, tuple(round(c, 2) for c in eye), flush=True)
    bpy.ops.render.render(write_still=True)
