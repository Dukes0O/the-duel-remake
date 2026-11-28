// RUN-GAS: with all six Everburn jobs won, the Story Wall shows the GAS RUN entry; a Boneyard road run starts, its first raid
// appears and is photographed; then a long road run is started and photographed. Memory-only storage.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const click=(c,selector)=>c.evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(selector)});if(!b||b.hidden||b.disabled)throw Error('Missing '+${JSON.stringify(selector)}+' '+JSON.stringify({found:!!b,hidden:b?.hidden,disabled:b?.disabled,status:window.__qaApp.duel.state.status,discovery:window.__qaApp.getHiddenRoadDiscovery?.(),wasteland:window.__qaApp.profile.wasteland,player:window.__qaApp.player?.id}));b.click();return true})()`);
const SIX=`['hot-delivery','get-out-and-walk','run-him-down','slow-ride','key-under-the-mall','the-everburn']`;

export async function run(c) {
  await c.navigate('/tools/menu-check.html?flags=hidden-road,story-everburn,warlord-cards,scablands-runs&harness=run-gas');
  await c.waitFor('window.__qaApp?.duel.state.status==="menu"','menu',60000);
  const ember=`a.profile={...a.profile,wasteland:{...a.profile.wasteland,version:1,discoveredGate:true},story:{...a.profile.story,ember:{...(a.profile.story?.ember||{}),read:true,jobs:${SIX}}}};a._saveProfile();`;
  await c.evaluate(`(()=>{const a=window.__qaApp;if(!window.name.startsWith('__duel_qa_tab_v2:'))throw Error('memory-only storage missing');${ember}})()`);
  // The menu shows the Wasteland button on its next draw after the profile changes; a busy laptop can click before that draw.
  await c.waitFor('(()=>{const b=document.querySelector("#wasteland-visit");return !!b&&!b.hidden&&!b.disabled})()','the Wasteland button',30000);
  await click(c,'#wasteland-visit');
  await c.waitFor('window.__qaApp?.isYardHomeActive?.()','yard',60000);
  await c.evaluate(`(()=>{const a=window.__qaApp;${ember}})()`);
  await click(c,'[data-action="yard-cards"]');
  await c.waitFor('document.querySelector("[data-ember-run=\\"boneyard\\"]")','the gas run on the wall');
  const out={};
  out.wall=await c.evaluate(`(()=>{const row=document.querySelector('[data-ember-job="gas-run"]');
    if(!row)throw Error('No GAS RUN entry');
    const text=row.innerText,buttons=[...row.querySelectorAll('[data-ember-run]')].map(b=>({road:b.dataset.emberRun,text:b.innerText.replace(/\\s+/g,' ').trim()}));
    if(!/GAS RUN/.test(text))throw Error('The entry is not called GAS RUN');
    if(!text.includes('The Ash Men are raiding the Boneyard road.'))throw Error('Wrong feud sentence: '+text);
    if(buttons.length!==2)throw Error('Expected two road buttons, found '+buttons.length);
    if(!/LONG ROAD.*scrap/.test(buttons.find(b=>b.road==='long')?.text||''))throw Error('The long road button shows no pay');
    if(!/BONEYARD ROAD.*scrap/.test(buttons.find(b=>b.road==='boneyard')?.text||''))throw Error('The Boneyard road button shows no pay');
    if(row.classList.contains('is-done'))throw Error('The gas run shows a tick');
    return {text:text.replace(/\\s+/g,' ').trim(),buttons};})()`);
  await c.evaluate(`document.querySelector('[data-ember-job="gas-run"]').scrollIntoView({block:'center'})`);
  await c.screenshot('run-gas-wall');

  // A Boneyard road run: wait until it is racing, then drive ahead of Big Bess to its first ambush.
  await click(c,'[data-ember-run="boneyard"]');
  // Big Bess joins the run on its first moment of play, a moment after the race is racing (a loaded laptop showed the gap).
  await c.waitFor('window.__qaApp?.duel.state.arena?.mode==="world-job"&&window.__qaApp.duel.state.status==="racing"&&window.__qaApp.duel.state.arena.worldJob.actors.some(x=>x.id==="big-bess")','the Boneyard road run racing, with Big Bess on her road',90000);
  out.boneyard=await c.evaluate(`(()=>{const a=window.__qaApp,s=a.duel.state,j=s.arena.worldJob,d=j.definition;
    if(d.id!=='gas-run-boneyard'||d.run!==true)throw Error('Wrong job: '+d.id);
    const ambush=d.steps[0].ambushes[0].place.position;
    // Put the car 40 m short of the first ambush, on the road, and let Big Bess drive on until the raiders appear.
    const road=a.duel.course.nearest(ambush.x-40,ambush.z);s.s=road.s;s.lateral=road.lateral;s.speedMph=0;
    // The roads are long on the larger land (the first raid is 3,900 m down the Boneyard road, 435 s of her driving at 9 m/s), so she is
    // put on her road 60 m short of that raid, the way everburn-frames puts her, and the run goes on from there.
    const bess=j.actors.find(x=>x.id==='big-bess'),points=d.steps[0].path.map(item=>item.position??item);
    let left=d.steps[0].ambushes[0].metres-60,index=1;
    while(index<points.length-1&&left>Math.hypot(points[index].x-points[index-1].x,points[index].z-points[index-1].z)){
      left-=Math.hypot(points[index].x-points[index-1].x,points[index].z-points[index-1].z);index++;}
    const from=points[index-1],to=points[index],length=Math.hypot(to.x-from.x,to.z-from.z);
    bess.position={...bess.position,x:from.x+(to.x-from.x)/length*left,z:from.z+(to.z-from.z)/length*left};bess.pathIndex=index;bess.stretchHealth=bess.health;
    return {feud:d.feud,runs:d.runs,raids:d.raids,ambush};})()`);
  for(let i=0;i<400;i++){
    const seen=await c.evaluate('(()=>{const a=window.__qaApp;a.advance(0.5);return a.duel.state.arena.worldJob.actors.some(x=>x.ambushKey)})()');
    if(seen)break;
    if(i===399)throw Error('No raid appeared');
  }
  await c.evaluate('window.__qaApp.advance(1)');
  out.raid=await c.evaluate(`(()=>{const a=window.__qaApp,j=a.duel.state.arena.worldJob;
    const raiders=j.actors.filter(x=>x.ambushKey),bess=j.actors.find(x=>x.id==='big-bess');
    if(!raiders.length)throw Error('The raiders are gone');
    return {raiders:raiders.map(r=>({id:r.id,x:Math.round(r.x),z:Math.round(r.z),health:r.health})),bess:{x:Math.round(bess.position.x),z:Math.round(bess.position.z),health:Math.round(bess.health)},
      hud:document.querySelector('.world-hud-truck')?.innerText||'',caption:document.body.innerText.includes('Here they come')};})()`);
  // Big Bess's health bar is shown and stands clear of the rear-view mirror, the caption line and the armour bar.
  out.bar=await c.evaluate(`(()=>{const rect=sel=>{const n=document.querySelector(sel);if(!n)return null;const r=n.getBoundingClientRect();return r.width&&r.height?{x:r.left,y:r.top,w:r.width,h:r.height}:null;};
    const bar=rect('.world-hud-truck:not([hidden])'),others={mirror:rect('.rear-view-frame'),line:rect('.world-hud-line'),armour:rect('.combat-player-armor'),route:rect('.world-hud-minimap')};
    if(!bar)throw Error('The Big Bess health bar is not shown');
    const over=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
    for(const [name,r] of Object.entries(others))if(r&&over(bar,r))throw Error('The Big Bess health bar covers the '+name);
    return {bar,others};})()`);
  // EVERBURN-PLAY-FIXES, fourth round: a spoken-line subtitle ("Road is clear...", the raiders' toll) covers neither the rear-view mirror nor the caption.
  out.subtitle=await c.evaluate(`(()=>{const a=window.__qaApp;a.audio.fightVoices.event({weaponFired:true},a.duel.state);a.advance(0.1);
    const rect=sel=>{const n=document.querySelector(sel);if(!n||n.hidden)return null;const r=n.getBoundingClientRect();return r.width&&r.height?{x:r.left,y:r.top,w:r.width,h:r.height}:null;};
    const sub=rect('.combat-fight-subtitle'),mirror=rect('.rear-view-frame'),caption=rect('.race-callout');
    if(!sub)throw Error('The spoken-line subtitle is not shown');
    const over=(p,q)=>p.x<q.x+q.w&&q.x<p.x+p.w&&p.y<q.y+q.h&&q.y<p.y+p.h;
    if(mirror&&over(sub,mirror))throw Error('The subtitle covers the rear-view mirror');
    if(caption&&over(sub,caption))throw Error('The subtitle covers the story caption');
    return {sub,mirror,caption};})()`);
  await c.screenshot('run-gas-raid');
  await c.screenshot('run-gas-map');

  // A long road run: back to the yard (nothing arrived, so nothing is saved), then start it and look at its beginning.
  const before=await c.evaluate('JSON.stringify(window.__qaApp.profile.story.ember)');
  await c.evaluate('window.__qaApp.returnToYard()');
  await c.waitFor('window.__qaApp?.isYardHomeActive?.()','yard again',60000);
  out.leftAlone=await c.evaluate(`JSON.stringify(window.__qaApp.profile.story.ember)===${JSON.stringify(before)}`);
  if(!out.leftAlone)throw Error('Leaving a run changed the save');
  await click(c,'[data-action="yard-cards"]');
  await c.waitFor('document.querySelector("[data-ember-run=\\"long\\"]")','the gas run on the wall again');
  await click(c,'[data-ember-run="long"]');
  await c.waitFor('window.__qaApp?.duel.state.arena?.mode==="world-job"&&window.__qaApp.duel.state.status==="racing"','the long road run racing',90000);
  await c.evaluate('window.__qaApp.advance(4)');
  out.long=await c.evaluate(`(()=>{const a=window.__qaApp,j=a.duel.state.arena.worldJob,d=j.definition,bess=j.actors.find(x=>x.id==='big-bess');
    if(d.id!=='gas-run-long')throw Error('Wrong job: '+d.id);
    return {raids:d.raids,bess:bess?{x:Math.round(bess.position.x),z:Math.round(bess.position.z)}:null,hud:document.querySelector('.world-hud-line')?.innerText||''};})()`);
  await c.screenshot('run-gas-long-start');
  await writeFile(join(c.outputDir,'run-gas.json'),JSON.stringify(out,null,1)+'\n');
}
