import assert from 'node:assert/strict';
import {roomCamera, roomCameraFor} from '../src/world/open/building-view.js';
import {BUILDINGS} from '../src/world/open/content/buildings.js';
import {pointInBuilding} from '../src/world/open/building-rule.js';
import {createWallTown} from '../src/world/open/wall-town-ground.js';

const town = createWallTown({x: 1200, z: -700}, () => 25);
const before = JSON.stringify(town);
assert.equal(town.rooms.length, 15);
for (const row of town.rooms) {
  const centre = pointInBuilding(row);
  assert.equal(town.roomAt({...centre, y: row.floor})?.id, row.id);
  const pose = roomCameraFor(row.id, row.floor, town);
  assert(Object.values(pose.position).every(Number.isFinite), row.id + ' camera');
  assert.deepEqual(pose.target, {...centre, y: row.floor + .65}, row.id + ' target');
  assert(pose.position.y > row.floor && pose.position.z > centre.z, row.id + ' outside south wall');
  assert.equal(pose.side, 'south');
}
assert.equal(JSON.stringify(town), before, 'reading a camera never changes the town');
for (const row of BUILDINGS) {
  const before = JSON.stringify(row);
  const expected = roomCamera(row, 12);
  assert.deepEqual(roomCameraFor(row.id, 12), expected, 'ordinary room with switch off');
  assert.deepEqual(roomCameraFor(row.id, 12, town), expected, 'ordinary room with town installed');
  assert.equal(JSON.stringify(row), before, 'reading a camera never changes an ordinary room');
}
console.log('Room camera: all 15 Ratchet rooms and ordinary rooms pass; state unchanged.');
