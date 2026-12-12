"""CAR-METHOD-TRIAL: fit a camera to the Boss 429's front three-quarter picture (a direct linear fit, numpy only).

    python tools/blender/trials/boss-fit-quarter.py <work>/quarter-camera.json

Points on the car in game metres (from the side and front pictures fitted to factory sizes) are matched by eye to the
picture's pixels. Fitted to the whole car it misses by up to 58 pixels, because the six generated pictures are not one
car; fitted to the front alone it misses by 1 to 25 pixels, which boss-carve.py uses on the nose's corners only.
"""
import json, sys
import numpy as np
# (game metres x, y, z) -> (picture px, py); +x is the car's left, which this picture shows.
pts = [((.80, .601, 2.09), (829, 480)), ((.517, .601, 2.205), (640, 480)), ((-.517, .601, 2.205), (207, 464)),
       ((-.80, .601, 2.09), (120, 460)), ((.83, .31, 1.3715), (1053, 627)), ((.83, .31, -1.3715), (1580, 513)),
       ((.583, 1.254, .20), (1227, 127)), ((-.583, 1.254, .20), (767, 123)),
       ((0, .99, 1.69), (560, 253)), ((.866, .47, 2.03), (920, 573))]
# Only the front: the picture paints the nose's corners, and it disagrees with the factory sizes further back.
pts = [p for p in pts if p[0][2] > 1.0 or p[0][1] > 1.2]
A = []
for (X, Y, Z), (u, v) in pts:
    A.append([X, Y, Z, 1, 0, 0, 0, 0, -u * X, -u * Y, -u * Z, -u])
    A.append([0, 0, 0, 0, X, Y, Z, 1, -v * X, -v * Y, -v * Z, -v])
P = np.linalg.svd(np.array(A))[2][-1].reshape(3, 4)
err = []
for (X, Y, Z), (u, v) in pts:
    q = P @ [X, Y, Z, 1]; err.append(np.hypot(q[0] / q[2] - u, q[1] / q[2] - v))
print('errors px', np.round(err, 1))
# camera centre: null space of P
C = np.linalg.svd(P)[2][-1]; C = C[:3] / C[3]
print('camera at', np.round(C, 2))
json.dump({'P': P.tolist(), 'camera': C.tolist()}, open(sys.argv[1], 'w'))
