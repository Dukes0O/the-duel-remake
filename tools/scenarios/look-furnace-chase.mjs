// EVERBURN-FURNACE-LOOK: Old Smoke's furnace as the player sees it in a chase, for the card's look sheet. The battle on the
// Boneyard road is reached the way field-battle reaches it (memory-only storage, all six Everburn jobs won, War party). Once the
// furnace is out, the game is stopped and only the drawing runs: the furnace is posed (idle, a door being stoked, each door
// glowing, one hit, two hits, the wreck) and pictured from the chasing car at 30 m with the chase camera, and from a look
// camera 13 m away on each of its four sides. The poses write only the furnace's own drawn fields; nothing here is played.
// Pictures only: it checks that the furnace is drawn, and writes where each camera stood.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const click = (c, selector) => c.evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(selector)});if(!b||b.hidden||b.disabled)throw Error('Missing '+${JSON.stringify(selector)});b.click();return true})()`);
const SIX = `['hot-delivery','get-out-and-walk','run-him-down','slow-ride','key-under-the-mall','the-everburn']`;
const wait = ms => new Promise(done => setTimeout(done, ms));

// The poses: the furnace's own fields the scene reads to draw it (src/world/scablands-scene.js).
const POSES = {
  idle: {phase: 'idle', door: null, phaseSec: 0, hits: 0, dead: false},
  'stoke-left': {phase: 'stoke', door: 'left', phaseSec: 3.2, hits: 0, dead: false},
  'glow-left': {phase: 'glow', door: 'left', phaseSec: 1, hits: 0, dead: false},
  'glow-right': {phase: 'glow', door: 'right', phaseSec: 1, hits: 1, dead: false},
  'glow-rear': {phase: 'glow', door: 'rear', phaseSec: 1, hits: 2, dead: false},
  'hit-1': {phase: 'idle', door: null, phaseSec: 0, hits: 1, dead: false},
  'hit-2': {phase: 'idle', door: null, phaseSec: 0, hits: 2, dead: false},
  wreck: {phase: 'dead', door: null, phaseSec: 0, hits: 3, dead: true},
};

// The pictures: a pose, then where the eye is. `chase` puts the car `back` metres behind the furnace's middle and `side` metres to
// its left (negative is right), facing it, under the chase camera. `look` puts a free camera 13 m from the furnace's middle at an
// angle from its nose (0 is in front, 90 its left, 180 behind, 270 its right).
// `from` first draws the pose named there, then the picture's own pose: a door breaking in front of the camera. These pictures
// are filmed: the game's own frame loop is held and each frame is drawn at a clock the scenario sets, 0.1 s a frame, so that
// the picture shows the thrown shields exactly `shieldAge` seconds after the hit, however slowly this machine draws. `drive`
// moves the furnace on at that many metres a second from 2 s before the hit to the picture, as in a chase, so that what the hit
// throws off falls back the way it does in play. The car cannot be moved while the game is stopped, so a camera stands where
// the chase camera stood and rides along with the furnace, set back to make up for its narrower view (48 degrees against the
// chase camera's 55); the car is left behind. The furnace is put back afterwards.
const PICTURES = [
  ['chase-idle', 'idle', {chase: {back: 30, side: 0}}],
  ['chase-stoke-left', 'stoke-left', {chase: {back: 30, side: 0}}],
  ['chase-glow-left', 'glow-left', {chase: {back: 30, side: 0}}],
  ['chase-glow-right', 'glow-right', {chase: {back: 30, side: 0}}],
  ['chase-glow-rear', 'glow-rear', {chase: {back: 30, side: 0}}],
  ['chase-left-glow-left', 'glow-left', {chase: {back: 26, side: 14}}],
  ['chase-hit-1-thrown', 'hit-1', {chase: {back: 30, side: 0}, from: 'glow-left', shieldAge: .3, drive: 11}],
  ['chase-hit-1-road', 'hit-1', {chase: {back: 30, side: 0}, from: 'glow-left', shieldAge: 1.5, drive: 11}],
  ['chase-hit-1', 'hit-1', {chase: {back: 30, side: 0}}],
  ['chase-left-hit-1', 'hit-1', {chase: {back: 26, side: 14}}],
  ['chase-hit-2', 'hit-2', {chase: {back: 30, side: 0}}],
  ['chase-wreck', 'wreck', {chase: {back: 30, side: 0}}],
  ['look-front-idle', 'idle', {look: 20}],
  ['look-left-idle', 'idle', {look: 90}],
  ['look-right-idle', 'idle', {look: 270}],
  ['look-rear-idle', 'idle', {look: 180}],
  ['look-left-stoke-left', 'stoke-left', {look: 110}],
  ['look-left-glow-left', 'glow-left', {look: 110}],
  ['look-left-hit-1-thrown', 'hit-1', {look: 60, from: 'glow-left', shieldAge: .3}],
  ['look-left-hit-1', 'hit-1', {look: 110}],
  ['look-right-hit-2', 'hit-2', {look: 250}],
  ['look-rear-glow-rear', 'glow-rear', {look: 160}],
  ['look-rear-wreck', 'wreck', {look: 160}],
];

export async function run(c) {
  await c.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await c.navigate('/tools/menu-check.html?flags=hidden-road,story-everburn,warlord-cards,scablands-runs&harness=look-furnace-chase');
  await c.waitFor('window.__qaApp?.duel.state.status==="menu"', 'menu', 90000);
  const ember = `a.profile={...a.profile,wasteland:{...a.profile.wasteland,version:1,discoveredGate:true},story:{...a.profile.story,ember:{...(a.profile.story?.ember||{}),read:true,jobs:${SIX},feud:4,runs:3}}};a.cpuDifficulty='medium';a._saveProfile();`;
  await c.evaluate(`(()=>{const a=window.__qaApp;if(!window.name.startsWith('__duel_qa_tab_v2:'))throw Error('memory-only storage missing');a.audio.setMuted?.(true);${ember}})()`);
  await c.waitFor(`!!document.querySelector('#wasteland-visit')&&!document.querySelector('#wasteland-visit').hidden`, 'WASTELAND button');
  await click(c, '#wasteland-visit');
  await c.waitFor('window.__qaApp?.isYardHomeActive?.()', 'yard', 90000);
  await c.evaluate(`(()=>{const a=window.__qaApp;${ember}})()`);
  await click(c, '[data-action="yard-cards"]');
  await c.waitFor('document.querySelector("[data-ember-run=\\"boneyard\\"]")', 'the battle on the wall');
  await click(c, '[data-ember-run="boneyard"]');
  await c.waitFor('window.__qaApp?.duel.state.arena?.mode==="world-job"&&window.__qaApp.duel.state.status==="racing"', 'the battle racing', 120000);
  await c.waitFor(`(()=>{let root=null;window.__render.scene.traverse(n=>{if(n.name==='The Scablands')root=n;});return root?.userData.assetStatus==='ready';})()`, 'the Scablands art', 120000);
  // Big Bess is put 30 m short of where the furnace comes out (as field-battle does), and the game runs until it is out.
  await c.evaluate(`(()=>{const a=window.__qaApp,s=a.duel.state,j=s.arena.worldJob,step=j.definition.steps[0],bess=j.actors.find(x=>x.id==='big-bess'),
    points=step.path.map(item=>item.position??item),at=metres=>{let left=metres,index=1;
      while(index<points.length-1&&left>Math.hypot(points[index].x-points[index-1].x,points[index].z-points[index-1].z)){
        left-=Math.hypot(points[index].x-points[index-1].x,points[index].z-points[index-1].z);index++;}
      const from=points[index-1],to=points[index],length=Math.hypot(to.x-from.x,to.z-from.z);
      return {index,x:from.x+(to.x-from.x)/length*left,z:from.z+(to.z-from.z)/length*left};};
    const target=at(step.furnaceActor.battle.comesOutAtMetres-30),carAt=at(step.furnaceActor.battle.comesOutAtMetres-43);
    bess.position={...bess.position,x:target.x,z:target.z};bess.pathIndex=target.index;bess.stretchHealth=bess.health;
    const road=a.duel.course.nearest(carAt.x,carAt.z);s.s=road.s;s.lateral=road.lateral;s.speedMph=0;})()`);
  let out = false;
  for (let i = 0; i < 200 && !out; i++) out = await c.evaluate('(()=>{const a=window.__qaApp;a.advance(1);return a.duel.state.arena.worldJob.actors.some(x=>x.furnace)})()');
  if (!out) throw Error('The furnace never came out');
  // Let it roll clear of the well's mouth onto open road, then stop the game: from here only the drawing runs.
  await c.evaluate('window.__qaApp.advance(8)');
  await c.evaluate(`(()=>{const a=window.__qaApp;a.stop();
    document.querySelector('.qa-temporary-saves')?.setAttribute('hidden','');
    // The battle's spoken lines are not part of the look: their caption would stand over the furnace.
    const style=document.createElement('style');style.textContent='#race-callout{visibility:hidden!important}';document.head.append(style);
    for(const panel of document.querySelectorAll('details'))if(panel.querySelector('summary')?.textContent.startsWith('MENU QA'))panel.open=false;
    return true;})()`);

  const report = {pictures: []};
  const pose = name => c.evaluate(`(()=>{const f=window.__qaApp.duel.state.arena.worldJob.actors.find(x=>x.furnace).furnace;
    Object.assign(f,${JSON.stringify(POSES[name])},{burning:false,staggerLeft:0});return true;})()`);
  // Puts the eye where the picture names, from where the furnace stands now.
  const placeEye = eye => c.evaluate(`(()=>{const a=window.__qaApp,s=a.duel.state,actor=s.arena.worldJob.actors.find(x=>x.furnace),f=actor.furnace;
      s.callout='';s.calloutTimer=0;
      const fx=actor.position.x,fz=actor.position.z,h=f.heading??actor.heading,fwd={x:Math.sin(h),z:Math.cos(h)},left={x:Math.cos(h),z:-Math.sin(h)};
      const eye=${JSON.stringify(eye)};
      if(eye.chase){
        a.inspectionCamera=null;
        const x=fx-fwd.x*eye.chase.back+left.x*eye.chase.side,z=fz-fwd.z*eye.chase.back+left.z*eye.chase.side;
        const road=a.duel.course.nearest(x,z);s.s=road.s;s.lateral=road.lateral;s.speedMph=0;
        const at=a.duel.course.worldAt(s.s,s.lateral),want=Math.atan2(fx-at.x,fz-at.z);
        s.headingError=Math.atan2(Math.sin(want-at.heading),Math.cos(want-at.heading));s.yawVelocity=0;
        return {car:{x:+at.x.toFixed(1),z:+at.z.toFixed(1)},furnace:{x:+fx.toFixed(1),z:+fz.toFixed(1),heading:+h.toFixed(3)}};
      }
      const angle=eye.look*Math.PI/180,dir={x:fwd.x*Math.cos(angle)+left.x*Math.sin(angle),z:fwd.z*Math.cos(angle)+left.z*Math.sin(angle)};
      const ground=window.__render.scene.getObjectByName("Old Smoke's moving furnace rig")?.position.y??0;
      a.inspectionCamera={position:[fx+dir.x*13,ground+3.2,fz+dir.z*13],target:[fx,ground+2.2,fz]};
      return {furnace:{x:+fx.toFixed(1),z:+fz.toFixed(1),heading:+h.toFixed(3)}};})()`);
  // Filming: `hold` stops the game's frame loop, `frame` draws one frame `dt` seconds after the last (moving the furnace and the
  // riding camera first, while it drives), and `release` puts the furnace back and lets the loop run again.
  const hold = () => c.evaluate(`(()=>{if(window.__film)return true;const queued=[],own=window.requestAnimationFrame;
      window.requestAnimationFrame=callback=>{queued.push(callback);return 0;};
      window.__film={own,queued,clock:performance.now()/1000,ride:null};return true;})()`);
  const frame = dt => c.evaluate(`(()=>{const film=window.__film;film.clock+=${dt};const ride=film.ride;
      if(ride){ride.moved.x+=Math.sin(ride.heading)*ride.speed*${dt};ride.moved.z+=Math.cos(ride.heading)*ride.speed*${dt};
        // Each keeps its height above the drawn ground; the camera rises and falls with the furnace's ground.
        const ground=window.__render.scene.getObjectByName('The Scablands').userData.drawnGroundHeightAt;
        for(const {actor,start} of ride.movers){actor.position.x=start.x+ride.moved.x;actor.position.z=start.z+ride.moved.z;
          actor.position.y=start.y+ground(actor.position.x,actor.position.z)-ground(start.x,start.z);}
        const {x,z}=ride.movers[0].start,rise=ground(x+ride.moved.x,z+ride.moved.z)-ground(x,z);
        window.__qaApp.inspectionCamera={position:[ride.back.x+ride.moved.x,ride.back.y+rise,ride.back.z+ride.moved.z],
          target:[ride.from.x+ride.look.x*40+ride.moved.x,ride.from.y+ride.look.y*40+rise,ride.from.z+ride.look.z*40+ride.moved.z]};}
      window.__render.renderFrame({presentationSeconds:film.clock});return true;})()`);
  // Big Bess, standing still ahead of the furnace while the game is stopped, is moved on with it, so that it does not drive into her.
  const ride = speed => c.evaluate(`(()=>{const film=window.__film,actors=window.__qaApp.duel.state.arena.worldJob.actors,actor=actors.find(x=>x.furnace);
      const camera=window.__render.camera,from=camera.position.clone(),look=camera.getWorldDirection(camera.position.clone()).normalize();
      const rig=window.__render.scene.getObjectByName("Old Smoke's moving furnace rig");
      const back=from.clone().addScaledVector(look,-from.distanceTo(rig.position)*(Math.tan(55*Math.PI/360)/Math.tan(48*Math.PI/360)-1));
      const movers=[actor,actors.find(x=>x.id==='big-bess')].filter(Boolean).map(mover=>({actor:mover,start:{...mover.position}}));
      film.ride={movers,moved:{x:0,z:0},heading:actor.furnace.heading??actor.heading,speed:${speed},from,look,back};
      return {fov:+camera.fov.toFixed(1)};})()`);
  const release = () => c.evaluate(`(()=>{const film=window.__film;if(!film)return true;delete window.__film;window.requestAnimationFrame=film.own;
      if(film.ride){for(const {actor,start} of film.ride.movers)Object.assign(actor.position,start);window.__qaApp.inspectionCamera=null;}
      for(const callback of film.queued.splice(0))film.own.call(window,callback);return true;})()`);
  // Where the thrown shields are, in metres from the furnace's middle: behind it, to its left and above the road under it.
  const shieldsAt = () => c.evaluate(`(()=>{const r=window.__render,rig=r.scene.getObjectByName("Old Smoke's moving furnace rig");
      const d=r.scene.getObjectByName("Shields thrown off Old Smoke's furnace"),h=rig.rotation.y,at=rig.position;
      return d.children.filter(p=>p.name==='Shield thrown off the furnace'&&p.visible).map(p=>{const w=p.getWorldPosition(p.position.clone()),x=w.x-at.x,z=w.z-at.z;
        return {behind:+(-(x*Math.sin(h)+z*Math.cos(h))).toFixed(1),left:+(x*Math.cos(h)-z*Math.sin(h)).toFixed(1),up:+(w.y-at.y).toFixed(1)};});})()`);
  // How many seconds of the film's clock ago the newest shields on the road were thrown, or -1 before any is.
  const shieldAge = () => c.evaluate(`(()=>{const d=window.__render.scene.getObjectByName("Shields thrown off Old Smoke's furnace");
      const thrown=d?.children.filter(p=>p.name==='Shield thrown off the furnace'&&p.visible&&p.userData.thrownAt!==null)??[];
      return thrown.length?+(window.__film.clock-Math.max(...thrown.map(p=>p.userData.thrownAt))).toFixed(2):-1;})()`);
  for (const [name, posed, eye] of PICTURES) {
    let placed, riding = null, age, shields;
    if (eye.from) {
      await hold();
      await pose(eye.from); placed = await placeEye(eye);
      for (let i = 0; i < 20; i++) await frame(.1);
      if (eye.drive) { riding = await ride(eye.drive); for (let i = 0; i < 20; i++) await frame(.1); }
      await pose(posed); await frame(.1);
      if (await shieldAge() < 0) throw Error(`${name}: no shield was thrown`);
      for (let i = 0; i < 100 && (age = await shieldAge()) < eye.shieldAge - .001; i++) await frame(Math.min(.1, eye.shieldAge - age));
      age = await shieldAge();
      shields = await shieldsAt();
    } else {
      await pose(posed); placed = await placeEye(eye);
      await wait(2500);
    }
    const seen = await c.evaluate(`(()=>{const r=window.__render,rig=r.scene.getObjectByName("Old Smoke's moving furnace rig");
      if(!rig?.visible)throw Error('The furnace is not drawn');
      return {camera:+r.camera.position.distanceTo(rig.position).toFixed(1)};})()`);
    await c.screenshot(name);
    await release();
    report.pictures.push({name, pose: posed, eye, ...placed, cameraToFurnaceMetres: seen.camera,
      ...(riding ? {chaseCameraFov: riding.fov} : {}), ...(age !== undefined ? {shieldAge: age, shields} : {})});
  }
  await writeFile(join(c.outputDir, 'look-furnace-chase.json'), JSON.stringify(report, null, 1) + '\n');
}
