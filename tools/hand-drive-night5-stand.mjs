// Stands Night 5's furnace stop for a live hand drive with ash-vehicles on (worked first time, 10 December 2026).
// node n5.mjs [night|day]   Chrome on 9351 must be started first (hand-drive start with any QA url), vite preview on 5199.
// After it prints "stand ready", drive with tools/hand-drive.mjs do ... (car is placed 12 m short of four parked Ash buggies).
// The step is a held still step: before driving, run in the page:  const w=window.__qaApp.duel.state.arena.worldJob; w.job.steps[w.job.stepIndex].stationary=false
// The R path below is this lane's own folder; change it to yours. The buggies are scenery for the look (health 100, not hurt by the car's crossbow).
const R='file:///C:/Users/kyleb/dev/the-duel-remake/.claude/worktrees/play-test/';
const T=await import(R+'tools/nights-things-stand.mjs');
const {night5RoadBattle}=await import(R+'src/world/jobs/night-5-last.js');
const mode=process.argv[2]||'night';
const stop=T.furnaceStop(360);const pose=(s,f)=>T.turn(stop.position,stop.heading,s,f);
const angle=(p,t)=>Math.atan2(t.x-p.x,t.z-p.z);
const positions=[[0,0],[-4,7],[4,12],[-1,18]].map(([s,f])=>pose(s,f));
const battle=night5RoadBattle({ledger:T.nightLedger([]),lastNight:{aid:{},first:'road'}});
const native=battle.roadRiders;
const riders=positions.map((p,i)=>({...native[i%native.length],id:'long-cold-furnace-rider-'+(i+1),start:{position:{...p,y:0}},heading:angle(p,pose(-2,-9))}));
const row={id:'ash-road-review',kind:'night-5-action',action:'still',stationary:true,seconds:9999,then:'done',
  chapterStage:{positions:[],footStart:null,carStart:{...pose(-4,-12),heading:stop.heading},resetActors:true},waitingActors:riders};
const list=await (await fetch('http://127.0.0.1:9351/json')).json();const page=list.find(t=>t.type==='page');
const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
const send=(method,params)=>{const i=++id;ws.send(JSON.stringify({id:i,method,params}));return new Promise(r=>pend.set(i,r))};
const ev=async expr=>{const m=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});if(m.result?.exceptionDetails)throw Error(JSON.stringify(m.result.exceptionDetails).slice(0,300));return m.result?.result?.value};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(expr,ms=120000)=>{const t=Date.now();while(Date.now()-t<ms){if(await ev(expr))return true;await sleep(500)}throw Error('timeout '+expr)};
await send('Page.navigate',{url:'http://localhost:5199/tools/menu-check.html?flags=ash-vehicles,'+T.FLAGS+'&harness=nights-things'});
await sleep(3000);
await until("window.__qaApp?.duel.state.status==='menu'&&!!window.__render");
await ev(T.call('prepare',T.nightLedger([]),'Ash drive'));
await until(T.call('offered','story-night-5'));
await ev(T.call('start','story-night-5'));
await until("window.__qaApp.duel.state.arena?.worldJob?.definition?.id==='story-night-5'");
await until("window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus==='ready'");
await ev(T.call('stage',row));
await ev('Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter,'+JSON.stringify({night:mode==='night',dawn:mode!=='night'})+');true');
console.log('stand ready',mode,'stop',JSON.stringify(stop.position));ws.close();process.exit(0)
