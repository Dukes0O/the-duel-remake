import {marketDisplay} from './open/market-day-rule.js';

// The state owners are the same ones read by the drawing. Rendering distance
// and the room camera's cutaway wall never change the physical room.
export function townWalkVisible(job) {
  let lastOpen, stalls;
  return state => {
    if (state === 'town' || state === 'mall') return true;
    if (state.startsWith('lamp/')) {
      const id = state.slice(5);
      if (job.night1) return id === 'night-1-gate-lamp';
      if (job.night2) return id !== 'night-1-gate-lamp';
      const step = job.job?.steps[job.job.stepIndex];
      const places = step?.gasLoad ? step.gasLamps : step?.brand ? step.places : null;
      return places?.some(place => place.id === id);
    }
    if (state === 'service-shells') return !job.serviceSheds;
    if (['forge-shed', 'bess-shed', 'room-signs'].includes(state)) return !!job.serviceSheds;
    const open = job.open, threads = open?.parts.threads;
    if (!threads && state !== 'mission-board') return false;
    if (state === 'mission-board') return !!open?.parts.missionBoard?.on;
    if (state.startsWith('dry-pump')) {
      if (!threads.places?.dryPumpEnabled || !open.world.open.threads['dry-pump'] || !threads.dryPump?.mall) return false;
      const active = open.parts.missions?.active;
      if (state === 'dry-pump/valve') return !active?.state.carrying && !open.world.ledger.marks.includes('dry-pump/took-the-spare');
      if (state.startsWith('dry-pump/lamp-')) return !!active?.state.route?.lamps?.[Number(state.at(-1))] && !active.mission.rule.road;
      return true;
    }
    if (state === 'toll/buggy') {
      const record = threads.places?.checkpointsEnabled && open.world.open.threads['mall-road-toll'];
      const marks = open.world.ledger.marks;
      return !!record && (record.beat === 'round' || marks.includes('mall-road-toll/knows-the-round')) &&
        !marks.includes('mall-road-toll/buggy-stripped') && !marks.includes('mall-road-toll/buggy-told');
    }
    if (state.startsWith('toll')) {
      const gate = threads.places?.tollGate;
      return !!gate && (state === 'toll' || state === (gate === 'open' ? 'toll/open' : 'toll/closed'));
    }
    if (open !== lastOpen) {
      lastOpen = open;
      const {rows, placing} = marketDisplay(open);
      stalls = new Set(rows.map(row => (placing ? 'stake/' : 'stall/') + row.pitch));
    }
    return stalls.has(state);
  };
}
