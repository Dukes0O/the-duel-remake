// RATCHET-WALKS-LEFT: Ratchet's walks at the changes of the part of day a player sees. A memory-only open roam stands
// the player in the town, sets the clock a second before dusk, lets the town walk on and photographs the walkers the
// card moved: Chain on his steps and at his porch, Lug at the east end of the gate yard, the Rattlings on the roofs,
// Sump on the stairs to the ledge and the drinkers going in at the Flat Tyre's street door. Each view also records
// where its walkers stand. A walker counts only while he is one of the town's live people, within 95 m of the player.
// Everyone in town remembers the memory-only player as a friend: a person who notices a stranger walks over to him, and
// with the gate tag still hung at dusk the guards would take him to the pen, but nobody steps up a notice on a friend.
// RATCHET-WALKS-OUTLINES adds the gate's wider gap, the back guard beside the back door, the relief guard clear of the
// lamp pole, Spanner leaving the counting house through its kept door, held open for him, and Sump on his porch; the
// counting house is no longer opened for Sump's view, as its door opens for him.
// Picture-only: it takes the pictures for `docs/board/looks/ratchet-walks-left/` and `ratchet-walks-outlines/`.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pageSource as roam} from './open-roam.mjs';
import {newTownRecord} from '../../src/world/open/wall-town-notice-rule.js';
import {WALL_TOWN_PEOPLE} from '../../src/world/open/content/wall-town-people.js';
import {DARK_START, DUSK_START} from '../../src/world/open/day-rule.js';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;

// The same wait as look-wall-town-people: every people drawing has built its figures and two frames are drawn.
async function peopleDrawn(context) {
  await context.evaluate(source(() => {
    const scene = window.__render.scene, token = {};
    const building = () => {
      const list = [];
      scene.traverse(node => { if (node.name === 'Wasteland story people' && node.userData.ready) list.push(node.userData.ready); });
      return list;
    };
    window.__peopleDrawn = token;
    (async () => {
      for (let tries = 0; tries < 20; tries++) {
        const before = building();
        await Promise.all(before);
        await new Promise(done => setTimeout(done, 500));
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const after = building();
        if (after.length === before.length && after.every((ready, i) => ready === before[i])) break;
      }
      if (window.__peopleDrawn === token) window.__peopleDrawn = true;
    })();
  }));
  await context.waitFor('window.__peopleDrawn === true', 'the people in view drawn', 120000);
}

// Town metres from the Nest centre; a camera's heights are metres above the town floor.
const VIEWS = [
  {name: 'chain-steps-day', clock: 300, stand: [-6, 29.5], who: ['chain', 'ratchet-lamp-guard'],
    from: [-4, 3.5, 27.5], to: [-22, 2.5, 35]},
  {name: 'chain-on-the-steps-dusk', clock: DUSK_START - 1, stand: [-6, 29.5], who: ['chain'],
    until: {id: 'chain', on: 'steps', seconds: 45}, from: [-4, 3.5, 27.5], to: [-22, 2.5, 35]},
  {name: 'chain-at-the-porch-dusk', keep: true, stand: [-6, 29.5], who: ['chain'],
    until: {id: 'chain', at: [-33, 35], seconds: 40}, from: [-15, 7.5, 28.5], to: [-31, 5, 35]},
  {name: 'lug-east-gate-yard-day', clock: 300, stand: [-2.5, 33.5], who: ['lug'],
    from: [-1, 3, 31.5], to: [10, .5, 19]},
  {name: 'rattlings-roofs-dusk', clock: DUSK_START + 200, stand: [66, -16], who: ['rattling-1', 'rattling-2', 'rattling-3'],
    from: [58, 11, -10], to: [70, 3.6, -27]},
  // Late in the day Sump is at the counting house, so at dusk he walks to the Stores gate and up the stairs. The counting
  // house is kept, and its door stays shut until a player opens it; it opens for Sump as he passes and shuts behind him
  // (RATCHET-WALKS-OUTLINES).
  {name: 'sump-ledge-stairs-dusk', clock: DUSK_START - 1, stand: [84, 18], who: ['sump'],
    until: {id: 'sump', on: 'ledge-stairs', seconds: 90}, from: [91, 7, 49], to: [108, 5, 60]},
  {name: 'sump-porch-dusk', keep: true, stand: [118, 60], who: ['sump'],
    until: {id: 'sump', at: [131.5, 65], seconds: 60}, from: [124, 11.5, 57], to: [133, 8.8, 66]},
  // RATCHET-WALKS-OUTLINES.
  // The gap is taken from the outside, where a trader meets the chain. The cutting's floor there is 1.8 m to 2.9 m
  // above the town's floor.
  {name: 'gate-gap-day', clock: 300, stand: [-30, 26], who: ['chain'],
    from: [-51, 4.9, 27.5], to: [-45, 2.7, 32.2]},
  {name: 'relief-guard-day', clock: 300, stand: [-2, 28], who: ['ratchet-relief-guard'],
    from: [-2.5, 3, 26.5], to: [-9, 1, 32]},
  {name: 'back-guard-day', clock: 300, stand: [36, -13], who: ['ratchet-back-guard'],
    from: [34.5, 3.2, -11], to: [24, 1, -16]},
  {name: 'counting-house-door-dusk', clock: DUSK_START - 1, stand: [80, 22], who: ['spanner'],
    until: {id: 'spanner', at: [88, 29], within: 1, seconds: 40}, from: [80.5, 3, 23.5], to: [88.5, 1.2, 29]},
  // Dunk keeps the armoury door from beside it, a metre east of its middle, and his chair stands clear of the door's way
  // in and 0.4 m short of the door's open leaf, which ends at z 39.55. He sits in it by day and at dusk and sleeps slumped
  // in it in the dark, the chair never moving (RATCHET-WALKS-OUTLINES, round 2). The three views share a stand and a
  // camera. A sleeper is drawn only within 6 m of the player (wallTownRows), so the player stands 5.1 m from Dunk, out of
  // frame; the close view looks at him from the doorway's side.
  {name: 'dunk-post-day', clock: 300, stand: [53, 34], who: ['dunk'], until: {id: 'dunk', at: [55, 38.7], within: .15, seconds: 20},
    from: [50.5, 2.4, 34.5], to: [55, 1, 38.7]},
  {name: 'dunk-post-dusk', clock: DUSK_START + 30, stand: [53, 34], who: ['dunk'],
    until: {id: 'dunk', at: [55, 38.7], within: .15, seconds: 20}, from: [50.5, 2.4, 34.5], to: [55, 1, 38.7]},
  {name: 'dunk-asleep-dark', clock: DARK_START + 30, stand: [53, 34], who: ['dunk'], until: {seconds: 3},
    from: [50.5, 2.4, 34.5], to: [55, 1, 38.7]},
  {name: 'dunk-asleep-dark-close', clock: DARK_START + 30, stand: [53, 34], who: ['dunk'], until: {seconds: 3},
    from: [53.1, 1.7, 36.3], to: [55, 1, 38.7]},
  // RATCHET-WALKS-BODY: the bar's first row of seats lies in a band 1.8 m deep between the counter and the benches. Spanner
  // and Tappet sit in it in the dark and at dawn walk out of it, along the band and round the benches' end. The dawn views
  // keep the cast the dark view stood, so they are the same people a moment later.
  {name: 'bar-seats-dark', clock: DARK_START + 30, stand: [138, -12], who: ['spanner', 'tappet'], until: {seconds: 3},
    from: [158.8, 2.3, -15.2], to: [154.6, 0.9, -20.6]},
  {name: 'bar-seats-dawn', keep: true, clock: 0, stand: [138, -12], who: ['spanner', 'tappet'], until: {seconds: 6},
    from: [158.8, 2.3, -15.2], to: [154.6, 0.9, -20.6]},
  {name: 'bar-door-dawn', keep: true, stand: [138, -12], who: ['spanner', 'tappet'], until: {seconds: 4},
    from: [157.5, 1.9, -14.2], to: [152, 1.1, -17]},
  // The buggy line's workers walk to the bar at dusk by the tyre shop's north-west corner, which a square step caught. The
  // player stands at the buggy line, so that the workers are among the town's live people, until the first worker is at
  // the corner, and then steps over to it, as the camera stays near the player.
  {name: 'tyre-shop-corner-dusk', clock: DUSK_START - 1, stand: [146, -55], who: ['ratchet-worker-4', 'ratchet-worker-3'],
    until: {id: 'ratchet-worker-4', at: [143.5, -32], within: 2, seconds: 90}, thenStand: [139, -30],
    from: [137, 2.6, -27], to: [143.5, 1, -33.5]},
  {name: 'flat-tyre-door-dusk', clock: DUSK_START - 1, stand: [138, -12], who: ['spanner', 'ratchet-worker-1', 'ratchet-stallholder-1'],
    until: {seconds: 40}, from: [143, 2.6, -9.5], to: [153, 1.2, -16]},
];

export async function run(context) {
  const screenshot = context.screenshot;
  context = {...context, screenshot: async name => { await peopleDrawn(context); return screenshot(name); }};
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  const report = {card: 'RATCHET-WALKS-BODY', recipe: 'look-ratchet-walks', quality: 'performance', pictureOnly: true, views: []};
  const persist = () => writeFile(join(context.outputDir, 'look-ratchet-walks.json'), JSON.stringify(report, null, 2) + '\n');
  try {
    await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,home-ground,under-the-wall,warlord-cards&harness=look-ratchet-walks');
    await context.waitFor(roam('prepare'), 'memory player', 90000);
    await context.waitFor(roam('control', 'wasteland-visit'), 'yard button', 90000);
    await context.evaluate(roam('control', 'wasteland-visit', true));
    await context.waitFor('window.__qaApp.isYardHomeActive()', 'yard', 90000);
    await context.evaluate(source(() => {
      if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value)
        throw Error('Memory-only saves required');
      const app = window.__qaApp, select = document.querySelector('#graphics-quality');
      select.value = 'performance'; select.dispatchEvent(new Event('change', {bubbles: true}));
      app.audio.setMuted(true);
      if (!app.startOpenRoam()) throw Error('Could not start open roam');
      app.stop();
      const state = app.duel.state, town = state.arena.worldJob.wallTown;
      if (!town || town.rooms.length !== 15) throw Error('The production town was not installed');
      const p = app.duel.course.nearest(town.origin.x + 30, town.origin.z - 16);
      Object.assign(state, {status: 'racing', countdown: 0, paused: false, s: p.s, prevS: p.s, lateral: p.lateral, prevLateral: p.lateral, speedMph: 0});
      state.onFoot = true;
      Object.assign(state.fighter, {x: town.origin.x + 30, z: town.origin.z - 16, y: town.floor, groundY: town.floor});
      state.arena.worldJob.open.parts.sites = {...state.arena.worldJob.open.parts.sites, marketSites: true, partOfDay: 'day'};
      const style = document.createElement('style');
      style.textContent = 'body *{visibility:hidden!important} #view3d canvas{visibility:visible!important} canvas.world-hud-minimap,.world-hud-minimap canvas{visibility:hidden!important} .rear-view-frame{display:none!important}';
      document.head.appendChild(style);
      const frame = () => { if (app.running) return; app.onFrame(state, 0); setTimeout(frame, 200); }; frame();
    }));
    await context.waitFor("window.__qaApp.visualReady && !!window.__render.scene.getObjectByName('Ratchet')", 'installed town drawing', 120000);
    for (const view of VIEWS) {
      const row = await context.evaluate(source((view, record) => {
        const app = window.__qaApp, state = app.duel.state, job = state.arena.worldJob, town = job.wallTown, f = state.fighter;
        const local = p => p && [+(p.x - town.origin.x).toFixed(2), +((p.y ?? town.floor) - town.floor).toFixed(2), +(p.z - town.origin.z).toFixed(2)];
        const stand = ([x, z], y = town.floor) => Object.assign(f, {x: town.origin.x + x, z: town.origin.z + z, y, groundY: y, airHeight: 0});
        const cast = () => job.open.parts.people.cast;
        const person = id => cast().find(row => row.id === id);
        if (view.keep && view.clock !== undefined) job.open.daySeconds = view.clock;
        if (!view.keep) {
          job.open.world.open.wallTown = {...record, visits: 1, lamps: 1,
            kept: {...record.kept, openings: Object.fromEntries(town.ways.filter(way => view.open && way.building === 'ratchet/' + view.open)
              .map(way => [way.id, 'open']))}};
          job.open.daySeconds = view.clock;
          job.open.parts.people = {...job.open.parts.people, cast: [], active: null, townVisit: {tag: {hung: true}, admitted: true}};
        }
        stand(view.stand);
        app.advance(.05);
        const until = view.until;
        let seconds = 0, done = !until;
        // The steps climb west from the gate yard to Chain's porch; the stairs climb from the Stores yard to the ledge,
        // and Sump is photographed once he is three metres up them.
        const onWay = (p, way) => {
          const [x, rise, z] = local(p);
          return way === 'steps' ? x > -27 && x < -15 && z > 33.5 && z < 35.7 && rise > .8
            : x > 96 && x < 118.5 && z > 49 && z < 65 && rise > 3 && rise < 7.6;
        };
        while (!done && seconds < until.seconds) {
          app.advance(.5); seconds += .5;
          const p = until.id && person(until.id)?.position;
          done = !until.id ? seconds >= until.seconds : !!p && (until.on ? onWay(p, until.on)
            : Math.hypot(p.x - town.origin.x - until.at[0], p.z - town.origin.z - until.at[1]) < (until.within ?? .6));
        }
        if (until?.id && !done) throw Error(`${until.id} did not reach ${until.on ?? until.at} in ${until.seconds} s: at ${JSON.stringify(local(person(until.id)?.position))}`);
        if (view.thenStand) { stand(view.thenStand); app.advance(.05); }
        const point = ([x, up, z]) => [town.origin.x + x, town.floor + up, town.origin.z + z];
        app.inspectionCamera = {position: point(view.from), target: point(view.to)};
        app.advance(.05);
        const door = {x: town.origin.x + 152, z: town.origin.z - 16};
        return {name: view.name, part: job.open.partOfDay, ...(view.open ? {opened: view.open} : {}),
          ...(job.open.parts.people.doorsHeld ? {doorsHeld: job.open.parts.people.doorsHeld} : {}), clock: +job.open.daySeconds.toFixed(1), seconds,
          player: local(f), people: Object.fromEntries(view.who.map(id => [id, local(person(id)?.position) ?? 'not live'])),
          // What is drawn of Dunk: asleep in his seat is action sleep with the stool (townSleepSeat), not lying down.
          ...(view.name.startsWith('dunk') ? {dunk: (drawn => drawn && {task: person('dunk')?.task, action: drawn.action, seat: drawn.seat ?? null})(
            job.storyPeople?.find(p => p.id === 'dunk'))} : {}),
          ...(view.name.startsWith('flat-tyre') ? {
            inside: cast().filter(row => town.roomAt(row.position)?.id === 'ratchet/flat-tyre').length,
            atTheDoor: cast().filter(row => Math.hypot(row.position.x - door.x, row.position.z - door.z) < 2.5).length} : {})};
      }, view, {...newTownRecord(), memories: Object.fromEntries(WALL_TOWN_PEOPLE.map(row => [row.id, {word: 'A friend'}]))}));
      row.picture = await context.screenshot(row.name);
      report.views.push(row);
      console.log(JSON.stringify(row));
    }
    await context.evaluate('window.__qaApp.inspectionCamera = null');
    await persist();
  } catch (error) {
    report.failure = error.message; await persist(); throw error;
  }
}
