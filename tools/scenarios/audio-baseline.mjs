import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Render reference, candidate and a reference control in the same native
// offline clock. Separate stereo outputs retain each engine's complete graph.
// The strict pre-limiter and repeat-control thresholds are unchanged.
// The repeat control judges the signal that is judged: the pre-limiter
// control (before the limiter). The final-output repeat is reported as
// information, because the limiter can amplify a one-sample rounding
// difference between two renders of the same engine.
// Accepted mastering changes make final-output differences informational only.
export async function run(context) {
  const ref = process.env.DUEL_AUDIO_BASELINE || 'cf72d9c';
  const legacy = execFileSync('git', ['show', ref + ':src/audio.js'], {
    encoding: 'utf8',
    windowsHide: true,
  });
  if (/^import /m.test(legacy))
    throw Error('Baseline requires an import-free pre-bank audio.js');
  await context.navigate('/tools/menu-check.html');
  await context.waitFor(
    "!!window.__qaApp && !!Object.getOwnPropertyDescriptor(window,'localStorage')?.value",
    'isolated baseline comparison',
    30000,
  );
  await context.evaluate(`
    window.__baselineResult=null;window.__baselineError=null;
    (async()=>{
      const Legacy=new Function(${JSON.stringify(legacy.replaceAll('export ', ''))}+';return EngineAudio;')();
      const Current=window.__qaApp.audio.constructor;
      const fetchOriginal=window.fetch.bind(window);
      const assets=['engine-loop','tire-loop','engine-idle','engine-load-low','engine-load-mid','engine-load-high','engine-coast','engine-throttle','engine-lift','engine-shift','catastrophic-blast','ambience-coast','ambience-forest','ambience-stadium'];
      const cached=new Map(await Promise.all(assets.map(async name=>[name,await(await fetchOriginal('/assets/audio/'+name+'.flac')).arrayBuffer()])));
      window.fetch=async(url,...rest)=>{
        const name=String(url).split('/').at(-1).replace(/\\.(wav|flac)$/,'');
        return cached.has(name)?new Response(cached.get(name).slice(0)):fetchOriginal(url,...rest);
      };
      const events=[{countdown:1},{go:true},{weaponFired:'crossbow'},{shift:2},{weaponFired:'bomb'},
        {combatExplosion:true,qaSide:-1,qaDistance:15},{combatHit:true,hitPosition:{x:20,y:0,z:0}},
        {chickenBonus:true},{jumpLanded:{distance:8}},{propCrushed:{byPlayer:true,strength:.8}},
        {boostStarted:true},{nearMiss:true},{stageResult:{won:true}},{ticket:true},{crash:true,strength:.7},
        {footRepairStarted:true},{footRepairCompleted:true},{footRepairInterrupted:true},{raiderWarning:true},
        {raiderShot:true,hitPosition:{x:-20,y:0,z:10}},{weaponFired:'rpg'},
        {combatExplosion:true,audioWeapon:'rpg',audioImpact:'direct',hitPosition:{x:20,y:0,z:0}}];
      const cases=[['race',{}],['wide',{cameraMode:'wide'}],['hood',{cameraMode:'hood',tunnel:1}],['events',{}],['gate',{}]];
      const rows=[];
      try {
        for(const [name,environment]of cases){
          const duration=name==='race'?14:5,rate=44100;
          const native=new OfflineAudioContext(12,duration*rate,rate);
          const merge=native.createChannelMerger(12);merge.connect(native.destination);
          const decoded=new Map();
          const audios=[],endedHandlers=[];
          let clock=0;
          for(const [index,Audio]of [Legacy,Current,Legacy].entries()){
            const output=native.createGain(),split=native.createChannelSplitter(2);
            output.channelCount=2;output.channelCountMode='explicit';
            output.connect(split);split.connect(merge,0,index*2);split.connect(merge,1,index*2+1);
            const proxy=new Proxy(native,{get(target,key){
              if(key==='destination')return output;
              if(key==='currentTime')return clock;
              if(key==='state')return 'running';
              if(key==='decodeAudioData')return async bytes=>{
                const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
                if(!decoded.has(hash))decoded.set(hash,target.decodeAudioData(bytes));
                return decoded.get(hash);
              };
              const value=Reflect.get(target,key,target);
              if(key==='createBufferSource'||key==='createOscillator')return()=>{
                const node=value.call(target),start=node.start.bind(node),stop=node.stop.bind(node);
                // A stopped source can leave a filter tail. onended is delivered
                // on the main thread at variable times during offline rendering.
                // Keep topology connected until rendering finishes; source stops
                // and all authored gain envelopes remain exactly as scheduled.
                node.disconnect=()=>{};
                let ended=null;
                Object.defineProperty(node,'onended',{get:()=>ended,set:callback=>{ended=callback;}});
                endedHandlers.push(()=>ended?.());
                node.start=(time=clock,...rest)=>start(time,...rest);node.stop=(time=clock)=>stop(time);return node;
              };
              if(typeof value==='function'&&String(key).startsWith('create'))return(...args)=>{
                const node=value.apply(target,args);if(typeof node.disconnect==='function')node.disconnect=()=>{};return node;
              };
              return typeof value==='function'?value.bind(target):value;
            }});
            let seed=1989;const random=Math.random;
            Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
            const audio=new Audio({flags:{enabled:()=>false}});
            try{audio.muted=false;audio._build(proxy);}finally{Math.random=random;}
            await Promise.all([audio._samplesPromise,audio._ambiencePromise]);
            if(audio.sampleStatus!=='ready'||audio.ambienceStatus!=='ready')throw Error('Missing decoded samples');
            const meter=native.createChannelSplitter(2);audio.master.connect(meter);meter.connect(merge,0,6+index*2);meter.connect(merge,1,7+index*2);
            audios.push(audio);
          }
          const course={groundAt:()=>({x:0,y:0,z:0,heading:0})};
          for(let frame=0;frame<duration*60;frame++){
            clock=frame/60;
            const state={car:'falcone_f42',mode:'wasteland',maxArmor:100,status:'racing',paused:false,s:0,lateral:0,
              speedMph:120,revs:.25+.65*(frame%120)/120,gear:2,input:{throttle:1,brake:0},slipAngle:0,
              steerVisual:0,offRoad:false,roughness:0,airborne:false,airHeight:0,impactTimer:0,police:{beep:0,pursuit:null}};
            if(name==='gate'){
              state.status='exploring';state.hiddenRoadJourney={id:1,departed:true,phase:clock<2.4?'arriving':'opening',phaseElapsedSec:clock<2.4?clock:clock-2.4,elapsedSec:clock,controlsLocked:true};
            }
            for(const audio of audios){
              audio.update(state,{biome:'coast',...environment});
              if(frame%12===0&&events[frame/12])audio.event(events[frame/12],state,course);
            }
          }
          const rendered=await native.startRendering();
          for(const cleanup of endedHandlers)cleanup();
          let peakDifference=0,repeatPeak=0,power=0,count=0,peakTime=0;
          for(let ch=0;ch<2;ch++){
            const old=rendered.getChannelData(ch),now=rendered.getChannelData(ch+2),repeat=rendered.getChannelData(ch+4);
            for(let i=0;i<old.length;i++){
              const delta=old[i]-now[i];
              if(Math.abs(delta)>peakDifference){peakDifference=Math.abs(delta);peakTime=i/rate;}
              repeatPeak=Math.max(repeatPeak,Math.abs(old[i]-repeat[i]));power+=delta*delta;count++;
            }
          }
          let beforeLimiterPeak=0,beforeLimiterControl=0;
          for(let ch=0;ch<2;ch++){
            const a=rendered.getChannelData(ch+6),b=rendered.getChannelData(ch+8),c=rendered.getChannelData(ch+10);
            for(let i=0;i<a.length;i++){beforeLimiterPeak=Math.max(beforeLimiterPeak,Math.abs(a[i]-b[i]));beforeLimiterControl=Math.max(beforeLimiterControl,Math.abs(a[i]-c[i]));}
          }
          const peakIndex=Math.round(peakTime*rate),window=[];
          for(let i=Math.max(0,peakIndex-3);i<Math.min(rendered.length,peakIndex+4);i++)window.push(Array.from({length:12},(_,ch)=>rendered.getChannelData(ch)[i]));
          rows.push({name,peakDifference,rmsDifference:Math.sqrt(power/count),repeatPeak,peakTime,samples:count,beforeLimiterPeak,beforeLimiterControl,window});
        }
      }finally{window.fetch=fetchOriginal;}
      return rows;
    })().then(value=>window.__baselineResult=value,error=>window.__baselineError=String(error));true
  `);
  await context.waitFor(
    'window.__baselineResult || window.__baselineError',
    'baseline render completed',
    120000,
  );
  const error = await context.evaluate('window.__baselineError');
  if (error) throw Error(error);
  const rows = await context.evaluate('window.__baselineResult');
  await writeFile(
    join(context.outputDir, 'baseline-comparison.json'),
    JSON.stringify({ ref, memoryOnlySaves: true,
      acceptance: 'Historical pre-bank voices before mastering; strict pre-limiter comparison and pre-limiter repeat control (final-output repeat is information only).',
      finalOutput: 'Informational only: accepted +6.4 dB and 4x ceiling curve; mastering and crash recipes judge final output.',
      rows }, null, 2) + '\n',
  );
  console.log(JSON.stringify(rows));
  if (rows.some((row) => row.beforeLimiterControl > 0.000002))
    throw Error(
      'Baseline control is not repeatable at the unchanged threshold.',
    );
  if (rows.some((row) => row.beforeLimiterPeak > 0.000002))
    throw Error('Baseline pre-limiter voices changed; investigate before handoff.');
}
