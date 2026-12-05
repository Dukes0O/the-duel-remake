import {makeRng} from '../src/rng.js';
import runaway from '../src/story/threads/content/runaway.js';
import {MISSION_KINDS} from '../src/world/open/content/mission-kinds.js';
import {RUNAWAY_PLACES} from '../src/world/open/content/runaway-places.js';
import {BRAND_RULE} from '../src/world/jobs/brand-rule.js';
import {FOOT_FIGHT_RULE, footFightGap} from '../src/world/jobs/foot-fight-rule.js';

const defence = runaway.beats['wall-fight'].mission;
const kind = MISSION_KINDS.defend;
const ticksPerSecond = 60;
const dt = 1 / ticksPerSecond;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function stand(seed, difficulty, count) {
  const rng = makeRng(seed);
  const route = {
    at: RUNAWAY_PLACES['west-entry'],
    entries: Array.from({length: count}, (_, i) => RUNAWAY_PLACES['defence-' + (i + 1)]),
  };
  // Vary where the player stands and how quickly they see the first blow.
  // Use the same authored formation and driver before and after the change.
  const position = {x: route.at.x + rng.range(-4, 4), y: 0, z: route.at.z + rng.range(-4, 4)};
  const fighter = {position, health: 100, maxHealth: 100};
  const mission = {...defence, rule: {...defence.rule, count}};
  const view = {onFoot: true, fighter, difficulty, missionHeightAt: () => 0};
  const start = kind.begin(mission, route, view);
  const actors = start.requests[0].entries.map((entry, i) => ({
    id: mission.id + '/' + i, position: entry, health: 100,
  }));
  let state = start.state;
  let canSwingAt = Math.floor(rng.range(0, 30));
  for (let tick = 0; tick <= mission.minutes * 60 * ticksPerSecond; tick++) {
    const targets = actors.filter(actor => actor.health > 0);
    const nearest = targets.reduce((best, actor) =>
      !best || distance(actor.position, position) < distance(best.position, position) ? actor : best, null);
    if (nearest) fighter.yaw = Math.atan2(nearest.position.x - position.x, nearest.position.z - position.z);
    const brandSwing = tick >= canSwingAt && footFightGap(position, nearest?.position) <= FOOT_FIGHT_RULE.brand.reach;
    if (brandSwing) canSwingAt = tick + Math.ceil(FOOT_FIGHT_RULE.brand.cooldown * ticksPerSecond) + 1;
    const next = kind.step(mission, state, {...view, actors, brandSwing, brandSwingHot: true}, dt);
    if (next.outcome) return next.outcome;
    state = next.state;
    for (const event of next.events ?? []) {
      if (event.type === 'footEnemyHit') actors.find(actor => actor.id === event.id).health = event.health;
    }
    for (const request of next.requests ?? []) {
      if (request.type === 'retreatMissionFighter') actors.find(actor => actor.id === request.id).health = 0;
      if (request.type === 'missionAsh') fighter.health -= 25; // Protocol of the measured baseline.
      if (request.type === 'footFightHealth') fighter.health = request.health;
      if (request.type !== 'moveBrandAsh') continue;
      const actor = actors.find(row => row.id === request.id);
      const gap = distance(actor.position, request.place);
      if (!gap) continue;
      const stride = Math.min(gap, (FOOT_FIGHT_RULE.kinds['ash-searcher']?.pace ?? BRAND_RULE.ashWalkMps) * dt);
      const x = actor.position.x + (request.place.x - actor.position.x) * stride / gap;
      const z = actor.position.z + (request.place.z - actor.position.z) * stride / gap;
      const room = distance({x, z}, position) >= FOOT_FIGHT_RULE.bodyRadius * 2 &&
        targets.every(other => other === actor || other.health <= 0 ||
          distance({x, z}, other.position) >= FOOT_FIGHT_RULE.bodyRadius * 2);
      if (room) actor.position = {x, y: 0, z};
    }
    fighter.knockedDown = fighter.health <= 0;
  }
  throw new Error('The stand did not finish');
}

for (const count of [4, 6]) for (const difficulty of ['easy', 'medium', 'hard']) {
  const wins = Array.from({length: 100}, (_, index) => stand(index + 1, difficulty, count))
    .filter(outcome => outcome === 'won').length;
  console.log(`${count} searchers, ${difficulty}: ${wins}/100`);
}
