const WARNING_CUE = 'open.encounter.leave';
// Keep a reaction while the player is near enough to see the end of the step back.
export const ARMED_RETREAT_RANGE = 17;

export function armedRetreat(person, feet) {
  const from = person.position ?? person.target;
  const yaw = from.x === feet.x && from.z === feet.z
    ? person.yaw ?? 0 : Math.atan2(feet.x - from.x, feet.z - from.z);
  return {...from, x: from.x - 1.25 * Math.sin(yaw), z: from.z - 1.25 * Math.cos(yaw), yaw, task: 'stand'};
}

export function armedWarning(town, speaker, requests, events) {
  requests.push({type: 'say', lineId: town + '/armed/' + speaker, speaker, text: 'Please put that weapon away.'});
  events.push({type: 'homeCue', cue: WARNING_CUE});
}

export function armedTradeRefusal(town, speaker, requests, events) {
  requests.push({type: 'say', lineId: town + '/armed-trade/' + speaker, speaker,
    text: 'I will trade with you when you put that weapon away.'});
  if (events) events.push({type: 'homeCue', cue: WARNING_CUE});
  else requests.push({type: 'shedCue', cue: WARNING_CUE});
}
