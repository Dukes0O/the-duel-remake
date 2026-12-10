// BOWL-REPLAY: the word REPLAY in a corner, a thin bar top and bottom, and the short fade when play comes back.
import {REPLAY_RULES} from './bowl-replay.js';

export function replayReadout(state) {
  const night = state?.bowlNight;
  if (!night) return null;
  if (night.replay) return {on: true, skippable: night.replay.elapsed >= REPLAY_RULES.skipAfter, fade: 0};
  const ended = night.event?.replayEndedAt;
  if (ended == null || state.status !== 'racing') return null;
  const fade = 1 - (night.clock - ended) / REPLAY_RULES.fade;
  return fade > 0 ? {on: false, skippable: false, fade: Math.min(1, fade)} : null;
}

export function createBowlReplayHud(stage) {
  const host = stage.ownerDocument.createElement('div');
  host.className = 'bowl-replay';
  host.hidden = true;
  host.innerHTML = `<div class="bowl-replay-fade" aria-hidden="true"></div><div class="bowl-replay-frame">
    <b class="bowl-replay-word" role="status">REPLAY</b><span class="bowl-replay-skip">Any key or click skips</span></div>`;
  stage.append(host);
  const fade = host.querySelector('.bowl-replay-fade'), frame = host.querySelector('.bowl-replay-frame');
  const skip = host.querySelector('.bowl-replay-skip');
  return state => {
    const readout = replayReadout(state);
    if (host.hidden !== !readout) host.hidden = !readout;
    if (!readout) return;
    frame.hidden = !readout.on;
    skip.hidden = !readout.skippable;
    fade.style.opacity = String(readout.fade);
  };
}
