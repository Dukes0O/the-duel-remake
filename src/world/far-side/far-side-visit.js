// FAR-REGION: the dev drive to the Far Side. Pure: no DOM, no Three.js, nothing from src/app.js.
//
// One step, `far-side-drive`: the car starts on the Scablands south of mabel-portal, facing the bore, and goes where it likes.
// The step has no goal and never completes by itself, so the drive pays nothing and writes nothing: it ends only when the
// player leaves it (src/arena/arena-settlement.js pays a world job only when it is complete). FAR-JOBS' jobs are the real
// reasons to come here; this is the road there, behind the switch `far-side-open`, for trying the land.
import {FAR_JOIN} from './far-side-join.js';

const freeze = Object.freeze;
// The car's start: 110 m short of the bore's Scablands mouth, on its line, facing in (heading 0 is towards +z, south).
const START_BACK_M = 110;

export const FAR_SIDE_VISIT_ID = 'far-side-visit';
export const FAR_SIDE_VISIT = freeze({
  id: FAR_SIDE_VISIT_ID, name: 'The Far Side', kind: 'far-side-drive', farSide: true, seed: 0,
  steps: freeze([freeze({kind: 'far-side-drive', what: 'Drive through the tunnel to the Far Side.',
    carStart: freeze({x: FAR_JOIN.scablands.mouth.x, z: FAR_JOIN.scablands.mouth.z - START_BACK_M, heading: 0})})]),
});

/** The step `far-side-drive`: no goal, no line, never complete. */
export function stepFarSideDrive(step, state) {
  return {state, complete: false, events: [], requests: []};
}
