import * as THREE from 'three';

// A car's skin and wheels, built whole before any detail (CAR-RECIPE; docs/ART_LINE.md, "A car, whole, before any
// detail"). Metres, +Z forward, +Y up, +X the car's left, ground at y = 0.
//
// The skin is one closed surface lofted from cross-sections. Each station along the car is
// [z, base, wS, yS, wM, yM, wB, yB, wT, yT, yC]: the underside, the sill corner (half width and height), the widest
// point, the beltline, the top edge (the roof's or the deck's) and the centre of the top. Between stations every value
// follows a shape-keeping curve, so the silhouette never overshoots what was measured. The wheel wells are cut by the
// real wheels: inside each arch the sill lifts to the arch and an inner wall and a ceiling close the well, so no view
// runs through the car. A section's sill, waist, beltline and top edge can each be a crease, a hard line the skin
// passes through with its sharpness set along the car. The glass, grilles, intakes and lamp pods are regions of the
// same skin, painted by a classifier, and a region can be pressed in to a real depth. Nothing is stuck on, so nothing
// floats or cuts through.
const COLUMNS = 11;

function tangents(stations, column) {
  return stations.map((station, i) => {
    if (i === 0 || i === stations.length - 1) return 0;
    const a = (station[column] - stations[i - 1][column]) / (station[0] - stations[i - 1][0]);
    const b = (stations[i + 1][column] - station[column]) / (stations[i + 1][0] - station[0]);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  });
}

// The stations' values at z, by a monotone Hermite curve for each value.
export function stationAt(stations, z, slopes = null) {
  const lanes = slopes ?? Array.from({length: COLUMNS}, (_, column) => tangents(stations, column));
  let i = stations.findIndex(station => station[0] >= z);
  if (i < 1) i = i === 0 ? 1 : stations.length - 1;
  const a = stations[i - 1], b = stations[i], h = b[0] - a[0], t = THREE.MathUtils.clamp((z - a[0]) / h, 0, 1);
  const t2 = t * t, t3 = t2 * t;
  return a.map((value, column) => column === 0 ? z :
    (2 * t3 - 3 * t2 + 1) * value + (t3 - 2 * t2 + t) * h * lanes[column][i - 1] + (-2 * t3 + 3 * t2) * b[column] + (t3 - t2) * h * lanes[column][i]);
}

// A curve through the points: a cubic between each pair, its tangent at each inner point along the chord through the
// point's neighbours (Catmull-Rom). `sharp[i]` (0 to 1) makes point i a crease: the tangent on each side turns toward
// that side's own chord, so at 1 the curve leaves the point straight for its neighbour and the section has a corner.
function curve(points, samples, sharp = []) {
  const n = points.length, chord = (i, j) => [points[j][0] - points[i][0], points[j][1] - points[i][1]];
  const smooth = i => (i === 0 ? chord(0, 1) : i === n - 1 ? chord(n - 2, n - 1) : chord(i - 1, i + 1)).map(v => v / 2);
  const out = [];
  for (let i = 0; i < n - 1; i++) {
    const c = chord(i, i + 1), s0 = sharp[i] ?? 0, s1 = sharp[i + 1] ?? 0;
    const a = smooth(i).map((v, k) => v + (c[k] - v) * s0), b = smooth(i + 1).map((v, k) => v + (c[k] - v) * s1);
    for (let s = 0; s < samples; s++) {
      const t = s / samples, t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      out.push([0, 1].map(k => h00 * points[i][k] + h10 * a[k] + h01 * points[i + 1][k] + h11 * b[k]));
    }
  }
  out.push(points.at(-1).slice());
  return out;
}

// The height of a wheel arch at z (below the hub the arch stands straight down), or -Infinity outside every arch.
export function archHeight(wheels, z) {
  let height = -Infinity;
  for (const wheel of wheels) {
    const dz = Math.abs(z - wheel.z);
    if (dz < wheel.arch) height = Math.max(height, wheel.archY + Math.sqrt(wheel.arch * wheel.arch - dz * dz));
  }
  return height;
}

// The half section at z, from the bottom centre round the side to the top centre: four well points, then the side.
const SPAN_SAMPLES = 5;
export const SIDE_START = 4;
// The section's points a crease can run through: the sill corner, the waist (the widest point), the beltline and the
// top edge (the roof's or the deck's).
export const CREASE_POINTS = Object.freeze({sill: 0, waist: 2, belt: 3, top: 4});
function halfSection(station, wheels, wellInner, sharp = []) {
  const [z, base, wS, yS, wM, yM, wB, yB, wT, yT, yC] = station;
  const arch = archHeight(wheels, z), lift = Math.max(base, arch);
  const side = curve([[wS, yS], [wS + (wM - wS) * .62, yS + (yM - yS) * .42], [wM, yM], [wB, yB], [wT, yT],
    [wT * .56, yC - (yC - yT) * .1], [0, yC]], SPAN_SAMPLES, sharp);
  // Inside an arch the side below the arch folds up to the arch's edge; the folded points draw nothing.
  let floor = arch;
  for (const point of side) {
    if (point[1] < floor + .001 && point[0] > Math.min(wellInner, wS - .05)) point[1] = floor = Math.max(point[1], floor + .001);
    else break;
  }
  // Where the body narrows to its nose or tail, the well's inner wall steps in with the sill, so the section never folds.
  const inner = Math.max(0, Math.min(wellInner, wS - .05));
  return [[0, base], [inner, base], [inner, lift], [Math.max(inner + .01, wS - .035), lift], ...side];
}

// Loft the skin. `classify(face)` names each face's material; `regions` (see `region` below) then cut the faces along
// drawn outlines, so glass, grilles and lamps keep clean edges whatever the mesh's spacing; `press(point, normal)`
// gives a depth to press a point in along its normal (a recess). `creases` names the section points a hard line runs
// through, each with its sharpness along the car ({waist: z => 0 to 1}): the section turns a corner there and the skin
// keeps a normal on each side of the line, so its highlight breaks cleanly instead of rolling round a soft curve.
// Returns {groups: Map(name -> BufferGeometry with smooth normals), sample}.
export function loftSkin({stations, wheels = [], wellInner = .5, step = .025, classify = () => 'paint', regions = [], press = null, inward = false, creases = {}}) {
  const slopes = Array.from({length: COLUMNS}, (_, column) => tangents(stations, column));
  const creaseNames = Object.keys(creases);
  for (const name of creaseNames) if (!(name in CREASE_POINTS)) throw new Error(`No section point is called ${name}`);
  const sharpAt = z => {
    const sharp = [];
    for (const name of creaseNames) sharp[CREASE_POINTS[name]] = THREE.MathUtils.clamp(creases[name](z), 0, 1);
    return sharp;
  };
  const section = z => halfSection(stationAt(stations, z, slopes), wheels, wellInner, sharpAt(z));
  const zs = [];
  const first = stations[0][0], last = stations.at(-1)[0];
  const marks = wheels.flatMap(wheel => [wheel.z - wheel.arch - .0015, wheel.z - wheel.arch + .0015, wheel.z + wheel.arch - .0015, wheel.z + wheel.arch + .0015]);
  for (let z = first; z < last - step * .3; z += step) zs.push(z);
  zs.push(last, ...marks.filter(z => z > first && z < last));
  zs.sort((a, b) => a - b);
  const rings = zs.map(section);
  // A crease's column is laid twice, one copy for each side of the line; the strip between the two has no width.
  const creaseColumns = new Set(creaseNames.map(name => SIDE_START + CREASE_POINTS[name] * SPAN_SAMPLES));
  const half = rings[0].length, columns = [];
  for (let c = 0; c < half; c++) { columns.push(c); if (creaseColumns.has(c)) columns.push(c); }
  const laid = [...columns.map(c => [c, 1]), ...columns.slice(1, -1).reverse().map(c => [c, -1])], ringSize = laid.length;
  const positions = [], columnOf = [], twins = [];
  for (let r = 0; r < zs.length; r++) {
    const ring = rings[r], sharp = sharpAt(zs[r]);
    laid.forEach(([c, s], k) => {
      positions.push(s * ring[c][0], ring[c][1], zs[r]); columnOf.push(c);
      if (k > 0 && laid[k - 1][0] === c) twins.push([r * ringSize + k - 1, r * ringSize + k, sharp[(c - SIDE_START) / SPAN_SAMPLES]]);
    });
  }
  const indices = [];
  for (let r = 0; r < zs.length - 1; r++) for (let k = 0; k < ringSize; k++) {
    const a = r * ringSize + k, b = r * ringSize + (k + 1) % ringSize, c = b + ringSize, d = a + ringSize;
    if (inward) indices.push(a, c, b, a, d, c); else indices.push(a, b, c, a, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  // Each copy of a crease's column keeps its own side's normal, blended toward the shared one as the crease softens.
  // A press moves both copies along the shared normal, so the line never opens.
  const settle = hard => {
    geometry.computeVertexNormals();
    const n = geometry.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), mean = new THREE.Vector3();
    for (const [i, j, sharp] of twins) {
      a.fromBufferAttribute(n, i); b.fromBufferAttribute(n, j); mean.addVectors(a, b).normalize();
      const k = hard ? sharp : 0;
      a.lerp(mean, 1 - k).normalize(); b.lerp(mean, 1 - k).normalize();
      n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(j, b.x, b.y, b.z);
    }
  };
  settle(!press);
  if (press) {
    const p = geometry.attributes.position, n = geometry.attributes.normal, point = new THREE.Vector3(), normal = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i); normal.fromBufferAttribute(n, i);
      const depth = press(point, normal, columnOf[i]);
      if (depth > 0) p.setXYZ(i, point.x - normal.x * depth, point.y - normal.y * depth, point.z - normal.z * depth);
    }
    settle(true);
  }
  // End caps: a flat fan with its own vertices, so the tail and the nose keep a crisp edge.
  const caps = [];
  for (const [r, facing] of [[0, -1], [zs.length - 1, 1]]) {
    const ring = [];
    for (let k = 0; k < ringSize; k++) ring.push(new THREE.Vector3().fromBufferAttribute(geometry.attributes.position, r * ringSize + k));
    const centre = ring.reduce((sum, v) => sum.add(v), new THREE.Vector3()).multiplyScalar(1 / ring.length);
    caps.push({ring, centre, facing: inward ? -facing : facing, z: zs[r]});
  }
  // Split the faces by material, keeping the smooth normals across each border.
  const p = geometry.attributes.position, n = geometry.attributes.normal, groups = new Map();
  const face = {x: 0, y: 0, z: 0, normal: new THREE.Vector3(), column: 0, cap: 0};
  const push = (name, a, b, c, normals) => {
    if (!name) return;
    if (!groups.has(name)) groups.set(name, {position: [], normal: []});
    const group = groups.get(name);
    group.position.push(...a, ...b, ...c); group.normal.push(...normals);
  };
  const paint = corners => {
    const name = classify(face);
    if (!name) return;
    let open = [corners];
    for (const area of regions) {
      if (!open.length) break;
      if (!area.applies(face)) continue;
      const rest = [];
      for (const piece of open) {
        const cut = cutPiece(piece, area.outline, area.project);
        rest.push(...cut.outside);
        for (const part of cut.inside) {
          if (!area.inset) { fan(part, area.name, push); continue; }
          const band = cutPiece(part, area.inset, area.project);
          for (const core of band.inside) fan(core, area.name, push);
          for (const rim of band.outside) fan(rim, area.frameName, push);
        }
      }
      open = rest;
    }
    for (const piece of open) fan(piece, name, push);
  };
  const corner = new THREE.Vector3(), edge = new THREE.Vector3(), other = new THREE.Vector3();
  for (let i = 0; i < indices.length; i += 3) {
    const ids = [indices[i], indices[i + 1], indices[i + 2]];
    corner.fromBufferAttribute(p, ids[0]);
    edge.fromBufferAttribute(p, ids[1]).sub(corner); other.fromBufferAttribute(p, ids[2]).sub(corner);
    if (edge.cross(other).lengthSq() < 1e-14) continue;
    const pts = ids.map(id => [p.getX(id), p.getY(id), p.getZ(id)]), nrm = ids.flatMap(id => [n.getX(id), n.getY(id), n.getZ(id)]);
    face.x = (pts[0][0] + pts[1][0] + pts[2][0]) / 3; face.y = (pts[0][1] + pts[1][1] + pts[2][1]) / 3; face.z = (pts[0][2] + pts[1][2] + pts[2][2]) / 3;
    face.normal.set(nrm[0] + nrm[3] + nrm[6], nrm[1] + nrm[4] + nrm[7], nrm[2] + nrm[5] + nrm[8]).normalize();
    face.column = Math.min(...ids.map(id => columnOf[id])); face.maxColumn = Math.max(...ids.map(id => columnOf[id])); face.cap = 0;
    paint(pts.map((point, k) => ({p: point, n: nrm.slice(k * 3, k * 3 + 3)})));
  }
  for (const {ring, centre, facing, z} of caps) for (let k = 0; k < ring.length; k++) {
    const a = ring[k], b = ring[(k + 1) % ring.length], tri = facing > 0 ? [centre, a, b] : [centre, b, a];
    if (a.distanceToSquared(b) < 1e-14) continue;
    const normal = new THREE.Vector3().subVectors(tri[1], tri[0]).cross(new THREE.Vector3().subVectors(tri[2], tri[0])).normalize();
    if (normal.z * facing < 0) tri.reverse(), normal.negate();
    face.x = (tri[0].x + tri[1].x + tri[2].x) / 3; face.y = (tri[0].y + tri[1].y + tri[2].y) / 3; face.z = z;
    face.normal.copy(normal); face.column = -1; face.maxColumn = -1; face.cap = facing;
    paint(tri.map(v => ({p: v.toArray(), n: normal.toArray()})));
  }
  geometry.dispose();
  const out = new Map();
  for (const [name, group] of groups) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(group.position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(group.normal, 3));
    out.set(name, g);
  }
  return {groups: out, sample: section};
}

// A region of the skin: the faces `applies(face)` accepts are cut along `outline`, a convex polygon drawn in the plane
// `project(point)` gives ([x, y, z] to [u, v]). The part inside wears `name`; with `frame`, a band that wide just inside
// the outline wears `frameName` instead (the black edge of a glass, the rim of a lamp).
export function region({name, outline, project, applies = () => true, frame = 0, frameName = 'trim'}) {
  const ring = convex(outline);
  return {name, frameName, project, applies, outline: ring, inset: frame > 0 ? insetConvex(ring, frame) : null};
}

// A pocket behind a hole cut in the skin (a region named null): straight walls from the hole's rim into the car, and a
// flat back `depth` past the deepest point of the rim, so an intake or a recessed grille has real depth and no view runs
// into the empty body. `outline` is the hole's outline as [u, v]; `place(u, v, w)` gives the point in the car, w being
// the coordinate along the pocket's depth; `surface(u, v)` gives the skin's w at a point of the rim; `inward` is the
// sign of w going into the car. The walls start `lip` outside the skin, so no crack shows at the rim. Returns
// {walls, back}, each a BufferGeometry with flat normals facing the open side.
export function pocket({outline, place, surface, depth, inward, lip = .004, steps = 4}) {
  const ring = convex(outline), centre = [0, 1].map(k => ring.reduce((sum, point) => sum + point[k], 0) / ring.length);
  const rim = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    for (let s = 0; s < steps; s++) rim.push([a[0] + (b[0] - a[0]) * s / steps, a[1] + (b[1] - a[1]) * s / steps]);
  }
  const outer = rim.map(([u, v]) => surface(u, v) - inward * lip);
  const deepest = inward > 0 ? Math.max(...outer) : Math.min(...outer), back = deepest + inward * depth;
  const vector = (u, v, w) => new THREE.Vector3(...place(u, v, w));
  const walls = [], backFaces = [];
  const axis = vector(centre[0], centre[1], back).sub(vector(centre[0], centre[1], deepest));
  const add = (list, a, b, c, towards) => {
    const normal = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (normal.lengthSq() < 1e-14) return;
    if (normal.dot(towards) < 0) [b, c] = [c, b], normal.negate();
    normal.normalize();
    list.push([a, b, c, normal]);
  };
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length, [u0, v0] = rim[i], [u1, v1] = rim[j];
    const a = vector(u0, v0, outer[i]), b = vector(u1, v1, outer[j]), c = vector(u1, v1, back), d = vector(u0, v0, back);
    // Each wall faces the pocket's middle line.
    const mid = vector((u0 + u1) / 2, (v0 + v1) / 2, (outer[i] + back) / 2);
    const middle = vector(centre[0], centre[1], (outer[i] + back) / 2);
    const towards = middle.sub(mid);
    add(walls, a, b, c, towards); add(walls, a, c, d, towards);
    add(backFaces, vector(centre[0], centre[1], back), d, c, axis.clone().negate());
  }
  const geometry = faces => {
    const g = new THREE.BufferGeometry(), position = [], normal = [];
    for (const [a, b, c, n] of faces) { position.push(...a.toArray(), ...b.toArray(), ...c.toArray()); for (let k = 0; k < 3; k++) normal.push(n.x, n.y, n.z); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    return g;
  };
  return {walls: geometry(walls), back: geometry(backFaces)};
}

// The outline turned anticlockwise, checked convex (a concave outline would cut wrongly, so it is refused).
function convex(outline) {
  let area = 0;
  for (let i = 0; i < outline.length; i++) {
    const [u0, v0] = outline[i], [u1, v1] = outline[(i + 1) % outline.length];
    area += u0 * v1 - u1 * v0;
  }
  const ring = area < 0 ? [...outline].reverse() : [...outline];
  for (let i = 0; i < ring.length; i++) {
    const [a, b, c] = [ring[i], ring[(i + 1) % ring.length], ring[(i + 2) % ring.length]];
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -1e-9) throw new Error(`Region outline is not convex at ${b}`);
  }
  return ring;
}

// The outline moved in by `d` along every edge (for a frame band).
function insetConvex(ring, d) {
  const lines = ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    const nx = -dy / length * d, ny = dx / length * d;
    return [[a[0] + nx, a[1] + ny], [dx, dy]];
  });
  const inset = lines.map((line, i) => {
    const [[px, py], [dx, dy]] = lines[(i + lines.length - 1) % lines.length], [[qx, qy], [ex, ey]] = line;
    const det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-12) return [qx, qy];
    const t = ((qx - px) * ey - (qy - py) * ex) / det;
    return [px + dx * t, py + dy * t];
  });
  return convex(inset);
}

// Cut a convex piece of skin (corners {p, n}) by a convex outline: the part inside, and the parts outside.
function cutPiece(piece, ring, project) {
  const outside = [];
  let rest = piece;
  let lowU = Infinity, highU = -Infinity, lowV = Infinity, highV = -Infinity;
  for (const corner of piece) {
    const [u, v] = project(corner.p);
    lowU = Math.min(lowU, u); highU = Math.max(highU, u); lowV = Math.min(lowV, v); highV = Math.max(highV, v);
  }
  let boxLowU = Infinity, boxHighU = -Infinity, boxLowV = Infinity, boxHighV = -Infinity;
  for (const [u, v] of ring) { boxLowU = Math.min(boxLowU, u); boxHighU = Math.max(boxHighU, u); boxLowV = Math.min(boxLowV, v); boxHighV = Math.max(boxHighV, v); }
  if (highU < boxLowU || lowU > boxHighU || highV < boxLowV || lowV > boxHighV) return {inside: [], outside: [piece]};
  for (let i = 0; i < ring.length && rest.length >= 3; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const side = corner => { const [u, v] = project(corner.p); return (b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0]); };
    const [kept, cut] = splitPiece(rest, side);
    if (cut.length >= 3) outside.push(cut);
    rest = kept;
  }
  return {inside: rest.length >= 3 ? [rest] : [], outside};
}

function splitPiece(piece, side) {
  const s = piece.map(corner => { const value = side(corner); return Math.abs(value) < 1e-12 ? 0 : value; });
  const kept = [], cut = [];
  for (let i = 0; i < piece.length; i++) {
    const j = (i + 1) % piece.length, a = piece[i], b = piece[j];
    if (s[i] >= 0) kept.push(a);
    if (s[i] <= 0) cut.push(a);
    if ((s[i] > 0 && s[j] < 0) || (s[i] < 0 && s[j] > 0)) {
      const t = s[i] / (s[i] - s[j]), mix = (x, y) => x.map((value, k) => value + (y[k] - value) * t);
      const between = {p: mix(a.p, b.p), n: mix(a.n, b.n)};
      kept.push(between); cut.push(between);
    }
  }
  return [kept, cut];
}

// A convex piece as a fan of triangles, its normals renormalised.
function fan(piece, name, push) {
  if (!name || piece.length < 3) return;
  const unit = n => { const length = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / length, n[1] / length, n[2] / length]; };
  for (let k = 1; k < piece.length - 1; k++) {
    const [a, b, c] = [piece[0], piece[k], piece[k + 1]];
    const e1 = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], e2 = [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]];
    const cross = Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]);
    if (cross < 1e-10) continue;
    push(name, a.p, b.p, c.p, [...unit(a.n), ...unit(b.n), ...unit(c.n)]);
  }
}

// Is a point inside a polygon of [u, v] corners?
export function inside(u, v, polygon) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ui, vi] = polygon[i], [uj, vj] = polygon[j];
    if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) hit = !hit;
  }
  return hit;
}

// The distance from a point to a polygon's edge (for a trim band round glass).
export function edgeDistance(u, v, polygon) {
  let best = Infinity;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[j], [bx, by] = polygon[i], dx = bx - ax, dy = by - ay;
    const t = THREE.MathUtils.clamp(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    best = Math.min(best, Math.hypot(u - ax - dx * t, v - ay - dy * t));
  }
  return best;
}

// A road wheel from its real tyre size: a low tyre turned from its section, the rim's face with its spokes cut out,
// a barrel, the brake disc behind and the caliper on the upright. `tyre` is [section width m, aspect, rim inches].
// square: a bias-ply muscle tyre, its tread flat nearly to the edges and its shoulders square. centre: the material seen
// through the rim's windows (the barrel and the disc), for a rim painted dark between its spokes.
export function roadWheel(m, {tyre: [section, aspect, rimInches], spokes = 5, side = 1, rimMaterial = m.alloy, caliperColor = 0x8a6a2a,
  square = false, centre = null}) {
  const rimRadius = rimInches * .0254 / 2, radius = rimRadius + section * aspect, half = section / 2;
  const spin = new THREE.Group(), parts = [];
  const add = (geometry, material, x = 0) => { geometry.translate(x, 0, 0); const mesh = new THREE.Mesh(geometry, material); mesh.castShadow = true; mesh.receiveShadow = true; spin.add(mesh); parts.push(mesh); };
  const wall = radius - rimRadius;
  const bead = rimRadius * 1.07;
  const [s1, s2, s3] = square ? [.99, .94, .82] : [.93, .74, .45];
  const profile = [[bead, -half * .84], [rimRadius + wall * .3, -half * .97], [rimRadius + wall * .72, -half],
    [radius - .02, -half * s1], [radius - .004, -half * s2], [radius, -half * s3], [radius, half * s3], [radius - .004, half * s2],
    [radius - .02, half * s1], [rimRadius + wall * .72, half], [rimRadius + wall * .3, half * .97], [bead, half * .84]];
  const tyreGeometry = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 48).rotateZ(-Math.PI / 2);
  add(tyreGeometry, m.rubber);
  // The rim's face: a disc with a window between each pair of spokes, so the disc and caliper show through.
  const face = new THREE.Shape(); face.absarc(0, 0, rimRadius * 1.08, 0, Math.PI * 2, false);
  for (let i = 0; i < spokes; i++) {
    const a = i * Math.PI * 2 / spokes + Math.PI / 2, gap = Math.PI * 2 / spokes, outer = rimRadius * .86, inner = rimRadius * .34;
    const hole = new THREE.Path();
    hole.absarc(0, 0, outer, a + gap * .17, a + gap * .83, false);
    hole.lineTo(Math.cos(a + gap * .64) * inner * 1.12, Math.sin(a + gap * .64) * inner * 1.12);
    hole.absarc(0, 0, inner, a + gap * .62, a + gap * .38, true);
    hole.lineTo(Math.cos(a + gap * .17) * outer, Math.sin(a + gap * .17) * outer);
    face.holes.push(hole);
  }
  const faceGeometry = new THREE.ExtrudeGeometry(face, {depth: .026, bevelEnabled: true, bevelThickness: .007, bevelSize: .005, bevelSegments: 1, curveSegments: spokes > 6 ? 5 : 8});
  faceGeometry.rotateY(side * Math.PI / 2);
  add(faceGeometry, rimMaterial, side * (half * .62 - .02));
  const lip = new THREE.TorusGeometry(rimRadius * 1.09, .011, 6, 40).rotateY(Math.PI / 2);
  add(lip, rimMaterial, side * (half * .78));
  add(new THREE.CylinderGeometry(rimRadius * .99, rimRadius * .95, section * .78, 40, 1, true).rotateZ(Math.PI / 2), centre ?? m.darkAlloy);
  add(new THREE.CylinderGeometry(rimRadius * .78, rimRadius * .78, .03, 36).rotateZ(Math.PI / 2), centre ?? m.disc ?? m.darkAlloy, side * (half * .12));
  add(new THREE.CylinderGeometry(rimRadius * .14, rimRadius * .17, .06, 6).rotateZ(Math.PI / 2), rimMaterial, side * (half * .7));
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(.05, rimRadius * .62, rimRadius * .34),
    new THREE.MeshStandardMaterial({name: 'Brake caliper', color: caliperColor, roughness: .45, metalness: .35}));
  caliper.position.set(side * (half * .3), rimRadius * .38, -rimRadius * .42);
  caliper.rotation.x = -.6;
  return {spin, caliper, radius, rimRadius};
}
