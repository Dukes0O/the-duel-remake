import test from 'node:test';
import assert from 'node:assert/strict';
import {measureContactFrame} from './first-person-contact.mjs';

// A closed 100 mm cube is an actual triangulated handle. Its upper face is
// z=.1, so a hand surface at .11 has a known 10 mm exterior gap.
const cube = () => {
  const v = [
    [-.05,-.05,0], [.05,-.05,0], [.05,.05,0], [-.05,.05,0],
    [-.05,-.05,.1], [.05,-.05,.1], [.05,.05,.1], [-.05,.05,.1],
  ];
  const indices = [
    [0,2,1],[0,3,2], [4,5,6],[4,6,7],
    [0,1,5],[0,5,4], [1,2,6],[1,6,5],
    [2,3,7],[2,7,6], [3,0,4],[3,4,7],
  ];
  return indices.map((face, id) => ({id, vertices:face.map(index => v[index])}));
};
const hand = z => Object.fromEntries([
  [-.025,-.02,z], [0,-.02,z], [.025,-.02,z],
  [-.025,.02,z], [0,.02,z], [.025,.02,z],
].map((point, id) => [id, point]));
const patch = {
  vertexIds:[0,1,2,3,4,5], handleTriangleIds:[2,3],
  bounds:{min:[-.025,-.02,.11],max:[.025,.02,.11]}, selectionHash:'fixed-bind-selection',
};
const sample = (z, options = {}) => measureContactFrame({
  patch, skinnedVertexPositions:hand(z), posedHandleTriangles:cube(),
  posedClosedHandleFaces:options.open ? cube().slice(1) : cube(),
  requested:Object.hasOwn(options,'requested') ? options.requested : {clip:'idle',progress:.25},
  actual:Object.hasOwn(options,'actual') ? options.actual :
    Object.hasOwn(options,'requested') ? options.requested : {clip:'idle',progress:.25},
  sampleStamp:options.sampleStamp ?? 1, geometryHash:`hand-z-${z}`,
});

test('closed triangulated handle distinguishes 10 mm grip, 25 mm miss, and deep penetration', () => {
  const near = sample(.11);
  assert.equal(near.closed, true);
  assert.ok(Math.abs(near.p90Gap - .01) < .001, `expected 10 mm, got ${near.p90Gap}`);
  assert.ok(near.maxPenetration <= .001);
  const missed = sample(.125);
  assert.ok(missed.p90Gap > .02, '25 mm gap must fail a 15 mm right-grip limit');
  const inside = sample(.05);
  assert.ok(inside.insideCount >= 6, 'all synthetic hand points are inside the closed handle');
  assert.ok(inside.maxPenetration > .005, 'deeply embedded fingers cannot count as contact');
  const open = sample(.11, {open:true});
  assert.equal(open.closed, false, 'open target has no valid inside/outside test');
  assert.ok(open.unsupported || open.maxPenetration == null,
    'an open target must be reported as unsupported, never a clean pass');
  assert.throws(() => sample(.11, {actual:{clip:'fire',progress:.25}}),
    /phase|clip|actual|requested/i, 'measurement cannot silently relabel the production pose');
  for (const invalid of [{clip:'idle',progress:NaN},{clip:'idle'},null])
    assert.throws(() => sample(.11,{requested:invalid,actual:invalid}),
      /phase|clip|progress|finite|requested/i,
      'measurement cannot accept an absent or nonfinite pose identity');
});
