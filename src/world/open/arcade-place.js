// Where each arcade cabinet stands, from its line in the registry (arcade/registry.js, docs/ARCADE.md): a building a
// player can enter, a spot on its floor in metres from the building's centre (across, east positive; down the room,
// south and the door's side positive), and the way its screen faces. The drawing, the solid and the place the player
// stands to play all come from these numbers. Hold the Wall's cabinet stands in Odessa's forge shed, against the east
// wall in the south half of the room, its screen facing west into the room.
import {ARCADE_GAMES} from '../../../arcade/registry.js';
import {BUILDINGS} from './content/buildings.js';
import {pointInBuilding} from './building-rule.js';

// An upright cabinet: how much floor it takes (across its screen, then front to back), how tall it is, and how far in
// front of its screen the player stands.
export const UPRIGHT = Object.freeze({width: .66, depth: .72, height: 1.85, stand: .75, reach: 1.1});
// Which way each facing looks across the room, and the turn that brings a model (facing south, +z) round to it.
export const FACING = Object.freeze({
  north: Object.freeze({x: 0, z: -1, heading: Math.PI}),
  east: Object.freeze({x: 1, z: 0, heading: Math.PI / 2}),
  south: Object.freeze({x: 0, z: 1, heading: 0}),
  west: Object.freeze({x: -1, z: 0, heading: -Math.PI / 2}),
});

export function placeCabinet(game, buildings = BUILDINGS) {
  const row = buildings.find(item => item.id === game.house);
  const facing = FACING[game.facing];
  if (!row || !facing) return null;
  const sideways = facing.x !== 0;
  const room = Object.freeze({at: game.at, use: Object.freeze([game.at[0] + facing.x * UPRIGHT.stand,
    game.at[1] + facing.z * UPRIGHT.stand]), halfX: (sideways ? UPRIGHT.depth : UPRIGHT.width) / 2,
  halfZ: (sideways ? UPRIGHT.width : UPRIGHT.depth) / 2, height: UPRIGHT.height});
  const centre = pointInBuilding(row, room.at), use = pointInBuilding(row, room.use);
  const id = 'arcade/cabinet/' + game.id;
  return Object.freeze({
    id, game: game.id, house: game.house, room, x: centre.x, z: centre.z, heading: facing.heading,
    use: Object.freeze({x: use.x, z: use.z}), reach: UPRIGHT.reach,
    solid: Object.freeze({id, kind: 'wall', shape: 'box', x: centre.x, z: centre.z, halfX: room.halfX, halfZ: room.halfZ,
      heading: 0, height: room.height, exactCarCorners: true}),
  });
}

// Every cabinet in the registry, one for each game.
export const CABINETS = Object.freeze(ARCADE_GAMES.map(game => placeCabinet(game)).filter(Boolean));

// ARCADE-CABINET-MENDS: how a new game waits (docs/ARCADE.md). A game whose line says reach 'preview' stands only where
// the development switch arcade-preview is on, which only Preview turns on; 'players' stands wherever the arcade is.
export const ARCADE_PREVIEW = 'arcade-preview';
export const reachable = (game, flags) => game?.reach === 'players' ||
  (game?.reach === 'preview' && flags?.enabled?.(ARCADE_PREVIEW) === true);
// The cabinets the land holds under these switches.
export const cabinetsFor = (flags, cabinets = CABINETS, games = ARCADE_GAMES) =>
  cabinets.filter(cabinet => reachable(games.find(game => game.id === cabinet.game), flags));
