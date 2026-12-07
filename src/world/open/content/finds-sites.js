// Authored site positions. The site table can read these without loading mission rules.
import {LAND} from '../../scablands-names.js';
import {ROAD_NET, distanceToRoad, roadPointFrom} from '../../scablands-road.js';
import {tinTownGateFor} from '../../tin-town-gate.js';
import {POCKET_POSITIONS} from './radio-hill-voice-places.js';

export const HANGAR_POSITION = ['boneyard', -300, 940];

// The burnt cart stands beside the road near the Pocket, so the dog that waits there can lead the player off the road to
// the wrecks. The Pocket can stand in one of three places, and the cart takes the place paired with it.
const TOWN = LAND.place('tin-town');
const GATE = tinTownGateFor(LAND).gate;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (from, to, metres) => {
  const length = gap(from, to);
  return {x: from.x + (to.x - from.x) * metres / length, z: from.z + (to.z - from.z) * metres / length};
};
const round = point => ({x: Math.round(point.x), z: Math.round(point.z)});

// Two carts stand a little way along the road from the point nearest their Pocket. The ridge Pocket's nearest stretch of
// Ridge Road runs over a slope, and a hundred and fifty metres on, away from town, the ground is flat. The western
// Pocket stands at the eastern lip of a cut that East Road crosses on a bridge, and the stretch of road nearest it runs
// along the cut's far side; its cart stands two hundred metres past the bridge on the town side, where the ground is
// flat all the way to the Pocket.
const ACCESS = {
  'tin-town,300,-1700': ['tin-town', -685, -1457],
  'tin-town,-2600,700': ['tin-town', -2625, 164],
};

function cartSpots(at) {
  const pocket = LAND.at(...at), access = ACCESS[at.join(',')] ? LAND.at(...ACCESS[at.join(',')]) : pocket;
  const road = ROAD_NET.roads.reduce((best, row) =>
    distanceToRoad(access.x, access.z, row.points) < distanceToRoad(access.x, access.z, best.points) ? row : best);
  const onRoad = roadPointFrom(road, access.x, access.z, 0);
  // The turn home is the way along the road that brings the car closer to the Tin Town gate.
  const ways = [140, -140].map(metres => roadPointFrom(road, onRoad.x, onRoad.z, metres)).filter(point => gap(point, onRoad) > 100);
  const townTurn = ways.reduce((best, point) => gap(point, GATE) < gap(best, GATE) ? point : best);
  return {
    road: road.id,
    roadside: round(toward(onRoad, pocket, 10)),
    'town-turn': round(townTurn),
    'wreck-turn': round(toward(onRoad, pocket, 70)),
  };
}

export const SPOKE_CART_SPOTS = Object.freeze(POCKET_POSITIONS.map(cartSpots).map(Object.freeze));
export const SPOKE_CART_POSITIONS = SPOKE_CART_SPOTS.map(({roadside}) => ['tin-town', roadside.x - TOWN.x, roadside.z - TOWN.z]);
