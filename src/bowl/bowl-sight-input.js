// BOWL-MISSILE: the mouse while the missile's sight can be used. A right click raises the sight and a second one
// lowers it (a click, not a hold, so a touchpad works), the mouse turns it, a left click fires, and Esc lowers it and
// frees the mouse. The two angles and the count of clicks go to the race as inputs. A refused mouse capture still
// works: the sight follows the mouse over the picture.
import {MISSILE_RULES} from './bowl-missile.js';

const PER_PIXEL = .0022;
const clamp = (value, least, most) => Math.max(least, Math.min(most, value));

// The mounted weapon stays on the state after its fight, so the event is asked too.
const missileFight = state => !!state?.bowlNight?.insane && state.bowlNight.event?.type === 'lastTruckRolling' &&
  state.bowlWeapon?.kind === 'missile';

export const missileSightAvailable = state => missileFight(state) &&
  state.status === 'racing' && !state.paused && !state.combatWrecking;

export function createBowlSight({duel, onMouse = () => {}}) {
  let up = false, yaw = 0, pitch = 0, shots = 0, skips = 0, held = false, run = null;
  // BOWL-REPLAY: while a hit is shown again, any new key or click skips it.
  const replaying = () => !!duel().state?.bowlNight?.replay && !duel().state.paused;
  const free = () => {
    const page = globalThis.document;
    if (page?.pointerLockElement) page.exitPointerLock?.();
  };
  const lower = () => {
    if (!up) return false;
    up = held = false;
    free();
    return true;
  };
  const raise = canvas => {
    up = true;
    yaw = pitch = 0;
    held = false;
    try { canvas?.requestPointerLock?.()?.catch?.(() => {}); } catch { /* The sight still follows the mouse. */ }
  };
  // The sight comes down with the fight it was raised in.
  const settle = () => {
    const state = duel().state;
    if (state !== run || !missileSightAvailable(state) || state.bowlNight.replay) { run = state; lower(); }
  };

  return {
    get up() { return up; },
    lower,
    // The sight's inputs for this frame, or null when the race has no missile to read them.
    read() {
      settle();
      const state = duel().state;
      return missileFight(state) ? {sight: up, sightYaw: yaw, sightPitch: pitch, shots, skips} : null;
    },
    listen(target, page, signal) {
      const picture = element => element?.closest?.('#view3d canvas') ?? null;
      target.addEventListener('mousedown', event => {
        settle();
        if (replaying()) { event.preventDefault(); skips++; return; }
        const canvas = picture(event.target) ?? (up ? picture(page?.pointerLockElement) : null);
        if (!canvas || !missileSightAvailable(duel().state)) return;
        if (event.button === 2) { event.preventDefault(); onMouse(); if (!lower()) raise(canvas); }
        else if (event.button === 0 && up) { event.preventDefault(); onMouse(); shots++; }
      }, {signal});
      target.addEventListener('mousemove', event => {
        if (!up || !picture(page?.pointerLockElement ?? event.target)) return;
        yaw = clamp(yaw + (event.movementX || 0) * PER_PIXEL, -MISSILE_RULES.yaw, MISSILE_RULES.yaw);
        pitch = clamp(pitch - (event.movementY || 0) * PER_PIXEL, MISSILE_RULES.down, MISSILE_RULES.up);
      }, {signal});
      target.addEventListener('contextmenu', event => {
        if (picture(event.target) && missileSightAvailable(duel().state)) event.preventDefault();
      }, {signal});
      target.addEventListener('keydown', event => {
        // Esc and P still pause.
        if (replaying() && !event.repeat && event.code !== 'Escape' && event.code !== 'KeyP') skips++;
        if (event.code !== 'Escape' || !lower()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      }, {signal, capture: true});
      target.addEventListener('blur', () => lower(), {signal});
      // A browser takes Esc for itself while it holds the mouse, so losing the mouse lowers the sight too.
      page?.addEventListener('pointerlockchange', () => {
        if (page.pointerLockElement) { held = up; return; }
        if (held) { held = false; up = false; }
      }, {signal});
    },
  };
}
