// BOWL-MISSILE: what the driver reads while the sight is up: the cross hairs, the ring a rival must sit in to be
// locked, the range, the load gauge and which button does what. The camera looks along the sight, so the middle of the
// screen is where it points. It reads the race state and never writes it.
import {MISSILE_RULES} from './bowl-missile.js';

// The ring's height as a share of the screen's: the lock's own angle, seen through the sight's lens.
export const SIGHT_RING_SHARE = Math.tan(MISSILE_RULES.ring) / Math.tan(MISSILE_RULES.fov / 2 * Math.PI / 180);

export function sightReadout(state) {
  const missile = state?.bowlMissile;
  if (!missile?.sight || state.status !== 'racing' || state.paused || state.bowlNight?.replay) return null;
  const loading = missile.load > 0;
  return {
    locked: missile.locked,
    range: Number.isFinite(missile.range) ? `${Math.round(missile.range)} m` : '',
    words: loading ? 'Loading the next missile' : missile.locked ? 'LOCKED: left click to fire'
      : missile.target != null ? 'Hold it in the ring' : 'Left click fires. Right click or Esc lowers the sight.',
    loaded: loading ? 1 - missile.load / MISSILE_RULES.loadSeconds : 1,
  };
}

export function createBowlSightHud(stage) {
  const host = stage.ownerDocument.createElement('div');
  host.className = 'bowl-sight';
  host.hidden = true;
  host.innerHTML = `<div class="bowl-sight-ring" aria-hidden="true"><i></i><i></i></div>
    <div class="bowl-sight-text"><b class="bowl-sight-range"></b><p class="bowl-sight-words" role="status"></p>
    <meter class="bowl-sight-load" min="0" max="1" value="1" aria-label="Missile loaded"></meter></div>`;
  stage.append(host);
  const ring = host.querySelector('.bowl-sight-ring'), range = host.querySelector('.bowl-sight-range');
  const words = host.querySelector('.bowl-sight-words'), load = host.querySelector('.bowl-sight-load');
  return state => {
    const readout = sightReadout(state);
    if (host.hidden !== !readout) host.hidden = !readout;
    if (!readout) return;
    const size = `${Math.round(stage.clientHeight * SIGHT_RING_SHARE)}px`;
    if (ring.style.width !== size) ring.style.width = ring.style.height = size;
    ring.classList.toggle('bowl-sight-locked', readout.locked);
    if (range.textContent !== readout.range) range.textContent = readout.range;
    if (words.textContent !== readout.words) words.textContent = readout.words;
    if (load.value !== readout.loaded) load.value = readout.loaded;
  };
}
