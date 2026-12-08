"""Where the feet, hips and arms go in each step of the crew's walk, run and turn (PEOPLE-MOTION-CREW).

Plain arithmetic, no Blender: crew_rig.py measures the legs, asks plan() for one cycle and places the bones with it.
Coordinates are the rig's own: x across the body, -y forward, z up, metres. A cycle is two steps, left then right.

The game moves these movements by distance, not by time (src/gait.js): one cycle of 'walk', 'sprint' or 'haul'
carries the person STRIDE metres, and one cycle of 'turn' turns the person TURN radians. A foot on the ground therefore keeps still
in the world at any speed. The stride is a share of the person's own leg, the height of the hip joint at rest.
"""
import math

# stride: one cycle, as a share of the leg. duty: the share of a cycle one foot stays on the ground.
# heel, toe: the rise of the toes at the heel strike and of the heel at the push-off (radians).
# lift: how high the ankle clears the ground in the air (share of the leg). hip: the hip joint's height at its
# highest, as a share of standing. bob: the hip's rise and fall. arm, elbow: the shoulder's swing and the elbow's
# bend (radians). yaw: the hips' turn towards the forward leg. lean: the chest leaning into the movement.
# centre: where a foot is at mid-stance, behind the hip (share of the leg). push: the share of stance at which the
# heel starts to rise (a runner's shin leans far forward over the foot, so the heel leaves the ground early).
# peak: when in the swing the foot is highest (a runner's heel comes up behind early, towards the seat).
# rise, settle: the shares of the swing in which the foot only lifts, at its start, and only comes down, at its end,
# keeping still over the ground, so it never travels while it is near the ground.
GAIT = {
    'walk': dict(stride=1.42, duty=.62, heel=.21, toe=.40, lift=.075, hip=.975, bob=.016, arm=.30, elbow=.30,
                 yaw=.07, lean=.04, centre=.06, push=.52, peak=.42, rise=.12, settle=.16),
    'sprint': dict(stride=2.62, duty=.36, heel=.05, toe=.52, lift=.40, hip=.955, bob=.03, arm=.62, elbow=1.45,
                   yaw=.11, lean=.16, centre=.11, push=.30, peak=.32, rise=.05, settle=.08),
    # Running with a load in both hands: a shorter stride and a low knee, so the thighs stay under the load. The arms
    # are on the load (src/hold-pose.js), so they do not swing here either.
    'haul': dict(stride=1.95, duty=.44, heel=.08, toe=.42, lift=.16, hip=.962, bob=.022, arm=0., elbow=.9,
                 yaw=.05, lean=.06, centre=.08, push=.36, peak=.40, rise=.08, settle=.12),
    # One cycle of the turn turns the person TURN radians; each foot steps once.
    'turn': dict(turn=1.4, duty=.6, lift=.07, hip=.975, arm=.06, elbow=.25, rise=.15, settle=.15),
}
STRIDE_CLIPS = ('walk', 'sprint', 'haul')


def ease(x):
    x = min(1., max(0., x))
    return x * x * (3. - 2. * x)


def roll(point, pivot, angle):
    """Turn a (y, z) point about the lateral axis through pivot. A positive angle lifts the toes."""
    phi = -angle
    dy, dz = point[0] - pivot[0], point[1] - pivot[1]
    return (pivot[0] + dy * math.cos(phi) - dz * math.sin(phi), pivot[1] + dy * math.sin(phi) + dz * math.cos(phi))


def bump(s, peak):
    """Zero at both ends, one at `peak`, leaving and arriving with speed, so a foot lifts and lands cleanly."""
    a = peak / (1. - peak)
    top = peak ** a * (1. - peak)
    return (s ** a) * (1. - s) / top if 0. < s < 1. else 0.


def stride_of(clip, legs):
    """Metres one cycle carries the person, or radians for the turn."""
    if clip == 'turn':
        return GAIT['turn']['turn']
    return GAIT[clip]['stride'] * legs['leg']


class Foot:
    """One foot's flat geometry, measured on the body: the ankle's height over the sole and the heel and toe edges."""

    def __init__(self, side):
        self.x = side['ankle'][0]
        self.heel = side['heel']      # (dy, dz) from the ankle, dy > 0 behind
        self.toe = side['toe']        # (dy, dz) from the ankle, dy < 0 ahead
        self.flat = -side['sole']     # the ankle's height when the lowest sole point is on the ground

    def stance(self, g, v, duty, heel, toe, roll_in=.16, push=.52):
        """The ankle (y, z) and the foot's tilt `v` of the way through stance. g: where the flat heel's edge is."""
        flat = (g - self.heel[0], self.flat)
        heel_edge = (g, self.flat + self.heel[1])
        toe_edge = (g - self.heel[0] + self.toe[0], self.flat + self.toe[1])
        first, last = roll_in * duty, push * duty
        if v < first:
            angle = heel * (1. - ease(v / first))
            return roll(flat, heel_edge, angle), angle
        if v < last:
            return flat, 0.
        angle = -toe * ease((v - last) / (duty - last))
        return roll(flat, toe_edge, angle), angle


def plan(clip, legs, samples):
    """One cycle in `samples` steps (samples + 1 rows; the last row repeats the first).

    legs: {'L': side, 'R': side, 'leg': hip joint height at rest, 'reach': thigh + shin}, where a side is
    {'hip': (x, y, z), 'ankle': (x, y, z), 'heel': (dy, dz), 'toe': (dy, dz), 'sole': dz}.
    """
    if clip == 'turn':
        return plan_turn(legs, samples)
    g = GAIT[clip]
    leg, reach = legs['leg'], legs['reach']
    stride, duty = g['stride'] * leg, g['duty']
    feet = {side: Foot(legs[side]) for side in 'LR'}
    start = {'L': 0., 'R': .5}
    rows = []
    for i in range(samples + 1):
        u = (i % samples) / samples
        row = {'u': u, 'ankle': {}, 'pitch': {}, 'yaw': {'L': 0., 'R': 0.}, 'ground': {}}
        for side, foot in feet.items():
            v = (u - start[side]) % 1.
            centre = g['centre'] * leg
            g0 = centre + foot.heel[0] - stride * duty / 2.   # the heel's edge at the strike
            if v < duty:
                (y, z), angle = foot.stance(g0 + stride * v, v, duty, g['heel'], g['toe'], push=g['push'])
                row['ground'][side] = True
            else:
                s = (v - duty) / (1. - duty)
                (y0, z0), a0 = foot.stance(g0 + stride * duty, duty, duty, g['heel'], g['toe'], push=g['push'])
                (y1, z1), a1 = foot.stance(g0, 0., duty, g['heel'], g['toe'], push=g['push'])
                # The ground carries a still foot back `drift` over the swing; the step forward is laid over that
                # between the lift and the set-down.
                drift = stride * (1. - duty)
                y = y0 + drift * s + (y1 - y0 - drift) * ease((s - g['rise']) / (1. - g['rise'] - g['settle']))
                z = z0 + (z1 - z0) * ease(s) + g['lift'] * leg * bump(s, g['peak'])
                angle = a0 + (a1 - a0) * ease(s)
                row['ground'][side] = False
            row['ankle'][side] = (foot.x, y, z)
            row['pitch'][side] = angle
        # The hips turn towards the forward leg; the chest turns back against them.
        row['pelvis_yaw'] = g['yaw'] * math.cos(math.tau * u)
        # A walk (a foot always down) is highest at mid-stance; a run (both feet up between steps), in the air.
        running = duty < .5
        row['sway'] = .012 * leg * math.cos(math.tau * (u - duty / 2.)) * (.5 if running else 1.)
        peak = duty + (.5 - duty) / 2. if running else duty / 2.
        shape = g['hip'] * leg + g['bob'] * leg * math.cos(2. * math.tau * (u - peak))
        if running:
            shape -= g['bob'] * leg
        row['shape'] = shape
        rows.append(row)
    settle_hips(rows, legs, reach)
    for row in rows:
        u = row['u']
        for side, sign in (('L', -1.), ('R', 1.)):
            # The arm swings against the leg of its own side.
            phase = math.cos(math.tau * (u - (0. if side == 'L' else .5)))
            row.setdefault('arm', {})[side] = g['arm'] * phase
            row.setdefault('elbow', {})[side] = g['elbow'] + .12 * g['elbow'] * max(0., -phase)
        row['lean'] = g['lean']
        row['chest_yaw'] = -.8 * row['pelvis_yaw']
    return rows


def settle_hips(rows, legs, reach, spare=.99):
    """Lower the hips wherever a foot could not otherwise be reached with a bent knee, keeping the curve smooth."""
    limit = []
    for row in rows:
        best = row['shape']
        for side in 'LR':
            x, y, z = row['ankle'][side]
            hx, hy, _ = legs[side]['hip']
            yaw = row.get('pelvis_yaw', 0.)
            hipx = hx * math.cos(yaw) + row.get('sway', 0.)
            hipy = hx * math.sin(yaw)
            flat = (x - hipx) ** 2 + (y - hipy) ** 2
            best = min(best, z + math.sqrt(max(0., (spare * reach) ** 2 - flat)))
        limit.append(best)
    height = list(limit)
    n = len(height) - 1
    for _ in range(6):
        height = [min(limit[i], (height[(i - 1) % n] + 2 * height[i % n] + height[(i + 1) % n]) / 4.)
                  for i in range(n)] + [None]
        height[n] = height[0]
    for row, value in zip(rows, height):
        row['hip'] = value


def plan_turn(legs, samples):
    """Turning on the spot: the body turns TURN radians a cycle; a foot on the ground turns back against it about
    the body's centre, so it keeps still in the world, then steps round."""
    g = GAIT['turn']
    leg, duty, turn = legs['leg'], g['duty'], g['turn']
    feet = {side: Foot(legs[side]) for side in 'LR'}
    start = {'L': 0., 'R': .5}
    rows = []
    for i in range(samples + 1):
        u = (i % samples) / samples
        row = {'u': u, 'ankle': {}, 'pitch': {}, 'yaw': {}, 'ground': {}, 'arm': {}, 'elbow': {}}
        for side, foot in feet.items():
            v = (u - start[side]) % 1.
            if v < duty:
                yaw = turn * duty / 2. - turn * v
                lift = 0.
                row['ground'][side] = True
            else:
                # The ground turns a still foot back `drift` over the swing; the step round is laid over that between
                # the lift and the set-down, as in plan().
                s = (v - duty) / (1. - duty)
                drift = -turn * (1. - duty)
                step = ease((s - g['rise']) / (1. - g['rise'] - g['settle']))
                yaw = -turn * duty / 2. + drift * s + (turn * duty - drift) * step
                lift = g['lift'] * leg * math.sin(math.pi * s)
                row['ground'][side] = False
            ax, ay, _ = legs[side]['ankle']
            row['ankle'][side] = (ax * math.cos(yaw) - ay * math.sin(yaw), ax * math.sin(yaw) + ay * math.cos(yaw),
                                  foot.flat + lift)
            row['pitch'][side] = 0.
            row['yaw'][side] = yaw
            row['arm'][side] = g['arm'] * math.sin(math.tau * (u - (0. if side == 'L' else .5)))
            row['elbow'][side] = g['elbow']
        row['pelvis_yaw'] = 0.
        row['sway'] = 0.
        row['shape'] = g['hip'] * leg
        row['lean'] = 0.
        row['chest_yaw'] = 0.
        rows.append(row)
    settle_hips(rows, legs, legs['reach'])
    return rows
