// The dry pump's spare valve in the player's hands (PEOPLE-CARRY-VALVE-LAMP). The mall's own copy on the shoe shop
// counter hides while the player carries it (src/world/open/looks/dry-pump-look.js); this is the copy the hands close on,
// placed from the figure's grips each frame (src/hold-pose.js HOLDS.valve). Drawn in code, the same brass box.
import * as THREE from 'three';
import {placeHeld} from '../hold-pose.js';

// The size of the valve on the counter (dry-pump-look.js): .31 m across its ends, .13 m high, .25 m front to back.
export const VALVE_SIZE = Object.freeze({width: .31, height: .13, depth: .25});

// Whether the player carries the valve now (src/carry-hold.js asks the same, to close the hands on it): a dry pump
// mission that sends the player for a pickup, taken and not yet handed over, with the player on foot.
export function valveShown(state) {
  const worldJob = state?.arena?.mode === 'world-job' ? state.arena.worldJob : null;
  const active = worldJob?.open?.parts?.missions?.active, fighter = state?.fighter;
  return Boolean(active?.state?.carrying && active.mission?.id?.startsWith('dry-pump/') && active.mission.rule?.pickup &&
    state.onFoot && fighter && !fighter.knockedDown);
}

export function createCarriedValve() {
  const group = new THREE.Group();
  group.name = 'Carried dry pump valve';
  group.visible = false;
  const body = new THREE.Mesh(new THREE.BoxGeometry(VALVE_SIZE.width, VALVE_SIZE.height, VALVE_SIZE.depth),
    new THREE.MeshStandardMaterial({color: 0xac8439, roughness: .9}));
  body.name = 'Carried brass valve';
  group.add(body);
  return {group,
    update(state, drawnShift) {
      const shown = valveShown(state);
      group.visible = shown;
      if (!shown) return;
      const fighter = state.fighter;
      const lift = drawnShift?.(fighter.x, fighter.z, fighter.groundY ?? fighter.y - (fighter.airHeight || 0),
        fighter.airHeight > 0 ? fighter.y : undefined, group) ?? 0;
      // Held against the belly by its two ends; with no figure to hold it, it rides at the old place in front.
      if (!placeHeld(group, 'valve', {x: fighter.x, y: fighter.y + lift, z: fighter.z}, fighter.yaw || 0)) {
        const yaw = fighter.yaw || 0;
        group.position.set(fighter.x + Math.sin(yaw) * .45, fighter.y + .95 + lift, fighter.z + Math.cos(yaw) * .45);
        group.rotation.set(0, yaw, 0);
      }
    },
    dispose() { body.geometry.dispose(); body.material.dispose(); group.clear(); }};
}
