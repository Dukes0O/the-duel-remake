// NIGHT-5-BRIDGE-WEDGE: Night 5's road markers are taken in order. A marker is taken when the car comes within its radius, or when the car
// passes its line: the plane across the road at the marker, square to the way the road runs on to the next marker (to the way it came in, for
// the last). A car that goes by a marker at 190 km/h without touching it has it counted as it passes, so a step never waits for a marker
// the car is already beyond, and there is nothing for the player to go back to.
const at = place => place.position ?? place;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// A car further than this from the marker is not "passing" it (a car carried somewhere else does not skip the road).
export const MARKER_LINE_REACH_METRES = 140;

export function passedMarkerLine(path, index, car) {
  const here = at(path[index]);
  if (distance(car, here) > MARKER_LINE_REACH_METRES) return false;
  const from = index + 1 < path.length ? here : at(path[index - 1]);
  const to = index + 1 < path.length ? at(path[index + 1]) : here;
  const length = distance(from, to);
  if (!(length > 0)) return false;
  return ((car.x - here.x) * (to.x - from.x) + (car.z - here.z) * (to.z - from.z)) / length > 0;
}

// Where the car stands among the markers: the count taken so far, and how many of those were passed without touching.
// NIGHT-5-ROAD-STUCK: a car that cuts across open ground and comes back to the road at a later marker (reaching it, or passing its line) has the markers it
// cut out counted as passed, so nothing is left behind the car that it cannot see and would have to go back for. Markers still go in order from where the car is.
export function takeMarkers(path, reached, car, {defaultRadius = 30} = {}) {
  let passed = 0;
  while (reached < path.length) {
    let ahead = -1, touched = false;
    for (let index = path.length - 1; index > reached; index--) {
      const near = distance(car, at(path[index])) <= (path[index].radius ?? defaultRadius);
      if (near || passedMarkerLine(path, index, car)) { ahead = index; touched = near; break; }
    }
    if (ahead >= 0) { passed += ahead - reached + (touched ? 0 : 1); reached = ahead + 1; continue; }
    const marker = path[reached];
    if (distance(car, at(marker)) <= (marker.radius ?? defaultRadius)) reached++;
    else if (passedMarkerLine(path, reached, car)) { reached++; passed++; }
    else break;
  }
  return {reached, passed};
}
