"""Carve the head and neck from registered front and profile photographs, in metres."""
import copy
import math

import numpy as np
from hull_model import occupancy, largest_part


def head_shots(person, shot_type, root):
    shots = dict(person.shots)
    head = person.spec['head']
    for name, (centre, crown, chin) in head.get('close', {}).items():
        scale = (person.spec['height'] - person.z(head['chin'])) / (chin - crown)
        ground = int(round(crown + person.spec['height'] / scale))
        file = person.spec['photos'].format('head-' + ('left' if name == 'side' else name))
        shots[name] = shot_type(name, root / 'tools/blender/references' / file,
                                (centre, ground, crown), person.spec['height'], [], 30, True)
    if head.get('close') or 'left' not in shots:
        other = copy.copy(shots['side'])
        other.normal = -other.normal
        shots['left'] = other
    return shots


def curl_relief(rings, shots, bottom, amount):
    """Follow light and shade on the photographed curls above the goggle band."""
    for ring in rings:
        if ring[0,2] <= bottom:
            continue
        directions = ring[:,:2] - ring[:,:2].mean(0)
        directions /= np.maximum(np.linalg.norm(directions, axis=1)[:,None], 1.e-6)
        # Choose the elevation facing this bit of the crown, as for its colour.
        views = list(shots.values())
        view_at = np.argmax(directions @ np.array([shot.normal[:2] for shot in views]).T, axis=1)
        for index, shot in enumerate(views):
            selected = view_at == index
            col, row = shot.px(ring[selected])
            if not len(row):
                continue
            local = shot.sample(col, row).mean(axis=1)
            surround = (shot.sample(col-2, row) + shot.sample(col+2, row)
                        + shot.sample(col, row-2) + shot.sample(col, row+2)).mean(axis=1) / 4
            relief = np.clip((local-surround)/18., -1, 1) * amount
            ring[selected,:2] += directions[selected] * relief[:,None]


def add(person, shot_type, make_object, wrap, root):
    spec = person.spec
    head = spec['head']
    shots = head_shots(person, shot_type, root)
    chin, collar = person.z(head['chin']), person.z(head['neck_to'])
    crown = spec['height']
    front, side = shots['front'], shots['side']
    step = .0035
    def covers(shot):
        def test(x, height, forward):
            col, row = shot.px(np.stack([x, -forward, height], axis=-1))
            return shot.solid(col.ravel(), row.ravel()).reshape(x.shape)
        return test
    limits = ((-.18, .18), (collar, crown), (-.22, .22))
    solid, xs, heights, depths = occupancy(limits, step, [covers(front), covers(side)])
    # Each horizontal slice is an oval. The face flattens at the cheeks and narrows again at the nose.
    front_edge = np.array([depths[np.where(solid[:, j, :])[1]].max() if solid[:, j, :].any() else 0.
                           for j in range(len(heights))])
    # From the profile, separate the nose and lips from the broad plane of the face.
    # Neither the tip of the nose nor the lips run across the full width of the cheek.
    support = max(2, int(.028 / step))
    cheek = np.array([np.percentile(front_edge[max(0,j-support):j+support+1], 15)
                      for j in range(len(heights))])
    for j, z in enumerate(heights):
        ix, iz = np.nonzero(solid[:, j, :])
        if not len(ix):
            continue
        lo, hi = xs[ix].min(), xs[ix].max()
        back, nose = depths[iz].min(), depths[iz].max()
        mid_x = (lo + hi) / 2
        # Cut under the chin inside the shirt, before the shoulder enters the crop.
        neck = z < chin - .012
        rx = max(step, (hi - lo) / 2)
        if neck:
            rx = min(rx, .070)
            back, nose = max(back, -.094), min(nose, .065)
        rz = max(step, (nose - back) / 2)
        middle = (back + nose) / 2
        u = (xs[:, None] - mid_x) / rx
        v = (depths[None, :] - middle) / rz
        oval = head.get('oval', 1.025)
        solid[:, j, :] &= u*u + v*v <= oval
        if chin - .004 < z < crown - .040:
            facial_plane = min(nose, cheek[j] - .008)
            breadth = np.sqrt(np.maximum(0., 1 - u*u))
            cheek_depth = middle + (facial_plane - middle) * breadth
            forward_face = cheek_depth + (nose - facial_plane) * np.exp(-.5 * (u / .23)**2)
            solid[:, j, :] &= depths[None, :] <= forward_face
    solid = largest_part(solid)
    person.joints['neck'] = np.array([0., .005, collar + .008])
    person.joints['head'] = np.array([0., .005, chin + .014])
    sections = [('head', solid)]
    if person.key == 'auntie-solder':
        # The visor pivots above the ears. Its photographed upper shell is a separate solid.
        boundary = person.z(161) + .035 * depths[None, None, :]
        sections = [('head', solid & (heights[None, :, None] <= boundary + .003)),
                    ('visor', solid & (heights[None, :, None] >= boundary))]
    for name, volume in sections:
        # Trace the carved volume on horizontal rings. A decimated voxel surface
        # kept horizontal ridges on her cheeks even after smoothing the individual steps.
        rows = np.where(volume.any(axis=(0,2)))[0]
        rows = np.unique(np.linspace(rows[0], rows[-1], 24 if name == 'head' else 9).astype(int))
        curl = head.get('curl_relief') if name == 'head' else None
        if curl:
            bottom = person.z(curl[0])
            more = np.where((heights > bottom) & volume.any(axis=(0,2)))[0]
            rows = np.unique(np.concatenate([rows, more]))
        angles = np.linspace(0, 2 * math.pi, 44 if curl else 28, endpoint=False)
        rings = []
        for j in rows:
            ix, iz = np.where(volume[:, j, :])
            if not len(ix):
                continue
            cx, cz = (xs[ix].min()+xs[ix].max())/2, (depths[iz].min()+depths[iz].max())/2
            distance = np.arange(0., .27, step / 3)
            xx = cx + np.cos(angles[:,None]) * distance
            zz = cz + np.sin(angles[:,None]) * distance
            xi = np.clip(np.rint((xx - xs[0]) / step).astype(int), 0, len(xs)-1)
            zi = np.clip(np.rint((zz - depths[0]) / step).astype(int), 0, len(depths)-1)
            radii = (volume[xi, j, zi] * distance).max(axis=1) + step / 3
            rings.append(np.stack([cx + radii * np.cos(angles), -cz - radii * np.sin(angles),
                                   np.full(len(angles), heights[j])], axis=1))
        rings = np.array(rings)
        rings[1:-1,:,:2] = (rings[:-2,:,:2] + 2*rings[1:-1,:,:2] + rings[2:,:,:2]) / 4
        if curl:
            curl_relief(rings, shots, bottom, curl[1])
        if head.get('hood_fall'):
            # The front portrait includes the roll beside the hood at the jaw.
            # Let only the side cloth under the cheek fall towards the shoulders.
            lateral = np.clip((np.abs(rings[:,:,0])-.052)/.045, 0, 1)
            lower = np.clip((chin+.095-rings[:,:,2])/.102, 0, 1)
            cloth = lateral * lower
            rings[:,:,0] *= 1-.23*cloth
            rings[:,:,2] -= head['hood_fall']*cloth
        around = len(angles)
        xyz = rings.reshape(-1,3)
        faces = [(j*around+i,(j+1)*around+i,(j+1)*around+(i+1)%around,j*around+(i+1)%around)
                 for j in range(len(rings)-1) for i in range(around)]
        faces += [tuple(range(around)), tuple(reversed(range(len(xyz)-around,len(xyz))))]
        influence = np.clip((xyz[:, 2] - collar - .012) / max(.01, chin - collar - .012), 0, 1)
        if name == 'visor':
            influence[:] = 1
        obj = make_object(name, xyz, faces, {'head':influence, 'neck':1 - influence},
                          np.zeros((sum(len(f) for f in faces), 2)))
        centre = np.array([0., .002, 0.])
        size = wrap(obj, centre, np.array([0.,0.,1.]), np.array([1.,0.,0.]), np.array([0.,-1.,0.]), 1.1)
        person.parts.append({'name': name, 'object': obj, 'size': size, 'density': head.get('density', 2.3),
                             'span': 1.1, 'shots': shots})

    if person.key == 'dot':
        scarf_ends(person, make_object, wrap)

    # A short neck under the carve keeps the collar filled when the head turns.
    z0, z1 = collar - .012, chin + .005
    around = 16
    angles = np.arange(around) * (2 * math.pi / around)
    ring = np.stack([.047*np.cos(angles), .048*np.sin(angles) + .005], axis=1)
    xyz = np.concatenate([np.c_[ring, np.full(around, z)] for z in (z0, z1)])
    faces = [(i,(i+1)%around,around+(i+1)%around,around+i) for i in range(around)]
    obj = make_object('inner neck', xyz, faces, {'neck':np.ones(len(xyz))}, np.zeros((len(faces)*4,2)))
    size = wrap(obj, np.zeros(3), np.array([0.,0.,1.]), np.array([1.,0.,0.]), np.array([0.,-1.,0.]), 1.1)
    person.parts.append({'name':'inner neck','object':obj,'size':size,'span':1.1,'shots':shots})


def scarf_ends(person, make_object, wrap):
    # Trace the two red ends separately where the rear portrait shows them against
    # her shirt. The profile gives the distance behind her neck at each row.
    rear, side = person.shots['rear'], person.shots['side']
    def cloth(shot, row, left, right):
        rgb = shot.rgb[row, left:right]
        return left + np.flatnonzero((rgb[:,0] > 1.35*rgb[:,1]) & (rgb[:,0] > 1.6*rgb[:,2]) & shot.mask[row,left:right])
    for name, left, right in [('left tie',462,512),('right tie',512,568)]:
        rings = []
        for row in range(231, 336, 8):
            across = cloth(rear, row, left, right)
            behind = cloth(side, row, 591, 651)
            if len(across) < 2 or not len(behind):
                continue
            cx = (rear.centre - (across[0]+across[-1])/2)*rear.scale
            width = max(.002,(across[-1]-across[0])*rear.scale/2)
            depth = (np.percentile(behind,65)-side.centre)*side.scale
            a = np.arange(8)*2*math.pi/8
            rings.append(np.stack([cx+width*np.cos(a),depth+.006*np.sin(a)+.004*np.cos(2*a),
                                   np.full(8,person.z(row))],axis=1))
        xyz = np.concatenate(rings)
        faces = [(j*8+i,(j+1)*8+i,(j+1)*8+(i+1)%8,j*8+(i+1)%8)
                 for j in range(len(rings)-1) for i in range(8)]
        faces += [tuple(range(8)),tuple(reversed(range(len(xyz)-8,len(xyz))))]
        obj = make_object(name, xyz, faces, {'head':np.ones(len(xyz))},
                          np.zeros((sum(len(f) for f in faces),2)))
        size = wrap(obj,xyz.mean(axis=0),np.array([0.,0.,1.]),np.array([1.,0.,0.]),np.array([0.,1.,0.]),1.1)
        # Both sides of the same strip are scarf cloth. Sample it on the rear photograph.
        person.parts.append({'name':name, 'object':obj, 'size':size, 'rings':True,
                             'scarf':rear})
