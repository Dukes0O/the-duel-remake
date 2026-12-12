"""CAR-METHOD-TRIAL: render car GLBs the same way, at the game's menu and chase cameras and a front three-quarter.

    blender -b --python tools/blender/trials/car-trial-scene.py -- --out <dir> --car A=<path.glb> --car B=<path.glb>

Each car is rendered alone in one scene: the same grey ground, sun and sky, the same cameras. Cameras copy the game's
(tools/vehicle-art-check.js GAME_VIEWS, three.js metres, +Y up, the car's nose at +Z); three.js (x, y, z) is Blender
(x, -z, y).
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
out = Path(args[args.index('--out') + 1]).resolve()
cars = [a.split('=', 1) for i, a in enumerate(args) if i and args[i - 1] == '--car']
out.mkdir(parents=True, exist_ok=True)

VIEWS = {
    'menu': ([7.7, 2.85, 6.4], [-2.8, .95, 2.6], 48),
    'chase': ([0, 3.65, -8.7], [0, 1.05, 26], 55),
    # The reference's front three-quarter: low, ahead and to the car's left.
    'front-three-quarter': ([3.9, 1.05, 5.4], [0, .62, .2], 38),
}


def b(v):
    return Vector((v[0], -v[2], v[1]))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items.keys() else 'BLENDER_EEVEE'
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('studio'); scene.world = world; world.use_nodes = True
    bg = world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .64, .66, 1); bg.inputs[1].default_value = .9
    bpy.ops.mesh.primitive_plane_add(size=60)
    ground = bpy.context.object
    mat = bpy.data.materials.new('ground'); mat.use_nodes = True
    mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.45, .46, .46, 1)
    mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .9
    ground.data.materials.append(mat)
    bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), 0, math.radians(35)))
    bpy.context.object.data.energy = 3.2
    # Soft shadows, as under the references' overcast sky (round 2): a hard sun drew the scoop's shadow as a second scoop.
    bpy.context.object.data.angle = math.radians(14)
    return scene


if '--close' in args:
    VIEWS = {'nose-quarter': ([2.4, 1.15, 4.6], [.1, .72, 1.9], 34), 'nose-front': ([.3, .95, 6.5], [0, .7, 2.0], 22),
             'nose-high': ([1.6, 2.4, 4.4], [0, .8, 1.5], 36)}
ORTHO = {'ortho-top': ((0, 30, 0), (0, 0, 0), 5.2), 'ortho-side': ((30, .65, 0), (0, .65, 0), 5.2)} if '--ortho' in args else {}

for label, path in cars:
    scene = reset()
    bpy.ops.import_scene.gltf(filepath=path)
    for name, (position, look, fov) in VIEWS.items():
        cam_data = bpy.data.cameras.new(name); cam_data.sensor_fit = 'VERTICAL'; cam_data.angle = math.radians(fov)
        cam = bpy.data.objects.new(name, cam_data); scene.collection.objects.link(cam)
        cam.location = b(position)
        cam.rotation_euler = (b(look) - b(position)).to_track_quat('-Z', 'Y').to_euler()
        scene.camera = cam
        scene.render.filepath = str(out / f'{label}-{name}.png')
        bpy.ops.render.render(write_still=True)
        print('wrote', scene.render.filepath)
    for name, (position, look, scale) in ORTHO.items():
        cam_data = bpy.data.cameras.new(name); cam_data.type = 'ORTHO'; cam_data.ortho_scale = scale
        cam = bpy.data.objects.new(name, cam_data); scene.collection.objects.link(cam)
        cam.location = b(position)
        up = 'Y' if name != 'ortho-top' else 'Y'
        cam.rotation_euler = (b(look) - b(position)).to_track_quat('-Z', up).to_euler()
        scene.camera = cam
        scene.render.filepath = str(out / f'{label}-{name}.png')
        bpy.ops.render.render(write_still=True)
        print('wrote', scene.render.filepath)
