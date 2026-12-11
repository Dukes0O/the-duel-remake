// NIGHT-5-FURNACE-WORDS (docs/board/cards/NIGHT-5-FURNACE-WORDS.md): what Moss says on the radio during Night 5's furnace fight, so that the player knows the stakes
// before the fight, how many falls Bess has left, and at once when the fire is lost. Each line is one whole sentence with one job. The captions are the
// screen's; the ids sit in the job's `captions` beside the road watch's (night-5.js). Nothing here changes a rule: it only reads the furnace.

export const FURNACE_WORDS = Object.freeze({
  outId: 'night-5-furnace-out', stakesId: 'night-5-furnace-stakes', downOnceId: 'night-5-furnace-down-once', downTwiceId: 'night-5-furnace-down-twice',
  lostId: 'night-5-furnace-lost', doorOpenId: 'night-5-furnace-last-door', lostLateId: 'night-5-furnace-lost-late',
  onRoadFirstId: 'night-5-furnace-then-town', onTownFirstId: 'night-5-furnace-then-dawn',
});

export const FURNACE_WORDS_CAPTIONS = Object.freeze({
  [FURNACE_WORDS.outId]: 'Moss: The furnace is coming up behind Bess.',
  [FURNACE_WORDS.stakesId]: "Moss: Bess can only go down three times, and after the third the furnace burns out its coal, so then you can't stop it or take its fire home.",
  [FURNACE_WORDS.downOnceId]: 'Moss: Bess has gone down once, so she can go down twice more before his fire is lost.',
  [FURNACE_WORDS.downTwiceId]: 'Moss: Bess has gone down twice, so one more fall and his fire is lost.',
  [FURNACE_WORDS.lostId]: 'Moss: Bess has gone down a third time, so the furnace has burned out its coal and his fire is lost.',
  [FURNACE_WORDS.doorOpenId]: "Moss: Bess has gone down a third time and the furnace is burning out, but its last door is still open, so break it now or his fire is lost.",
  [FURNACE_WORDS.lostLateId]: 'Moss: The last door has shut, so the furnace has burned out its coal and his fire is lost.',
  [FURNACE_WORDS.onRoadFirstId]: 'Moss: Take Bess on to the gate, because you are needed on foot in Tin Town as soon as she is there.',
  [FURNACE_WORDS.onTownFirstId]: 'Moss: Take Bess on to the gate, because the night ends there.',
});

// How long each is held on the screen: a long sentence is read, not glanced at.
export const FURNACE_WORDS_SECONDS = Object.freeze({
  [FURNACE_WORDS.outId]: 3, [FURNACE_WORDS.stakesId]: 7, [FURNACE_WORDS.downOnceId]: 5, [FURNACE_WORDS.downTwiceId]: 4.5, [FURNACE_WORDS.lostId]: 5,
  [FURNACE_WORDS.doorOpenId]: 6, [FURNACE_WORDS.lostLateId]: 5, [FURNACE_WORDS.onRoadFirstId]: 5.5, [FURNACE_WORDS.onTownFirstId]: 4,
});

// The battle's last door can still be broken while the furnace is stoking or glowing it, even when the coal is spent.
export const lastDoorStillOpen = furnace => !!furnace && !furnace.dead && (furnace.phase === 'stoke' || furnace.phase === 'glow') &&
  furnace.hits >= (furnace.battle?.doorsToStop ?? Infinity) - 1;

// The lines for Bess's fall that has just been counted (`furnace.rests`, `furnace.spent`): [{id, seconds}], in the order they are read.
// `first` is where the player stood first on the last night ('road' or 'town'): it says what comes after the road.
export function furnaceRestLines(furnace, first) {
  if (!furnace?.battle || furnace.dead) return [];
  const left = furnace.battle.spentAfterRests - furnace.rests;
  const ids = left > 1 ? [FURNACE_WORDS.downOnceId] : left === 1 ? [FURNACE_WORDS.downTwiceId] :
    lastDoorStillOpen(furnace) ? [FURNACE_WORDS.doorOpenId] : [FURNACE_WORDS.lostId, then(first)];
  return ids.map(id => ({id, seconds: FURNACE_WORDS_SECONDS[id]}));
}

// The last door shut on a furnace that had burned out: the fire is lost now.
export const furnaceLostLateLines = (furnace, first) => furnace?.battle && furnace.spent && !furnace.dead ?
  [FURNACE_WORDS.lostLateId, then(first)].map(id => ({id, seconds: FURNACE_WORDS_SECONDS[id]})) : [];

const then = first => first === 'town' ? FURNACE_WORDS.onTownFirstId : FURNACE_WORDS.onRoadFirstId;
