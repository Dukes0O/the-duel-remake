// What the player holds, named from the duel state (PEOPLE-MOTION-CREW, Kyle 8 December 2026). src/combat-scene.js gives
// it to the player's figure, which puts the hands on the thing's grips (src/hold-pose.js). Each answer follows the rule
// the thing's own drawing uses to show it, so the hands close only on a thing that is drawn.
import {NIGHT_1_HAND_TOOLS} from './first-person-night-1.js';
import {heldFootItem} from './onfoot-weapons.js';
import {brandShown} from './world/brand-carried.js';
import {night1Carry} from './world/night-1-presentation.js';

export function holdOf(state) {
  const fighter = state?.fighter;
  if (!state?.onFoot || !fighter || fighter.knockedDown) return null;
  const worldJob = state.arena?.mode === 'world-job' ? state.arena.worldJob : null;
  // Ratchet's carried load (src/world/open/looks/wall-town-look.js).
  const town = worldJob?.open?.world?.open?.wallTown;
  if (town?.asks?.bonnet === 'carried') return 'bonnet';
  const cargo = town?.kept?.cargo ?? [];
  if (cargo.length) return cargo[0] === 'whistler' ? 'whistler' : cargo.length > 1 ? 'crates' : 'crate';
  // The town brand (src/world/brand-carried.js).
  if (brandShown(state)) return 'brand';
  // Night 1's tools seen from above (src/first-person-night-1.js, drawn by src/render3d.js).
  const belt = state.footWeapons?.belt;
  const tool = belt ? heldFootItem(state)?.carry?.tool : night1Carry(worldJob)?.tool;
  return NIGHT_1_HAND_TOOLS.includes(tool) ? tool : null;
}
