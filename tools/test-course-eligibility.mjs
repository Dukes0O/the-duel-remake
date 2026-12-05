import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createMenuScreen} from '../src/screen-menu.js';
import {App} from '../src/app.js';
import {CARS,COURSE} from '../src/config.js';
import {normalizeRaceSettings} from '../src/race-settings.js';
import {createProfile,normalizeProfile,CAR_PRICES,CPU_REWARDS,isCarUnlocked,bestKey,eventKey,isValidFinish,UPGRADE_TYPES} from '../src/progression.js';
import {getEquippedDriverId} from '../src/drivers.js';
import {driverSkillLabel} from '../src/driver-ui.js';
import {getLeaderboard} from '../src/leaderboard.js';
import {supportsRouteVariants,getRouteVariantForSeed} from '../src/route-variants.js';
import {syncRaceChoiceButtons} from '../src/race-settings-ui.js';
import {COURSE_PRICES,isCourseUnlocked} from '../src/course-access.js';
import {formatSpeed} from '../src/speed-format.js';
import {heliOf} from '../src/heli/heli-save.js';
import {SECRET_IDS} from '../src/heli/map-secrets.js';

let checks=0;
const check=(value,label)=>{assert.ok(value,label);checks++;};
const same=(actual,expected,label)=>{assert.deepEqual(actual,expected,label);checks++;};
const originalStorage=globalThis.localStorage,memory=new Map();
globalThis.localStorage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value))};
const raceEntries=[...COURSE.entries()].filter(([,course])=>!course.bowl);
try{
  const app=new App();
  // Vehicle eligibility is independent of the course-purchase regression suite.
  const allCourses={version:1,unlocked:raceEntries.map(([,course])=>course.id)};
  // The five secret courses open only once found from the air, so this profile has found them too.
  const foundAll={heli:{...heliOf(createProfile()),map:{version:1,seen:[],found:[...SECRET_IDS],table:false}}};
  app.profile.courses=allCourses;app.profile.heli=foundAll.heli;app._saveProfile();
  const bowlIndex=COURSE.findIndex(course=>course.bowl);
  check(bowlIndex>=0 && !app.startCampaign({startStage:bowlIndex}), 'the Bowl opens through Show Night instead of the ordinary race picker');
  check(app.courseAccessMessage.includes('SHOW NIGHT'), 'ordinary Bowl entry points to the show');
  for(const [startStage,event]of raceEntries){
    app.setRaceSettings({startStage,car:'stuttgart_959s'});same(app.getRaceChoices().startStage,startStage,'every course is visible before buying the recommended vehicle');same(app.getRaceChoices().car,'stuttgart_959s','course selection keeps the chosen starter');
    check(app.startCampaign(),'every course accepts an owned starter');same(app.duel.state.car,'stuttgart_959s','physics does not replace the starter');same(app.duel.state.stageIndex,startStage,'entry does not redirect to an easier course');app.returnToMenu();
    const normalized=normalizeRaceSettings({eventId:event.id,car:'titan_monster'},{...createProfile(),courses:allCourses,...foundAll});same(normalized.eventId,event.id,'locked-car settings do not lock their owned course');same(normalized.car,'falcone_f42','locked-car settings cannot grant the recommended car');
    check(app.startCampaign({startStage,car:'titan_monster'}),'locked vehicle request retains the existing safe starter fallback');same(app.duel.state.car,'falcone_f42','no course can bypass vehicle ownership');app.returnToMenu();
  }
  same(app.profile.credits,0,'course entry and countdown cancellation do not change the wallet');same(Object.keys(app.profile.personalBests).length,0,'countdown entry cannot fabricate records');
  same(app.profile.unlockedCars,createProfile().unlockedCars,'no course entry gifts vehicles');
  app.profile.credits=250000;app._saveProfile();for(const car of Object.keys(CAR_PRICES))if(!isCarUnlocked(app.profile,car))check(app.unlockCar(car).ok,'test-only wallet buys every priced car at catalog cost');
  for(const [car,spec]of Object.entries(CARS).filter(([,spec])=>!spec.unlockRequirement))for(const type of Object.keys(UPGRADE_TYPES))for(let level=0;level<3;level++)check(app.purchaseUpgrade(car,type).ok,'test-only wallet maxes the ordinary fleet through the real garage API');
  // 24 medals with 8 gold (any boxes, from any cars) earn the Enzo, the F1 and the Bolide through the real grant, as a save would on load.
  const fullSheet={duel:[1,1,1],grandprix:[1,1,1]};
  const medalProfile=normalizeProfile({...app.profile,medals:{version:1,cars:{falcone_f42:fullSheet,stuttgart_959s:fullSheet,falcone_heritage:fullSheet,aurora_gt:fullSheet}}});
  Object.assign(app.profile,{medals:medalProfile.medals,unlockedCars:medalProfile.unlockedCars,upgrades:medalProfile.upgrades});app._saveProfile();
  // The Falcone Sirena is owned only once the Lab restores it (SIRENA-CAR), so maxing the fleet never earns it.
  // The Nissan Skyline is won only from the Kogane story (SKYLINE-FULL-GAME), so maxing the fleet never earns it either.
  const OWNABLE_CARS=Object.keys(CARS).filter(car=>!CARS[car].workshop&&car!=='falcone_sirena'&&car!=='mcmurtry_speirling'&&car!=='nissan_skyline_gtr_r34');
  check(!isCarUnlocked(app.profile,'falcone_sirena'),'maxing the fleet does not earn the Sirena: only the Lab restores it');
  check(!isCarUnlocked(app.profile,'nissan_skyline_gtr_r34'),'maxing the fleet does not earn the Skyline: only the Kogane story wins it');
  check(OWNABLE_CARS.every(car=>isCarUnlocked(app.profile,car)),'maxing the ordinary fleet earns the completion car, and the medals the Enzo, the F1 and the Bolide, before eligibility checks');
  const bank=app.profile.credits;
  for(const car of OWNABLE_CARS)for(const [startStage,event]of raceEntries){
    app.setRaceSettings({car,startStage,mode:'timetrial'});same(app.getRaceChoices().car,car,'all course changes preserve every owned car');same(app.getRaceChoices().startStage,startStage,'all vehicle changes preserve the course');
    same(new App().getRaceChoices(),app.getRaceChoices(),'per-player setup persists any owned vehicle/course pairing');
    same(app._airOnlyRefused(car,event.id),false,`${car} at ${event.id}: owned cars in this fleet can race anywhere`);
    check(app.startCampaign(),'saved pairing starts');same(app.duel.state.car,car,'raw simulation receives the chosen owned car');same(app.duel.state.stageIndex,startStage,'raw simulation receives the chosen course');
    same(app.duel.state.mode,event.practice||event.stuntTrial||['chase','drift','checkpoint'].includes(event.kind)?'duel':'timetrial','objective-only modes remain enforced without vehicle forcing');
    app.restart();same(app.duel.state.car,car,'restart preserves any chosen vehicle');same(app.duel.state.stageIndex,startStage,'restart preserves the course');app.returnToMenu();
  }
  // The McMurtry still needs to be flown to every course away from its saved position.
  app.profile.unlockedCars=[...app.profile.unlockedCars,'mcmurtry_speirling'];
  app.profile.heli={...app.profile.heli,carsAt:{mcmurtry_speirling:'tremblant-woods'}};app._saveProfile();
  for(const [startStage,event]of raceEntries){
    const refused=event.id!=='tremblant-woods';
    same(app._airOnlyRefused('mcmurtry_speirling',event.id),refused,`McMurtry at ${event.id}: only its saved course permits entry`);
    if(refused){
      check(!app.startCampaign({car:'mcmurtry_speirling',startStage}),`McMurtry is refused at ${event.id}`);
      same(app.courseAccessMessage,`The ${CARS.mcmurtry_speirling.name} travels only by air. Fly it here from the helipad first.`,'the refusal explains how to bring the car');
      same(app.duel.state.status,'menu','a refused start stays on the menu');
    }else{
      check(app.startCampaign({car:'mcmurtry_speirling',startStage}),'McMurtry starts where it was set down');
      same(app.duel.state.car,'mcmurtry_speirling','the race uses the McMurtry');app.returnToMenu();
    }
  }
  // An old helicopter position must not restrict any Jesko mode on any course.
  app.profile={...app.profile,heli:{...foundAll.heli,carsAt:{koenigsegg_jesko:'panorama-ridge'}}};app._saveProfile();
  check(app._switches().enabled('helicopter'),'the helicopter is on for the Jesko regression');
  for(const [startStage,event]of raceEntries)for(const mode of ['duel','timetrial','grandprix','wasteland']){
    check(app.startCampaign({car:'koenigsegg_jesko',startStage,mode}),`Jesko starts ${mode} at ${event.id} without transport`);
    same(app.duel.state.car,'koenigsegg_jesko','no mode substitutes another car');
    same(app.duel.state.stageIndex,startStage,'no mode redirects to its helicopter position');
    app.returnToMenu();
  }
  same(app.profile.heli.carsAt,{koenigsegg_jesko:'panorama-ridge'},'racing preserves the old saved position');
  same(app.profile.credits,bank,'course/vehicle selection and restart cannot spend or gift credits');same(app.profile.history.length,0,'countdown-only eligibility checks create no race settlements');
  for(const [stageIndex,event]of raceEntries)for(const car of OWNABLE_CARS){
    const cpuDifficulty='medium',required=event.checkpointRush?.gatesPerLap*(event.laps||2),result={runId:'eligibility',stageIndex,car,driverId:'club',completed:true,won:true,targetsMet:true,laps:event.laps||2,timeSec:10,cpuDifficulty,
      jumps:event.stuntTrial?.jumps,crushCount:event.stuntTrial?.crushes,driftScore:event.driftTrial?.targets[cpuDifficulty],checkpointsPassed:required,checkpointsRequired:required,checkpointMisses:0};
    same(isValidFinish(result),!event.practice,'every competitive car with complete objective evidence is eligible, while practice has no records');check(!isValidFinish({...result,completed:false}),'open eligibility still rejects incomplete races');
    if(event.stuntTrial||event.driftTrial||event.checkpointRush)check(!isValidFinish({...result,targetsMet:false}),'special objectives are still mandatory for every car');
  }

  // Execute production menu functions with DOM property stubs, not a duplicate
  // course-selection implementation. The real App handles preference writes.
  const source=readFileSync(new URL('../src/screen-menu.js',import.meta.url),'utf8');
  const values={},choices={...app.getRaceChoices()},node=()=>({hidden:false,disabled:false,value:'',checked:false,title:'',innerHTML:'',classList:{toggle(){}},setAttribute(){}});
  const ui=Object.fromEntries(['lighting-mood','scene-select','route-choice','tyre-choice','menu-biome-legend','menu-elevation','entry-reward','event-brief','ghost-control','ghost-hint','ghost-toggle','rival-customization','rival-car','rival-driver','rival-upgrades','car-speed','car-gears','car-character','garage-count','menu-credits','car-select','driver-select','driver-skill-note','cpu-target-label','scene-name','scene-length','menu-route-label','menu-shortcuts','menu-relief','menu-location','route-choice-label','ghost-record-label'].map(id=>[id,node()]));
  ui['scene-select'].options=raceEntries.map(([index,event])=>({value:String(index),disabled:true,textContent:event.name}));
  ui['car-select'].options=Object.keys(CARS).map(value=>({value,textContent:''}));
  const menu=createMenuScreen({app,choices,ui,root:{querySelectorAll:()=>[],querySelector:selector=>selector==='#qualifying-choice'?null:{textContent:'',insertAdjacentHTML(){}},addEventListener(){}},profile:()=>app.profile,text:(id,value)=>{values[id]=String(value);},credits:value=>Math.floor(value||0).toLocaleString(),time:value=>String(value),escapeHTML:value=>String(value),coursePreview:{update:()=>({distanceKm:4,laps:2,biomes:[],map:{gates:[],branches:[]},showElevation:false,reliefMeters:0})}});
  check(typeof menu.updateMenuScene==='function'&&typeof menu.updateMenuCar==='function','production menu exports the actual scene and car presenters');
  for(const car of ['falcone_f42','titan_monster'])for(const [startStage,event]of raceEntries){
    Object.assign(choices,{car,startStage});menu.updateMenuScene();same(choices.car,car,'production course menu never forces a different car');same(choices.startStage,startStage,'production vehicle menu never redirects the course');check(ui['scene-select'].options.every(option=>!option.disabled),'every course option remains available');
    if(event.requiredCar){check(!ui['event-brief'].hidden,'recommendation and objective are visible before Start');check(values['event-brief'].includes('recommended'),'old restriction is described only as a recommendation');}
    if(event.arena&&car!=='titan_monster')check(values['event-brief'].includes('Titan recommended: lighter cars cannot crush wrecks.'),'light-car arena limitation is explicit before Start');
    if(event.stuntTrial)check(values['event-brief'].includes(`crush ${event.stuntTrial.crushes} cars`),'the unchanged stunt target is visible alongside its vehicle limitation');
  }
  // Read the actual practice briefing with a connected wheel, then on keyboard again.
  const practiceStage=COURSE.findIndex(event=>event.practice);
  check(practiceStage>=0,'the practice race has a menu entry');
  Object.assign(choices,{car:'falcone_f42',startStage:practiceStage});
  const wheel={id:'Proof wheel',mapping:'',index:0,connected:true};
  app._controllerFrame=[wheel];
  app.activePromptDevice=wheel;
  const priorSetup=app.controllerSetup;
  app.controllerSetup={bindingsFor:()=>({'car.boost':{kind:'button',index:4}})};
  const practiceDetails='even off-road or in the air. Turn right from the starting area for the 4 km drag strip. ' +
    'Orange markings show the 600 m braking area. No timer or race rewards. Titan recommended: lighter cars cannot crush wrecks.';
  try {
    menu.updateMenuScene();
    same(values['event-brief'], 'Unlimited nitro everywhere: hold wheel button 5, '+practiceDetails,
      'the practice objective uses the wheel name inside a sentence');
    app._controllerFrame=[];
    menu.updateMenuScene();
    same(values['event-brief'], 'Unlimited nitro everywhere: hold SPACE, '+practiceDetails,
      'the practice objective returns to the keyboard wording after disconnect');
  } finally {
    app.activePromptDevice=null;
    app.controllerSetup=priorSetup;
  }
  check(!/choices\.car\s*=\s*(?:stage|COURSE\[[^\]]+\])\.requiredCar/.test(source),'no production menu route still forces the recommended car');
  app.returnToMenu();
}finally{if(originalStorage===undefined)delete globalThis.localStorage;else globalThis.localStorage=originalStorage;}
console.log(`Course eligibility: ${checks} App, ownership, persistence, restart, strict objective and production-menu checks passed across ${Object.keys(CARS).length} cars and ${raceEntries.length} race courses.`);
