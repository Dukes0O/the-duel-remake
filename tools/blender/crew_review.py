"""The five-metre crew comparison still used by fidelity-sheet.mjs."""
import hashlib
import json
import math
import bpy
from mathutils import Vector


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def matched_views(root, shots, name, spec, rig, body, far, actions, support, model, editable, round_number, skip_renders):
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Neutral crew review world')
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 16
    scene.render.resolution_x, scene.render.resolution_y = 432, 576
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.fps = 24
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'Medium High Contrast'
    scene.world.color = (.23,.23,.23)
    far.hide_render=True;far.hide_set(True)
    bpy.ops.object.camera_add(location=(0,-5,.96))
    camera=bpy.context.object;camera.name='Matched five metre crew camera'
    camera.data.type='PERSP';camera.data.sensor_fit='VERTICAL';camera.data.sensor_height=32
    camera.data.lens=32/(2*math.tan(math.radians(28)/2))
    camera.rotation_euler=(Vector((0,0,.96))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=camera
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.012))
    floor=bpy.context.object;floor.name='Neutral review floor'
    floor_mat=bpy.data.materials.new('Review neutral grey');floor_mat.diffuse_color=(.22,.22,.22,1)
    floor.data.materials.append(floor_mat)
    for label,location,energy,size in [('Key',(-3,-4,6),500,4),('Fill',(3,-2,3),240,5),('Rim',(0,3,4),350,3)]:
        bpy.ops.object.light_add(type='AREA',location=location)
        light=bpy.context.object;light.name=label;light.data.energy=energy;light.data.size=size
        light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
    rig.animation_data.action=actions['idle'];scene.frame_set(7)
    shots.mkdir(parents=True, exist_ok=True)
    captures=[]
    if not skip_renders:
        for view,yaw in [('front',0),('side',-math.pi/2 if name=='tusk' else math.pi/2),('back',math.pi)]:
            rig.rotation_euler.z=yaw
            path=shots/f'blender-{name}-idle-{view}.png'
            scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
            captures.append(dict(path=path.relative_to(root).as_posix(),sha256=digest(path),
                                 view=view,clip='idle',time=.25,yaw=yaw))
        if name=='rook':
            for clip,sample_time in [('knockdown',1),('get-up',.3),('get-up',.6),('get-up',.9)]:
                rig.animation_data.action=actions[clip];scene.frame_set(round(sample_time*24)+1)
                rig.rotation_euler.z=math.pi/2;bpy.context.view_layer.update()
                evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
                points=[evaluated.matrix_world@v.co for v in evaluated.data.vertices]
                target=Vector(((min(v.x for v in points)+max(v.x for v in points))/2,0,
                    max(.55,(min(v.z for v in points)+max(v.z for v in points))/2)))
                camera.location=target+Vector((0,-6,0))
                camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
                path=shots/f'blender-{name}-{clip}-{sample_time:.2f}-support.png'
                scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
                captures.append(dict(path=path.relative_to(root).as_posix(),sha256=digest(path),
                    view='side-support',clip=clip,time=sample_time,yaw=math.pi/2,
                    cameraBlenderPosition=list(camera.location),cameraBlenderTarget=list(target),distanceMetres=6))
    rig.rotation_euler.z=0
    rig.animation_data.action=actions['idle'];scene.frame_set(7)
    camera.location=(0,-5,.96)
    camera.rotation_euler=(Vector((0,0,.96))-camera.location).to_track_quat('-Z','Y').to_euler()
    counts = {}
    for lod, mesh in [('near', body), ('far', far)]:
        mesh.data.calc_loop_triangles()
        counts[lod] = len(mesh.data.loop_triangles)
    reference = root / spec['sheet']
    crops = [{'view':view, 'crop':[left, spec['crown']-12, right, spec['sole']+2]}
             for view, (left, right, _) in zip(('front','side','back'), spec['crops'].values())]
    if 'photos' in spec:
        for crop, direction in zip(crops, ('front', 'left', 'rear')):
            photo = root / 'tools/blender/references' / spec['photos'].format(direction)
            crop.update(path=photo.relative_to(root).as_posix(), sha256=digest(photo))
    files = [model, editable/(name+'.blend'), editable/(name+'-color.png'), editable/(name+'-surface.png')]
    report = dict(crew=name, round=round_number, blender=bpy.app.version_string, triangles=counts,
        materials=1, texture=[1024,1024], height=spec['height'], clips=list(actions),
        axis='Blender Z-up/-Y-forward, exported Y-up/+Z-forward',
        reference=dict(path=reference.relative_to(root).as_posix(),sha256=digest(reference),crops=crops,
                       process='Photographed clothes and carved head on a jointed base body'),
        camera=dict(position=[0,.96,5],target=[0,.96,0],verticalFov=28,width=432,height=576,distanceMetres=5),
        files={p.name:digest(p) for p in files}, captures=captures, groundSupportSamples=support)
    (shots/f'blender-{name}.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
