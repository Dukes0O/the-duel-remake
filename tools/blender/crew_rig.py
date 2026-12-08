"""The released crew skeleton and its fourteen authored movements.

Every knee bends forward and every joint keeps within JOINTS in tools/people-limits.mjs (PEOPLE-MOTION-CREW). The
walk, the run ('sprint'), the run with a load in both hands ('haul') and the turn on the spot are placed foot by foot
from crew_gait.py: the feet go where the plan puts them and the knees follow, so a foot on the ground keeps still while
the game moves the body by distance.
"""
import math

import bpy
from mathutils import Matrix, Vector

from crew_gait import GAIT, plan, stride_of

CREW_DURATIONS = {'idle':2, 'walk':1, 'sprint':.65, 'jump':.8, 'knockdown':1, 'get-up':1.2,
                  'aim':1, 'fire':.3, 'reload':2.2, 'repair':1.2, 'enter':.8, 'exit':.8, 'turn':.75,
                  'haul':.75}


def place_bone(pb, head, tail, yaw=0.):
    """Point a bone from head to tail, turned `yaw` about the upright first, so a knee keeps facing its foot."""
    turned = Matrix.Rotation(yaw, 3, 'Z') @ pb.bone.matrix_local.to_3x3()
    swing = (turned @ Vector((0, 1, 0))).rotation_difference((tail - head).normalized()).to_matrix()
    pb.matrix = Matrix.Translation(head) @ (swing @ turned).to_4x4()
    bpy.context.view_layer.update()


def ankle_bend(shin, foot):
    """The ankle's bend from rest in radians, positive with the toes pointed (as tools/test-crew-motion.mjs reads it)."""
    def between(a, b):
        return a.angle(b)
    rest = between(shin.bone.tail_local - shin.bone.head_local, foot.bone.tail_local - foot.bone.head_local)
    return rest - between(shin.tail - shin.head, foot.tail - foot.head)


def place_leg(rig, suffix, ankle, pitch=0., yaw=0., free=None):
    """Put the ankle at `ankle` (rig space) with the knee bent forward, over the foot. A positive pitch lifts the toes.

    free: for a foot in the air, the ankle's allowed bend (radians, toes pointed positive). The foot keeps to it
    by following its shin, as a swinging foot does."""
    thigh, shin, foot = (rig.pose.bones[name + '.' + suffix] for name in ('thigh', 'shin', 'foot'))
    hip = thigh.head.copy()
    first, second = thigh.bone.length, shin.bone.length
    reach = Vector(ankle) - hip
    distance = max(abs(first - second) + 1e-4, min(reach.length, first + second - 1e-4))
    direction = reach.normalized()
    ahead = Matrix.Rotation(yaw, 3, 'Z') @ Vector((0, -1, 0))
    ahead -= direction * ahead.dot(direction)
    along = (first * first - second * second + distance * distance) / (2 * distance)
    knee = hip + direction * along + ahead.normalized() * math.sqrt(max(0., first * first - along * along))
    place_bone(thigh, hip, knee, yaw)
    place_bone(shin, knee, hip + direction * distance, yaw)
    def tilt(angle):
        turn = Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(-angle, 3, 'X')
        foot.matrix = Matrix.Translation(foot.head.copy()) @ (turn @ foot.bone.matrix_local.to_3x3()).to_4x4()
        bpy.context.view_layer.update()
    tilt(pitch)
    if free:
        bend = ankle_bend(shin, foot)
        if bend < free[0]:
            tilt(pitch - (free[0] - bend))
        elif bend > free[1]:
            tilt(pitch + (bend - free[1]))


def measure_legs(rig, body):
    """The legs as built, at rest: hip and ankle joints, bone lengths, and each boot's sole, heel and toe edges."""
    bpy.context.view_layer.update()
    to_rig = rig.matrix_world.inverted() @ body.matrix_world
    evaluated = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    groups = {g.index: g.name for g in body.vertex_groups}
    legs = {}
    for suffix in 'LR':
        thigh, shin, foot = (rig.pose.bones[name + '.' + suffix] for name in ('thigh', 'shin', 'foot'))
        ankle = foot.head.copy()
        boot = [to_rig @ evaluated.data.vertices[v.index].co for v in body.data.vertices
                if any(groups[g.group] == 'foot.' + suffix and g.weight > .65 for g in v.groups)]
        low = min(p.z for p in boot)
        sole = [p for p in boot if p.z < low + .02]
        heel = max(sole, key=lambda p: p.y)
        toe = min(sole, key=lambda p: p.y)
        legs[suffix] = {'hip': tuple(thigh.head), 'ankle': tuple(ankle),
                        'heel': (heel.y - ankle.y, heel.z - ankle.z), 'toe': (toe.y - ankle.y, toe.z - ankle.z),
                        'sole': low - ankle.z}
        legs['reach'] = thigh.bone.length + shin.bone.length
    legs['leg'] = sum(legs[s]['hip'][2] for s in 'LR') / 2
    return legs


def pose_gait(rig, row, clip, legs):
    """One sample of crew_gait's plan: hips, chest and arms first, then each leg to its foot."""
    g = GAIT[clip]
    bones = rig.pose.bones
    bones['root'].location = (row['sway'], row['hip'] - legs['leg'], 0)
    bones['pelvis'].rotation_euler = (row['lean'] * .5, row['pelvis_yaw'], 0)
    bones['chest'].rotation_euler = (row['lean'] * .5, row['chest_yaw'], 0)
    bones['head'].rotation_euler = (-row['lean'] * .6, 0, 0)
    for suffix in 'LR':
        bones['upper_arm.' + suffix].rotation_euler = (row['arm'][suffix], 0, 0)
        bones['forearm.' + suffix].rotation_euler = (-row['elbow'][suffix], 0, 0)
    bpy.context.view_layer.update()
    for suffix in 'LR':
        # JOINTS.ankle is -30 to 50 degrees; a foot in the air keeps a margin inside it.
        free = None if row['ground'][suffix] else (math.radians(-24), math.radians(44))
        place_leg(rig, suffix, row['ankle'][suffix], row['pitch'][suffix], row['yaw'][suffix], free)


def make_rig(name, height, wide):
    scale = height / 1.83
    armature=bpy.data.armatures.new(name+' skeleton')
    rig=bpy.data.objects.new(name+' rig',armature)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(label,head,tail,parent=None):
        b=armature.edit_bones.new(label)
        b.head=Vector((head[0]*wide,head[1],head[2]))*scale
        b.tail=Vector((tail[0]*wide,tail[1],tail[2]))*scale
        if parent:
            b.parent=armature.edit_bones[parent]
    bone('root',(0,0,0),(0,0,.15))
    bone('pelvis',(0,0,.94),(0,0,1.09),'root')
    bone('chest',(0,0,1.09),(0,0,1.47),'pelvis')
    bone('neck',(0,0,1.47),(0,0,1.56),'chest')
    bone('head',(0,0,1.56),(0,0,1.8),'neck')
    for side,suffix in [(-1,'L'),(1,'R')]:
        bone('thigh.'+suffix,(side*.108,0,.94),(side*.15,-.033,.56),'pelvis')
        bone('shin.'+suffix,(side*.15,-.033,.56),(side*.173,0,.20),'thigh.'+suffix)
        bone('foot.'+suffix,(side*.173,0,.20),(side*.175,-.18,.06),'shin.'+suffix)
        bone('upper_arm.'+suffix,(side*.235,0,1.425),(side*.279,-.014,1.18),'chest')
        bone('forearm.'+suffix,(side*.279,-.014,1.18),(side*.293,-.043,.95),'upper_arm.'+suffix)
        bone('hand.'+suffix,(side*.293,-.043,.95),(side*.298,-.05,.82),'forearm.'+suffix)
    bpy.ops.object.mode_set(mode='OBJECT')
    return rig


def animate(rig, body, height, durations=CREW_DURATIONS, pose=None, reach=None):
    scale = height / 1.83
    scene = bpy.context.scene
    scene.render.fps = 24
    rig.animation_data_create()
    for pb in rig.pose.bones:
        pb.rotation_mode='XYZ'
    actions={}
    ground_samples=[]
    support_indices={}
    for vertex in body.data.vertices:
        for group in vertex.groups:
            if group.weight>.65:
                support_indices.setdefault(body.vertex_groups[group.group].name,[]).append(vertex.index)

    def support_heights():
        bpy.context.view_layer.update()
        evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        return {group:min((evaluated.matrix_world@evaluated.data.vertices[index].co).z for index in indices)
                for group,indices in support_indices.items()}

    def plant_recovery_hands():
        # Offline pose authoring only. Find shoulder pitch that makes each hand
        # share the body/leg support plane. The exported keys contain the result;
        # no simulation or runtime camera/offset correction is involved.
        heights=support_heights()
        floor=min(value for group,value in heights.items()
                  if not any(word in group for word in ['arm','hand']))
        for suffix in ['L','R']:
            pb=rig.pose.bones['upper_arm.'+suffix]
            def distance(angle):
                pb.rotation_euler.x=angle
                bpy.context.view_layer.update()
                evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
                height=min((evaluated.matrix_world@evaluated.data.vertices[index].co).z
                           for index in support_indices['hand.'+suffix])
                return abs(height-(floor+.006))
            best=min([-.1*i for i in range(-8,19)],key=distance)
            best=min([best+(i-5)*.012 for i in range(11)],key=distance)
            pb.rotation_euler.x=best

    def plant_sole(suffix):
        """Bake ankle pitch with a level, downward-facing sole at this key."""
        indices=support_indices['foot.'+suffix]
        sole=[index for index in indices if body.data.vertices[index].co.z<.04*scale]
        pb=rig.pose.bones['foot.'+suffix]
        authored=pb.rotation_euler.x
        def error(angle):
            pb.rotation_euler.x=angle
            bpy.context.view_layer.update()
            evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
            zs=[evaluated.data.vertices[index].co.z for index in sole]
            boot=[evaluated.data.vertices[index].co.z for index in indices]
            return max(zs)-min(zs)+max(0,sum(zs)/len(zs)-sum(boot)/len(boot))*5+.002*abs(angle-authored)
        best=min([i*.1 for i in range(-25,26)],key=error)
        best=min([best+(i-5)*.012 for i in range(11)],key=error)
        pb.rotation_euler.x=best
    legs = measure_legs(rig, body)
    # How far one cycle of each foot movement carries the person (radians for the turn). The exporter writes it on
    # the skeleton's node; src/gait.js reads it there and moves the movement by distance.
    rig['gait'] = {clip: round(stride_of(clip, legs), 5) for clip in durations if clip in GAIT}

    def sagittal(pb, forward):
        """Point a leg bone `forward` radians ahead of straight down, keeping its rest splay to the side."""
        rest = pb.bone.matrix_local.to_3x3() @ Vector((0, 1, 0))
        turn = Matrix.Rotation(-(forward - math.atan2(-rest.y, -rest.z)), 3, 'X')
        return turn @ rest

    for clip, duration in durations.items():
        # Key the smotherer's staggered joints, brief strike and every foot movement on actual frames.
        # The released crew retains its original nine support samples for the other movements.
        samples = round(duration*24) if pose or clip in GAIT else 8
        frames = [1+round(duration*24*i/samples) for i in range(samples+1)]
        steps = plan(clip, legs, samples) if clip in GAIT else None
        action=bpy.data.actions.new(clip)
        rig.animation_data.action=None
        for i,frame in enumerate(frames):
            p=i/samples
            wave=math.sin(p*math.tau)
            for pb in rig.pose.bones:
                pb.rotation_euler=(0,0,0)
                pb.location=(0,0,0)
            def rot(label,x=0,y=0,z=0):
                rig.pose.bones[label].rotation_euler=(x,y,z)
            if clip=='idle':
                # Soft knees: a thigh turning forward (negative) and a shin turning back (positive) bend them forward.
                rot('chest',.012*wave)
                rot('head',0,.035*wave)
                rot('thigh.L',-.035)
                rot('shin.L',.07)
                rot('thigh.R',-.02)
                rot('shin.R',.04)
            elif steps:
                pose_gait(rig, steps[i], clip, legs)
            elif clip=='jump':
                # Knees and hips tuck up and forward; the toes point down.
                lift=math.sin(p*math.pi)
                rot('chest',-.12*lift)
                for suffix in ['L','R']:
                    rot('thigh.'+suffix,-.7*lift)
                    rot('shin.'+suffix,1.1*lift)
                    rot('foot.'+suffix,.35*lift)
                    rot('upper_arm.'+suffix,-.4*lift)
                    rot('forearm.'+suffix,-.5*lift)
            elif clip=='knockdown':
                fall=min(1,p*1.5)
                rot('root',math.pi*.49*fall)
                rot('chest',-.05*fall)
                rot('upper_arm.L',-.19*fall,0,-.55*fall)
                rot('upper_arm.R',-.19*fall,0,.62*fall)
                rot('shin.L',.08*fall)
                rot('shin.R',.04*fall)
                rot('foot.L',.75*fall)
                rot('foot.R',.75*fall)
            elif clip=='get-up':
                # Prone -> palms and one knee drawn under -> the other boot planted ahead -> crouch -> rise.
                # Each row is an authored support phase, not one diagonal lift. The legs are given as angles
                # ahead of straight down in the world, so every knee bends forward: a shin always lies further
                # back than its thigh. The hip bends by the thigh's angle plus the body's pitch. Lying prone, the
                # toes point about 40 degrees, inside JOINTS.ankle on every body.
                stages=[
                    (1.54,-.05,-1.50,-1.58,-1.52,-1.58,.72,-.19,0),
                    (1.50,-.10,-1.38,-1.58,-1.45,-1.62,.72,-.3,-.15),
                    (1.38,-.30,-.85,-1.70,-1.20,-1.65,.70,-.6,-.3),
                    (1.10,.20,-.05,-1.55,-1.00,-1.35,.55,-.9,-.3),
                    (.90,.25,.05,-1.50,.65,-.25,.4,-.9,-.15),
                    (.55,.15,.95,-.42,.80,-.38,.3,-.7,-.4),
                    (.20,.05,.55,-.35,.45,-.30,.08,-.4,-.3),
                    (.05,0,.18,-.12,.15,-.10,.02,-.1,-.1),
                    None]
                if stages[i]:
                    root_pitch,chest_pitch,thigh_l,shin_l,thigh_r,shin_r,ankle,arm,elbow=stages[i]
                    rot('root',root_pitch)
                    rot('chest',chest_pitch)
                    bpy.context.view_layer.update()
                    for suffix,thigh,shin in [('L',thigh_l,shin_l),('R',thigh_r,shin_r)]:
                        upper=rig.pose.bones['thigh.'+suffix]
                        lower=rig.pose.bones['shin.'+suffix]
                        hip=upper.head.copy()
                        knee=hip+sagittal(upper,thigh)*upper.bone.length
                        place_bone(upper,hip,knee)
                        place_bone(lower,knee,knee+sagittal(lower,shin)*lower.bone.length)
                    for suffix in ['L','R']:
                        rot('foot.'+suffix,ankle)
                        rot('upper_arm.'+suffix,arm,0,-.35 if suffix=='L' else .4)
                        rot('forearm.'+suffix,elbow)
            elif clip in ['aim','fire','reload']:
                recoil=math.sin(p*math.pi)*.16 if clip=='fire' else .015*wave
                rot('upper_arm.R',-1.12-recoil,0,-.2)
                rot('forearm.R',-.60,0,-.1)
                rot('upper_arm.L',-.96,0,.22)
                rot('forearm.L',-.9,0,.15)
                rot('chest',-.03-recoil*.25,0,.06)
                if clip=='reload':
                    rot('upper_arm.L',-.5-.4*math.sin(p*math.pi),0,.3)
                    rot('forearm.L',-.4-1.0*math.sin(p*math.pi),0,.15)
                rot('head',.025*wave)
            elif clip=='repair':
                rot('chest',-.32+.045*wave)
                rot('thigh.L',-.12)
                rot('shin.L',.25)
                rot('head',.12)
                rot('upper_arm.R',-.85+.22*wave,0,-.1)
                rot('forearm.R',-.7-.2*wave)
                rot('upper_arm.L',-.65,0,.1)
                rot('forearm.L',-.5)
            elif clip in ['enter','exit']:
                t=p if clip=='enter' else 1-p
                crouch=math.sin(t*math.pi*.75)
                rot('chest',-.5*crouch,0,-.25*t)
                # The left leg steps up into the car, its knee forward. A thigh lifted further than .6 rad pulls the
                # cloth that follows the pelvis (Rook's and Odessa's) past 1.6 times its length over the knee.
                rot('thigh.L',-.6*crouch)
                rot('shin.L',1.15*crouch)
                rot('thigh.R',-.36*crouch)
                rot('shin.R',.58*crouch)
                rot('upper_arm.R',-1.12*crouch,0,-.45*t)
                rot('forearm.R',-.45*crouch)
                rot('upper_arm.L',-.5*crouch,0,.2*t)
            elif pose:
                pose(clip,p,rot)
                if reach:
                    reach(rig,clip,p)
            # Key the pose as placed. The recording is attached only now: while it is attached, every scene update
            # puts the bones back to the keys already written, and the placing above updates the scene to read joints.
            values=[(pb,tuple(pb.rotation_euler),tuple(pb.location)) for pb in rig.pose.bones]
            rig.animation_data.action=action
            for pb,rotation,location in values:
                pb.rotation_euler=rotation
                pb.location=location
                pb.keyframe_insert(data_path='rotation_euler',frame=frame)
                pb.keyframe_insert(data_path='location',frame=frame)
            rig.animation_data.action=None
        rig.animation_data.action=action
        # Grounded samples. Jump adds no root rise: simulation owns airHeight. The foot movements are placed on the
        # ground already, and a runner's flight must stay in the air.
        for frame in frames if not steps else ():
            scene.frame_set(frame)
            bpy.context.view_layer.update()
            # The right boot is planted from the row that brings it forward; before that its toes rest behind.
            if clip=='get-up' and frame>=frames[4]:
                sides=['L','R'] if frame>=frames[6] else ['R']
                for suffix in sides:
                    plant_sole(suffix)
                    rig.pose.bones['foot.'+suffix].keyframe_insert(data_path='rotation_euler',frame=frame)
            if clip=='get-up' and frame<=frames[4]:
                plant_recovery_hands()
                for suffix in ['L','R']:
                    rig.pose.bones['upper_arm.'+suffix].keyframe_insert(data_path='rotation_euler',frame=frame)
                bpy.context.view_layer.update()
            evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
            floor=min((evaluated.matrix_world@v.co).z for v in evaluated.data.vertices)
            rig.pose.bones['root'].location.y-=floor
            rig.pose.bones['root'].keyframe_insert(data_path='location',frame=frame)
            if (clip=='knockdown' and frame==frames[-1]) or (clip=='get-up' and frame in frames[::2]):
                ground_samples.append(dict(clip=clip,time=(frame-1)/24,
                    minimumWorldHeightByWeightedRegion={group:round(height,5) for group,height in support_heights().items()},
                    method='Minimum deformed vertex world Z, vertices with region weight >0.65; metres.'))
        actions[clip]=action
        track=rig.animation_data.nla_tracks.new()
        track.name=clip
        track.strips.new(clip,1,action)
        track.mute=True
    rig.animation_data.action=None
    for pb in rig.pose.bones:
        pb.rotation_euler=(0,0,0)
        pb.location=(0,0,0)
    scene.frame_set(1)
    bpy.context.view_layer.update()
    return actions, ground_samples


def bind_body(body, height, width, jointed=False):
    # Keep each carved arm on its own bone chain. No weight crosses the air
    # below an armpit, even where the original photograph had touching cloth.
    groups = {}
    def ramp(x, a, b):
        t = max(0.,min(1.,(x-a)/(b-a)))
        return t*t*(3-2*t)
    def chain(z, levels):
        for (lo, first), (hi, second) in zip(levels, levels[1:]):
            if z <= hi:
                # Ease the elbow into its long blend; use a uniform gradient
                # across the hips and knees so thick cloth does not stretch.
                t = ramp(z,lo,hi) if first.startswith(('hand','forearm','upper_arm')) else max(0.,min(1.,(z-lo)/(hi-lo)))
                return [(first,1-t),(second,t)]
        return [(levels[-1][1],1.)]
    for v in body.data.vertices:
        x, _, z = v.co / (height/1.83)
        side = '.L' if x < 0 else '.R'
        arm = float(any(body.vertex_groups[g.group].name.startswith('part_arm') for g in v.groups))
        # A rebuilt trouser has a curved seat. Its weight transition extends
        # down the top of the trousers so the enter motion distributes the bend.
        if jointed:
            t = max(0., min(1., (z-.47)/(1.13-.47)))
            leg = (1-arm)*(1-(.75*t+.25*t*t*(3-2*t)))
        else:
            leg = (1-arm)*(1-ramp(z,.70,1.03))
        weighted = {}
        for share, levels in [
            (arm, [(0,'hand'+side),(.85,'hand'+side),(.93,'forearm'+side),
                   (1.50,'upper_arm'+side)]),
            (leg, [(0,'foot'+side),(.16,'foot'+side),(.25,'shin'+side),
                   (.38,'shin'+side),(.74,'thigh'+side)]),
            (1-arm-leg, [(0,'pelvis'),(1.02,'pelvis'),(1.19,'chest'),(1.45,'chest'),
                         (1.51,'neck'),(1.55,'neck'),(1.61,'head')])]:
            for joint,w in chain(z,levels):
                if joint.startswith(('thigh','shin')):
                    # The legs are separate below the crotch. Cross-weight only the shared
                    # seat, keeping each knee and boot on its own leg. Otherwise the fifth
                    # joint drops in and out at neighbouring vertices during a high step.
                    reach = .18
                    if jointed:
                        # Spread each thigh's influence gradually into a handspan at
                        # the seat. A short flared region creased the inside trouser leg.
                        reach = .15 * max(0., min(1., (z-.44)/.56)) if joint.startswith('thigh') else 0.
                    right = max(0.,min(1.,(x/width+reach)/(2*reach))) if reach else float(x>0)
                    for suffix,portion in [('.L',1-right),('.R',right)]:
                        key=joint.split('.')[0]+suffix
                        weighted[key]=weighted.get(key,0)+share*w*portion
                else:
                    weighted[joint] = weighted.get(joint,0)+share*w
        weights = sorted(weighted.items(),key=lambda item:-item[1])[:4]
        total = sum(w for _,w in weights)
        for joint,w in weights:
            if w <= 0:
                continue
            if joint not in groups:
                groups[joint] = body.vertex_groups.new(name=joint)
            groups[joint].add([v.index],w/total,'REPLACE')
    for group in list(body.vertex_groups):
        if group.name.startswith('part_'):
            body.vertex_groups.remove(group)
