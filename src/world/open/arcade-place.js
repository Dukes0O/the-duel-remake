// Where the cabinet stands (docs/board/cards/ARCADE-CABINET-1.md, "Design"): in Odessa's forge shed, against the
// east wall in the south half of the room, with its screen facing into the room (west). The drawing, the solid and
// the place the player stands to play all come from these numbers.
import {BUILDINGS} from './content/buildings.js';
import {pointInBuilding} from './building-rule.js';

export const CABINET_HOUSE = 'forge-shed';
const row = BUILDINGS.find(item => item.id === CABINET_HOUSE);
// In the shed's own room: x across (east positive), z down the room (the door's south side positive).
export const CABINET_ROOM = Object.freeze({at: [2.05, 1.2], use: [1.3, 1.2], halfX: .36, halfZ: .33, height: 1.85});
const centre = pointInBuilding(row, CABINET_ROOM.at);
const use = pointInBuilding(row, CABINET_ROOM.use);
// The screen faces west, so the cabinet turns a quarter round from facing south (+z), the way a model faces by default.
export const CABINET = Object.freeze({
  id: 'arcade/cabinet', house: CABINET_HOUSE, x: centre.x, z: centre.z, heading: -Math.PI / 2,
  use: Object.freeze({x: use.x, z: use.z}), reach: 1.1,
  solid: Object.freeze({id: 'arcade/cabinet', kind: 'wall', shape: 'box', x: centre.x, z: centre.z,
    halfX: CABINET_ROOM.halfX, halfZ: CABINET_ROOM.halfZ, heading: 0, height: CABINET_ROOM.height, exactCarCorners: true}),
});
