import assert from 'node:assert/strict';
import test from 'node:test';
import {App} from '../src/app.js';
import {Duel} from '../src/game.js';
import {FightStop, fightImpact} from '../src/fight-stop.js';
import {createFootFight, stepFootFight, FOOT_FIGHT_RULE} from '../src/world/jobs/foot-fight-rule.js';
import {launchRaider, stepRaiderFlights} from '../src/raider-flight.js';
import {createFightImpactView} from '../src/fight-impact-view.js';
import {applyArmorDamage} from '../src/combat-armor.js';
import {createFighter} from '../src/onfoot.js';
import {strikeCpuCrewFighterFromVehicles} from '../src/onfoot-race.js';
import {createCombatScene} from '../src/combat-scene.js';
import {night1Job, enterNight1} from '../src/world/jobs/night-1.js';
import {stepWorldJob} from '../src/arena/modes/world-job.js';

test('the foot rule distinguishes a landed blow, a finishing blow and the enemy striking back', () => {
  const foe = {id: 'test', kind: 'ash-thrower', position: {x: 0, y: 0, z: 1}};
  const view = {brandSwing: true, onFoot: true, ashMen: [foe], brandSeconds: 4,
    fighter: {health: 100, yaw: 0, position: {x: 0, y: 0, z: 0}}};
  const first = stepFootFight(createFootFight([foe]), view, {}, .01);
  assert.equal(fightImpact(first.events[0])?.frames, 3);
  const struck = stepFootFight(first.state, {...view, brandSwing: false}, {}, .55);
  assert.equal(fightImpact(struck.events.find(e => e.type === 'footPlayerHit'))?.frames, 2);
  const last = stepFootFight(first.state, view, {}, 1);
  assert.equal(fightImpact(last.events[0])?.frames, 8);
});

test('bops share brand health, interrupt a windup and leave a full half-second to act', () => {
  for (const [kind,full,hits] of [['ash-searcher',40,3],['ash-smotherer',80,6]]) {
    const foe={id:'foe',kind,position:{x:0,y:0,z:1}}, view={onFoot:true,
      fighter:{position:{x:0,y:0,z:0},yaw:0,health:100},ashMen:[foe],brandSeconds:10};
    let state=stepFootFight(createFootFight([foe]),view,{},.01).state;
    assert(state.men.foe.strike>0);
    for (let n=1;n<=hits;n++) {
      const hit=stepFootFight(state,{...view,bopHit:'foe'},{},1/120);
      assert.equal(hit.events[0].type,n===hits?'footEnemyDown':'footEnemyHit');
      assert.equal(hit.events[0].cause,'bop-gun');
      assert.equal(hit.events[0].health,Math.max(0,full-14*n));
      assert.equal(hit.state.men.foe.strike,null);
      assert.deepEqual(foe.position,{x:0,y:0,z:1});
      state=hit.state;
    }
    const first=stepFootFight(createFootFight([foe]),{...view,bopHit:'foe'},{},1/120).state;
    const wait=stepFootFight(first,view,{},.49);
    assert.equal(wait.state.men.foe.strike,null);
    const resume=stepFootFight(wait.state,view,{},.011);
    assert(resume.state.men.foe.strike>0);
    const mixed=stepFootFight(first,{...view,brandSwing:true},{},.01);
    assert.equal(mixed.state.men.foe.health,full-34);
    let flame=createFootFight([foe]);
    for (let n=1;n<=full/40*120;n++) {
      const step=stepFootFight(flame,{...view,handFlamerHits:['foe']},{},1/120);
      flame=step.state;
      if(n===60) assert(Math.abs(flame.men.foe.health-(full-20))<1e-8);
      if(n===1) assert(flame.men.foe.strike>0,'flame leaves the windup running');
    }
    assert.equal(flame.men.foe.health,0);
  }
  const heat={type:'footEnemyHit',cause:'hand-flamer'};
  assert.equal(fightImpact({...heat,health:20}),null);
  // Open-land fighters retreat on zero health and use a standing strike impact.
  assert.equal(fightImpact({...heat,health:0}).kind,'brand');
});

test('a stunned thrower cannot release a new sack, but an airborne sack still reaches the ground', () => {
  const foe={id:'ash',kind:'ash-thrower',position:{x:0,y:0,z:4}};
  const view={onFoot:true,ashMen:[foe],fighter:{health:100,yaw:0,position:{x:0,y:0,z:0}}};
  const initial=createFootFight([foe]);
  const quiet=stepFootFight(initial,{...view,stunnedId:'ash'},{},2.99);
  assert.deepEqual(quiet.events,[]);
  assert.equal(quiet.state.men.ash.health,40);
  const ready=stepFootFight(quiet.state,view,{},.01);
  assert(ready.events.some(e=>e.type==='ashThrow'));
  const landing=stepFootFight(ready.state,{...view,stunnedId:'ash'},{},1);
  assert(landing.events.some(e=>e.type==='footSackLanded'));
  assert(landing.health<100);
});

test('the longest hold wins, stops clocks, fighters and the car, then sounds once and keeps held keys', () => {
  const app = new App(), stop = app.fightStop, state = app.duel.state;
  app.keys.KeyW = true;
  Object.assign(state, {stageTimeSec: 20, s: 50});
  const man = {x: 1}, dawn = {elapsed: 13};
  let cues = 0;
  app.audio.fightBoof = () => cues++;
  app.duel.step = dt => { state.stageTimeSec += dt; dawn.elapsed += dt; man.x++; state.s++; };
  app._applyInput = () => assert.equal(app.keys.KeyW, true);
  stop.request(state, {frames: 3});
  stop.request(state, {frames: 30});
  stop.request(state, {frames: 2});
  for (let frame = 0; frame < 10; frame++) app._simulate(1 / 60);
  assert.deepEqual([state.stageTimeSec, dawn.elapsed, man.x, state.s, cues], [20, 13, 1, 50, 1]);
  app._simulate(1 / 120);
  assert.equal(state.s, 51);
  assert.equal(app.keys.KeyW, true);
});

test('reduced motion and closely spaced hits keep their holds without drawing another flash', () => {
  const stop = new FightStop(), state = {};
  const impact = fightImpact({type: 'footEnemyDown'});
  stop.request(state, impact);
  assert.equal(stop.picture(state, true), null);
  assert.equal(stop.picture(state, false)?.kind, 'down');
  stop.consume(state, 8 / 60, () => {});
  stop.request(state, impact);
  assert.equal(stop.picture(state, false), null);
  assert.equal(stop.active(state), true);
});

test('the native car sweep throws an enemy along its line with bounded speed, height and distance', () => {
  for (const kmh of [30, 60, 120]) {
    const duel = new Duel({seed: 29, featureFlags: {'fight-hit-feel': true}});
    duel.startCampaign({mode: 'wasteland', startStage: 0, discoveredGate: true});
    const state = duel.state, foe = state.raids.zones[0].raiders[0];
    foe.brandAsh = true;
    Object.assign(state, {status: 'racing', countdown: 0, s: foe.s - 3, prevS: foe.s - 3,
      lateral: foe.lateral, prevLateral: foe.lateral, speedMph: kmh / 1.609344});
    const events = []; duel.onChange((_, event) => events.push(event));
    for (let i = 0; i < 120 && !foe.knockedDown; i++) duel.step(1/120);
    const flight = foe.launch;
    assert(flight?.bounded);
    assert.equal(events.find(e => e.fightImpact)?.fightImpact.frames, 4);
    let last = {...flight.figure}, high = 0;
    for (let frame = 0; frame < 240 && !flight.landed; frame++) {
      stepRaiderFlights(duel, 1/120);
      const at = flight.figure;
      assert(Math.hypot(at.x - last.x, at.z - last.z) <= 14/120 + 1e-7);
      high = Math.max(high, at.airHeight); last = {...at};
    }
    assert(high > 0 && high <= 2.5 && flight.landed);
    assert(Math.hypot(last.x - foe.x, last.z - foe.z) <= 18);
    assert(Math.abs(Math.atan2(flight.dx, flight.dz) - flight.yaw) < 1e-7);
    assert.equal(state.combat.bursts.at(-1).kind, 'fight-ash');
  }
});

test('story car strikes keep each seeded ending and the night shell count', () => {
  function setup(story) {
    const duel = new Duel({seed: 29, featureFlags: {'story-choices': story}});
    duel.startCampaign({mode: 'wasteland', startStage: 0, discoveredGate: true});
    duel.state.arena = {worldJob: {night2: {night: true}, clockSec: 0}};
    return duel;
  }
  const control = setup(false), trial = setup(true);
  const ground = trial.course.groundAt(trial.state.s, trial.state.lateral);
  const endings = new Set();
  for (const weapon of ['crossbow', 'rpg']) {
    for (let n = 0; n < 40 && endings.size < (weapon === 'crossbow' ? 2 : 4); n++) {
      const enemy = {id: 'test-' + n, ...ground, yaw: 0, weapon, brandAsh: true};
      const old = launchRaider(control, {...enemy}, {speedMps: 18});
      const hits = []; const off = trial.onChange((_, e) => { if(e.fightImpact) hits.push(e.fightImpact); });
      const flight = launchRaider(trial, {...enemy}, {speedMps: 18});
      off(); assert.equal(hits[0]?.frames, 4);
      assert.equal(flight.fireworks, old.fireworks); assert.equal(flight.night, true);
      assert.equal(flight.shells.length, old.shells.length);
      endings.add(weapon + '/' + flight.fireworks);
      if (weapon === 'rpg' && old.fireworks) {
        assert.equal(flight.dx, 0); assert.equal(flight.dz, 0);
        assert.equal(flight.height, old.height); assert.equal(flight.duration, old.duration);
      } else {
        assert(flight.height <= 2.5); assert(Math.hypot(flight.dx, flight.dz) <= 18);
        assert(Math.hypot(Math.hypot(flight.dx,flight.dz),4*flight.height)/flight.duration <= 14);
        if (flight.fireworks) {
          stepRaiderFlights(trial, flight.duration - .001); assert.equal(flight.fired, 0);
          trial.state.combat.bursts.length = 0; stepRaiderFlights(trial, .002);
          const first = trial.state.combat.bursts.find(b => b.kind === 'raider-fireworks');
          assert.equal(first?.x, flight.x + flight.dx); assert.equal(first?.z, flight.z + flight.dz);
          assert.equal(first?.y, flight.figure.groundY);
          stepRaiderFlights(trial, 2.5);
          assert.equal(flight.fired, old.shells.length);
          assert.equal(trial.state.combat.bursts.filter(b=>b.kind==='raider-fireworks').length, old.shells.length);
        }
      }
      trial.state.combat.raiderFlights = []; control.state.combat.raiderFlights = [];
    }
  }
  assert.equal(endings.size, 4);
});

test('a wreck replaces the weak impact picture before the next draw', t => {
  const previous = {window:globalThis.window, document:globalThis.document};
  t.after(() => { for(const [key,value] of Object.entries(previous)) {
    if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
  }});
  const ctx = {drawImage(){}, fillRect(){}, createRadialGradient(){return {addColorStop(){}};}};
  const layers = new Set();
  function layer() { return {style:{},setAttribute(){},getContext:()=>ctx, after:s=>layers.add(s), remove(){layers.delete(this);}}; }
  globalThis.window = {};
  globalThis.document = {createElement:layer};
  const host = {append:s=>layers.add(s),classList:{toggle(){}, remove(){}}};
  const stop = new FightStop(), state = {};
  const view = createFightImpactView(host,{domElement:{width:128,height:72}});
  stop.request(state,fightImpact({type:'footPlayerHit'})); view.capture(stop,state);
  assert.equal(layers.size,2);
  stop.request(state,fightImpact({type:'enemyWreck'}));
  assert.equal(view.before(stop,state),true);
  assert.equal(layers.size,1,'only the frozen scene is visible during the wreck hold');
  view.dispose();
});

test('destroying an opponent holds four frames and releases all explosions in order', () => {
  const app = new App(), duel = app.duel;
  const flags = duel.featureFlags; duel.featureFlags = {enabled:id=>id==='fight-hit-feel'||flags.enabled(id)};
  duel.startCampaign({mode:'wasteland', startStage:0, opponentCount:2, discoveredGate:true});
  const state=duel.state, foe=state.opponents[0], heard=[];
  Object.assign(state,{status:'racing', paused:false, countdown:0});
  Object.assign(foe,{armor:1, combatShield:0, combatProtection:0});
  app.audio.event=e=>{if(e.combatExplosion)heard.push(e.hitPosition);};
  app.audio.fightBoof=()=>heard.push('boof');
  const second={x:4,y:8,z:2};
  let first;
  duel.step=()=>{
    assert.equal(applyArmorDamage(duel,foe,'rpg-direct',{owner:'player'}),1);
    first=foe.combatWreckSite;
    duel.emit({combatExplosion:true,hitPosition:second});
  };
  app._simulate(1/120);
  assert(first);assert.equal(app.fightStop.hit.kind,'wreck');assert.equal(app.fightStop.remaining,4/60);
  assert.deepEqual(heard,[]);
  app._simulate(3/60);assert.deepEqual(heard,[]);
  app._simulate(1/60);assert.equal(heard[0],'boof');assert.equal(heard.length,3);
  assert.notDeepEqual(heard[1],second); assert.deepEqual(heard[2],second);
});

test('a camp crew fighter struck by the player has one airborne drawing', () => {
  const duel=new Duel({seed:29,featureFlags:{'fight-hit-feel':true,'cpu-crews':true}});
  duel.startCampaign({mode:'wasteland',startStage:0,opponentCount:1,discoveredGate:true});
  const s=duel.state, owner=s.opponents[0], at=duel.course.groundAt(s.s,s.lateral);
  const fighter=createFighter(duel.course,owner,duel.course.nearest(at.x,at.z));
  Object.assign(fighter,at,{id:'crew-target',crewId:'jax',yaw:0});
  Object.assign(s,{prevS:s.s,prevLateral:s.lateral,speedMph:42,raids:null,status:'racing'});
  owner.cpuCrew={fighter,serial:0};
  assert(strikeCpuCrewFighterFromVehicles(duel,owner));
  stepRaiderFlights(duel,.17);
  const scene=createCombatScene(undefined,{loadFighterAsset:()=>new Promise(()=>{})});
  try {
    scene.update(duel);
    const plates=scene.group.getObjectByName('fighter-plates'), slots=plates.userData.fightSlots;
    assert.deepEqual(slots.ids,['crew-target']);assert.equal(plates.count,slots.parts);
    const m=plates.instanceMatrix.array;
    assert(Math.hypot(m[12]-fighter.x,m[14]-fighter.z)>1);
    assert(Math.hypot(m[12]-fighter.launch.figure.x,m[14]-fighter.launch.figure.z)<1);
  } finally {scene.dispose();}
});

test('the brand knocks a man down where he stood without launching him', () => {
  const duel = new Duel({seed:29, featureFlags:{'hidden-road':true,'story-choices':true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', opponents:[], job:night1Job(29)}));
  const state=duel.state, world=state.arena.worldJob, job=world.job;
  world.night1.ledger.feud='Raiding';
  job.stepIndex=job.steps.findIndex(step=>step.id==='light-gate');job.stepState={};
  enterNight1(world);
  const lamp=job.steps[job.stepIndex].places[0], foot=lamp.smotherFoot;
  const at={...foot,x:foot.x+1.5}, near=duel.course.nearest(at.x,at.z);
  const fighter=createFighter(duel.course,state,near);
  Object.assign(fighter,at,{s:near.s,lateral:near.lateral,groundY:at.y,yaw:-Math.PI/2});
  Object.assign(state,{status:'racing',onFoot:true,fighter,fighterInput:{},cpuDifficulty:'easy'});
  stepWorldJob(duel,0);
  const [guard,thrower]=world.actors.filter(a=>a.footFightKind);
  Object.assign(guard,foot,{approachTarget:null});Object.assign(thrower,{x:foot.x-100,approachTarget:null});
  Object.assign(world.job.stepState,{lamps:{[lamp.id]:true},lastLamp:lamp.id,brandSeconds:90,brandsUsed:1});
  const hits=[];duel.onChange((_,e)=>{if(e.fightImpact)hits.push(e.fightImpact.kind);});
  let stood;
  for(let i=0;i<5 && !guard.knockedDown;i++){
    stood=[guard.x,guard.z];
    duel.setFighterInput({fire:true});stepWorldJob(duel,0);
    if(!guard.knockedDown){duel.setFighterInput({fire:false});stepWorldJob(duel,FOOT_FIGHT_RULE.brand.cooldown);}
  }
  assert.equal(hits.at(-1),'down');assert(guard.knockedDown);
  assert.deepEqual([guard.x,guard.z],stood);assert.equal(guard.launch,undefined);
  assert.equal(state.combat.raiderFlights?.length??0,0);
});
