// Laptop harness. The menu supplies a temporary player and memory-only storage.
import {pageFunctions as scout} from './scenarios/open-burned-scout.mjs';
import {pageFunctions as camp} from './scenarios/open-burned-camp.mjs';
import {pageFunctions as toll} from './scenarios/open-mall-road-toll.mjs';
import {scablandsFloorsAt, scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';

export const pageFunctions = {
  memoryMenu: scout.memoryMenu, temporaryPlayerReady: scout.temporaryPlayerReady, temporaryPlayer: scout.temporaryPlayer,
  actionReady: scout.actionReady, click: scout.click, roamReady: scout.roamReady, loadWorld: scout.loadWorld,
  placeCar: scout.placeCar, advance: camp.advance, walkAt: camp.walkAt, choose: toll.choose,
  setClock: seconds => { window.__qaApp.duel.state.arena.worldJob.open.daySeconds = seconds; },
  visualReady: () => window.__qaApp.visualReady,
  focusGame: () => document.activeElement?.blur?.(),
  mission: (id, carrying) => {
    const active = window.__qaApp.duel.state.arena.worldJob.open.parts.missions?.active;
    return active?.id === id && (carrying === undefined || active.state.carrying === carrying);
  },
  nextNight: seconds => {
    const {open} = window.__qaApp.duel.state.arena.worldJob;
    open.world.ledger.night++;
    open.daySeconds = seconds;
  },
  phase: (id, beat, end) => {
    const record = window.__qaApp.duel.state.arena.worldJob.open.world.open.threads[id];
    return end ? record?.end === end : record?.beat === beat && !record.end;
  },
  // LONG-HAUL-ESCORT-STAKES: a place 6 m to one side of the escorted cart, facing the truck, or null with no convoy out.
  besideCart: () => {
    const truck = window.__qaApp.duel.state.arena.worldJob.open.parts.missions?.active?.state?.truck;
    if (!truck) return null;
    const sin = Math.sin(truck.heading), cos = Math.cos(truck.heading);
    return {at: {x: truck.x - sin * 8 + cos * 6, z: truck.z - cos * 8 - sin * 6}, toward: {x: truck.x, z: truck.z}};
  },
  marked: id => window.__qaApp.duel.state.arena.worldJob.open.world.ledger.marks.includes(id),
};

export function pageSource(name, ...args) {
  return '(' + pageFunctions[name] + ')(' + args.map(value => JSON.stringify(value)).join(', ') + ')';
}

// The game does not step while its renderer gets ready (a beat that brings a new figure starts such a pause), and it lets
// go of held keys then, so a step or a key press sent in the pause is lost. Each one waits until the game is ready
// (OPEN-T-SALT-MILE round 2: the night mail's walk to the hut fell inside the pause its own beat began).
const STEPS = new Set(['advance', 'walkAt']);

export async function openFriendsScenario(context, id, world, start, destination) {
  const wait = (name, ...args) => context.waitFor(pageSource(name, ...args), name, 120000);
  const evaluate = async (name, ...args) => {
    if (STEPS.has(name)) await wait('visualReady');
    return context.evaluate(pageSource(name, ...args));
  };
  const use = async (seconds = 1 / 30) => {
    const interact = type => context.command('Input.dispatchKeyEvent',
      {type, key: 'f', code: 'KeyF', windowsVirtualKeyCode: 70});
    await wait('visualReady');
    await evaluate('focusGame');
    await interact('keyDown');
    try { await evaluate('advance', seconds); }
    finally { await interact('keyUp'); }
    await evaluate('advance', 1 / 30);
  };
  const walk = async point => {
    await evaluate('walkAt', {...point, y: point.y ?? scablandsSurfaceHeightAt(point.x, point.z)});
    await evaluate('advance', .2);
  };
  await context.navigate('/tools/menu-check.html?flags=story-choices,crew-gear&seed=' + world.seed + '&harness=open-' + id);
  await wait('memoryMenu');
  await wait('temporaryPlayerReady');
  await evaluate('temporaryPlayer', world.seed);
  for (const button of ['wasteland-visit', 'yard-cards', 'story-open-roam']) {
    await wait('actionReady', button);
    await evaluate('click', button);
  }
  await wait('roamReady');
  await evaluate('loadWorld', world);
  if (scablandsFloorsAt(start.x, start.z, []) !== 1)
    throw Error('The car must start clear of bridges and decks.');
  await evaluate('placeCar', start, destination);
  return {evaluate, wait, use, walk};
}

// Run the scenario's placements and key events through the production game with
// memory storage. The laptop still supplies the menu, talk DOM and screenshots.
export async function playFriendsHeadless(run) {
  const [{App}, {beginLedger}, {activeTalkStep}] = await Promise.all([
    import('../src/app.js'), import('../src/story/ledger-save.js'), import('../src/world/jobs/steps/talk.js'),
  ]);
  const globals = ['localStorage', 'cancelAnimationFrame', 'window', 'Element'];
  const original = globals.map(key => Object.getOwnPropertyDescriptor(globalThis,key));
  const memory = new Map();
  let app;
  try {
    globalThis.localStorage = {getItem:key=>memory.get(key)??null, setItem:(key,value)=>memory.set(key,String(value)),
      removeItem:key=>memory.delete(key)};
    globalThis.cancelAnimationFrame = () => {};
    app = new App();
    app.audio.unlock = () => {};
    app.duel.featureFlags = {enabled:id=>['hidden-road','story-choices','crew-gear','warlord-cards'].includes(id)};
    app.profile = beginLedger({...app.profile,wasteland:{...app.profile.wasteland,discoveredGate:true}},
      {seed:1234,night:7,embers:8}).profile;
    if (!app._saveProfile() || !app.visitWasteland()) throw Error('Could not start the memory-only yard.');
    app.advance(8);
    if (!app.startOpenRoam()) throw Error('Could not start the open land.');
    app.advance(5);
    if (app.duel.state.status !== 'racing') throw Error('The roam clock did not start.');
    globalThis.window = Object.assign(new EventTarget(),{__qaApp:app});
    globalThis.Element = class {};
    app._bindKeys();
    const {duel} = app;
    const job = duel.state.arena.worldJob;
    const navigate = async () => {};
    const evaluate = async source => {
      const program = new Function('return '+source);
      if ([pageFunctions.click,pageFunctions.temporaryPlayer,pageFunctions.focusGame].some(fn=>source.startsWith('('+fn+')(')))
        return true;
      return program();
    };
    const waitFor = async (source, name) => {
      const program = new Function('return '+source);
      if (['memoryMenu','temporaryPlayerReady','actionReady','roamReady'].includes(name)) return;
      // A talk reads its lines before its choices (TALK-READS-WHOLE): like the page's own choose, which presses the talk's
      // next button, the headless choose steps through them, one line each try.
      for (let attempt = 0; attempt < (name === 'choose' ? 24 : 4); attempt++) {
        if (name === 'choose') {
          const words = JSON.parse(source.slice(source.lastIndexOf(')(')+2,-1));
          const screen = job.job.stepState.screen, options = screen?.options ?? [];
          const index = options.findIndex(row=>row.words.includes(words));
          if (activeTalkStep(duel.state) && index >= 0 && duel.talkInput({type:'select',index},screen)) return;
          if (activeTalkStep(duel.state) && ['lines','answer','thoughts'].includes(screen?.phase))
            duel.talkInput({type:'advance'},screen);
        } else if (program()) return;
        app.advance(.25);
      }
      throw Error('Headless scenario stopped waiting for '+name+' '+JSON.stringify(job.open.world.open.threads));
    };
    const command = async (name,{type,code}) => {
      if (name !== 'Input.dispatchKeyEvent') throw Error('Unexpected scenario command '+name);
      const event = Object.assign(new Event(type.toLowerCase(),{cancelable:true}),{code,repeat:false});
      window.dispatchEvent(event);
    };
    await run({navigate,evaluate,waitFor,command,screenshot:async()=>{}});
    return job.open.world;
  } finally {
    app?._inputEvents?.abort();
    for (const [index,key] of globals.entries()) {
      if (original[index]) Object.defineProperty(globalThis,key,original[index]);
      else delete globalThis[key];
    }
  }
}
