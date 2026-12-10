// SOLID-BY-DEFAULT (docs/board/cards/SOLID-BY-DEFAULT.md). A job's actor with a body the player can see and reach is solid to the player's car in
// every job and at every step, without the job saying so: that is the default, and a job opts out only by naming a reason (`passable: '<why>'`
// on the actor's definition). Before this, `syncJobCarSolids` put a job's vehicles into the solid grid only on Night 1, Night 2, a bellows step
// and a gas-load step, and Big Bess and the furnace never, so a car drove straight through them (Kyle, 10 December 2026).
//
// What has a body:
//   - a vehicle: an actor drawn as a car (`renderCar`), as a box of a car's size;
//   - a big machine (Big Bess, Old Smoke's furnace): a box of its drawn size, which `BIG_MACHINE_BOXES` gives in the rig's own metres
//     (+z the way it faces, +x its left). The camera reads the same boxes (src/world-job-camera.js), so what the camera keeps out of the car keeps out of.
// What does not, and is not on this list: people (they have their own bodies and their own rules: src/world/jobs/people-harm.js).
// Things meant to give way keep their own rules (a tree or a post knocked down, the Deep's rocks pushed aside); nothing here says passable for them.
export const CAR_BODY = Object.freeze({halfX: .95, halfZ: 2.2, height: 1.6, centreZ: 0});
export const BIG_MACHINE_BOXES = Object.freeze({
  'old-smoke-furnace': Object.freeze({halfX: 2.12, minZ: -4.22, maxZ: 6.18, height: 5.06}),
  'big-bess': Object.freeze({halfX: 1.4, minZ: -4.1, maxZ: 4.02, height: 3.4}),
});

// The body a job actor has, as {halfX, halfZ, height, centreZ (metres along its heading from its position to the box's middle), machine}, or null for
// an actor with no body in the world (it is not drawn) or one that names why it is passable.
export function jobBodyOf(actor) {
  if (!actor || typeof actor.passable === 'string' && actor.passable.length) return null;
  const box = BIG_MACHINE_BOXES[actor.id];
  if (box) return {halfX: box.halfX, halfZ: (box.maxZ - box.minZ) / 2, height: box.height, centreZ: (box.maxZ + box.minZ) / 2, machine: true};
  if (actor.renderCar) return {...CAR_BODY, machine: false};
  return null;
}

// Why an actor is passable, or null when it is not: the list a check reads.
export const passableReason = actor => typeof actor?.passable === 'string' && actor.passable.length ? actor.passable : null;

// Things meant to give way keep their own rules and are never passable: a cactus, a small tree or a sign's post is knocked down or obliterated by
// the car (src/destructibles.js `roadsideScenery`), and a rock in the Deep is pushed aside (the Deep's own rock rules, `rockContact` and `pushKeeps`).
// tools/test-job-solids.mjs reads each rule and fails when one stops being what this table says.
export const GIVES_WAY = Object.freeze({cactus: 'breaks', 'small tree': 'breaks', 'sign post': 'breaks', 'deep rock': 'pushes'});
