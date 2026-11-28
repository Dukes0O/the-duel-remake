// Matched browser pictures for HOME-GROUND-FIX-C. Only a disposable memory player is used.
import {run as sawpit} from './look-home-timber.mjs';
import {newHome, groundPoint, buildInLand, transferHomeLoad, readableHome} from '../../src/world/open/home-rule.js';
import {newWorld} from '../../src/world/open/open-record.js';
import {pageSource} from './open-home-ground.mjs';
import {HOME_CROPS} from '../../src/world/open/content/home-ground.js';
const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
export async function run(context) {
  if (!process.env.HOME_FIX_C_HOME_ONLY) await sawpit(context);
  const home = {...newHome('Look inspection'), builds: [
    {kind:'coop', i:2, j:3, turn:0, stage:0},
    {kind:'shed', i:2, j:9, turn:0, stage:2},
    {kind:'greenhouse', i:13, j:10, turn:0, stage:4},
    {kind:'shed', i:2, j:14, turn:0, stage:4},
  ], well:{i:14,j:4,depth:15,water:15,pump:true}, ditch:[{i:-1,j:7},{i:-1,j:8},{i:-1,j:9}]};
  home.loads = {...home.loads, coop:'bed', shed:{i:2,j:9}};
  home.crew = {job:{kind:'shed',i:2,j:9},began:0,done:1900};
  home.pots = Array.from({length:6}, (_,slot) => ({i:13,j:10,slot,crop:'firePeppers',grown:HOME_CROPS.firePeppers.seconds * (slot % 2 ? 1 : .5)}));
  const site = buildInLand(home.builds[0]), truck = {x:site.x+site.width/2+2.5,z:site.z,yaw:0};
  const delivered = process.env.HOME_FIX_C_BASELINE ? home : transferHomeLoad(home,{vehicle:'flatbed',position:truck,speedKmh:0});
  delivered.flatbed = truck;
  if(!readableHome(delivered))throw Error('Invalid inspection home record');
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,crew-gear,warlord-cards,home-ground&harness=story-night-2');
  await context.waitFor(pageSource('prepare'),'temporary home player',90000);
  await context.waitFor(pageSource('control','wasteland-visit',true),'home yard',90000);
  await context.waitFor(pageSource('control','yard-cards',true),'home yard ready',90000);
  await context.evaluate(source(open=>{
    const app=window.__qaApp;
    open.home.lastSeen=Date.now()/1000;open.home.crew.began=open.home.lastSeen;
    app.profile={...app.profile,story:{...app.profile.story,version:1,open}};
    app._saveProfile();
    if(!app.startOpenRoam('flatbed'))throw Error('Home flatbed refused');
    app.advance(4);app.audio.setMuted(true);return true;
  },{...newWorld({seed:42}).open,home:delivered}));
  await context.waitFor('!!window.__qaApp.duel.state.arena?.worldJob?.open?.parts.home?.on','home outing',90000);
  await context.evaluate(source((record, truck) => {
    const app=window.__qaApp, state=app.duel.state, world=state.arena.worldJob;
    world.open.parts.home.crewWalk=1000;
    world.open.parts.home.crewKey=JSON.stringify(record.crew.job);
    const near=app.duel.course.nearest(truck.x,truck.z);
    Object.assign(state,{s:near.s,prevS:near.s,lateral:near.lateral,prevLateral:near.lateral,speedMph:0,headingError:-app.duel.course.at(near.s).heading,onFoot:false});
    app.advance(.05);
    state.paused=true;
    const style=document.createElement('style');
    style.textContent='.rear-view-frame,.modal-layer{display:none!important}.world-hud-home,.race-callout,.world-hud-board{visibility:hidden!important}';
    document.head.appendChild(style);window.dispatchEvent(new Event('resize'));
    return true;
  },delivered,truck));
  console.log('HOME LOOK STATE',await context.evaluate(source(()=>{
    const s=window.__qaApp.duel.state,w=s.arena.worldJob,g=window.__render.scene.getObjectByName('home-ground');
    return {status:s.status,onFoot:s.onFoot,car:window.__qaApp.duel.course.worldAt(s.s,s.lateral),fighter:s.fighter&&{x:s.fighter.x,z:s.fighter.z},crew:w.open.world.open.home.crew,people:w.open.parts.home.crewPeople,
      timber:w.open.parts.home.timberRun,children:g?.children.filter(n=>n.name.includes('people')).map(n=>({name:n.name,children:n.children.map(c=>c.name),error:n.userData.loadError}))};
  })));
  await context.waitFor(source(()=>{
    window.__render.renderFrame();
    const groups=[];window.__render.scene.traverse(n=>{if(n.name==='home-ground')groups.push(n);});
    for (const group of groups) for (const child of group.children) if(child.userData.loadError) throw Error(child.userData.loadError);
    if(groups.some(group=>group.getObjectByName('home-person-rook')?.visible && group.getObjectByName('home-person-wren')?.visible))return true;
    window.__homeWait=(window.__homeWait??0)+1;
    if(window.__homeWait>20)throw Error(JSON.stringify({groups:groups.map(g=>({visible:g.visible,parent:g.parent.name,children:g.children.filter(c=>c.name.includes('people')).map(c=>({visible:c.visible,ready:!!c.userData.ready,children:c.children.map(n=>({name:n.name,visible:n.visible}))}))})),renderer:document.querySelector('#view3d')?.dataset}));
    return false;
  }),'both builders loaded',90000);
  const point=(i,j)=>groundPoint(i,j);
  const shots=[
    ['delivery',site,{x:site.x+11,z:site.z+12},7],
    ['crew',buildInLand(home.builds[1]),point(8,15),3],
    ['plants',buildInLand(home.builds[2]),point(14.5,15.5),1.65],
    ['ditch',point(-.5,8.5),point(-4,12),3],
    ['pump',point(14.5,4.5),point(12.8,6.5),1.65],
  ];
  for(const [name,target,eye,up] of shots){
    await context.evaluate(source((target,eye,up)=>{
      let land;window.__render.scene.traverse(n=>{if(n.name==='The Scablands')land=n;});
      const ground=(x,z)=>land.userData.drawnGroundHeightAt(x,z);
      window.__qaApp.inspectionCamera={position:[eye.x,ground(eye.x,eye.z)+up,eye.z],target:[target.x,ground(target.x,target.z)+.6,target.z]};
      window.__render.renderFrame();
      return true;
    },target,eye,up));
    await new Promise(done=>setTimeout(done,1200));
    await context.screenshot(name);
    if(name==='crew'){
      await context.evaluate(source(()=>{const app=window.__qaApp;app.duel.state.paused=false;app.advance(.6);app.duel.state.paused=true;return true;}));
      await new Promise(done=>setTimeout(done,300));
      await context.screenshot('crew-later');
    }
  }
}
