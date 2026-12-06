import {LAND} from './scablands-names.js';
import {riverDepthAt,riverGorgeDepthAt} from './scablands-regions.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';
import {supportTriangles,triangleHeight} from './site-walk-cells.js';

// Vehicles keep their terrain crossings. On foot the two drawn road surfaces span the natural gorge.
export function riverWalkFloors(data) {
  const decks = ['girder-bridge','the-pipe'].map(id => {
    const triangles = supportTriangles(data['support/'+id],LAND.at(id),0);
    const points = triangles.flatMap(t=>[t.a,t.b,t.d]);
    return {triangles, west:Math.min(...points.map(p=>p.x)), east:Math.max(...points.map(p=>p.x)),
      north:Math.min(...points.map(p=>p.z)), south:Math.max(...points.map(p=>p.z))};
  });
  function deckHeight(deck,x,z) {
    for (const triangle of deck.triangles) {
      const y = triangleHeight(triangle,x,z);
      if (y !== null) return y;
    }
    return null;
  }
  const around = (deck,x,z) => x>=deck.west && x<=deck.east && z>=deck.north && z<=deck.south;
  const supports = (top,feet) => top !== null && (!Number.isFinite(feet) || top<=feet+.6);
  return {
    floorAt(x,z,feet) {
      for (const deck of decks) if (around(deck,x,z)) {
        const top = deckHeight(deck,x,z);
        if (supports(top,feet)) return top;
      }
      return null;
    },
    groundAt(x,z,feet) {
      for (const deck of decks) if (around(deck,x,z)) {
        const bed = scablandsSurfaceHeightAt(x,z)+riverDepthAt(x,z)-riverGorgeDepthAt(x,z);
        const top = deckHeight(deck,x,z);
        return supports(top,feet) ? Math.max(bed,top) : bed;
      }
      return null;
    }
  };
}
