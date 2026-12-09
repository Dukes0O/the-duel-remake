// How big the solid kit pieces are, in metres (the sizes in
// public/assets/models/circuits/kits/manifest.json; tools/test-circuit-ground.mjs
// keeps them equal). A circuit marks a piece in its `kitPlacements` with
// `solid: true` and src/track-script-course.js turns it into a box a car hits:
// `width` along the piece's own x axis, `height` up, `depth` through it.
export const KIT_FOOTPRINTS = Object.freeze({
  'armco-white': { width: 4, height: .85, depth: .349 },
  'stone-retaining-wall': { width: 4, height: 2.54, depth: .796 },
  'stone-retaining-wall-b': { width: 4, height: 2.54, depth: .796 },
  'stone-retaining-wall-c': { width: 4, height: 2.54, depth: .796 },
  'drystone-wall': { width: 4, height: 1.347, depth: 0.691 },
  'hedge-row': { width: 4, height: 1.767, depth: 0.906 },
  'armco': { width: 4, height: .85, depth: .349 },
  'tyre-wall': { width: 4, height: 1, depth: .8 },
  'catch-fence': { width: 4, height: 3.7, depth: .38 },
  'concrete-wall': { width: 4, height: 1.05, depth: .72 },
  'pit-wall': { width: 4, height: 1.68, depth: .605 },
  'pit-garage': { width: 7.005, height: 5.2, depth: 8.02 },
  'grandstand': { width: 12, height: 8, depth: 8 },
  'marshal-post': { width: 2.5, height: 3.2, depth: 2.2 },
  'chairlift-tower': { width: 4, height: 10, depth: 1.5 },
});

// A piece far out on the land (`roadClear: m` on one of a circuit's `kitPlacements`, a field wall hundreds of metres
// out) stands only where it is at least `m` metres beyond the edge of the road nearest it on the course it is built
// on; elsewhere it is left out: no box is built for it (src/track-script-course.js) and it is never drawn, though it
// keeps its row, so every other row keeps its index (src/track-kits.js). A
// piece's place is read along the road, and so far from the road that place means nothing on another road (a reverse
// built from the same rows): there the piece could land on the road itself. On its own road every such piece already
// stands that far out, so nothing changes there.
export function kitStandsClearOfRoad(course, piece) {
  if (piece.roadClear === undefined) return true;
  const at = course.groundAt(piece.s, piece.lateral), near = course.nearest(at.x, at.z);
  return Math.abs(near.lateral) - course.roadHalfWidthAt(near.s) >= piece.roadClear;
}
