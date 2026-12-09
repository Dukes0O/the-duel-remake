import {stepCarriedFootFighter} from './foot-fight-rule.js';
import {stepNight5Escape} from './night-5-last-rule.js';
import {stepNight5Action, stepNight5Road} from './night-5-rule.js';
import {stepTownRaid} from './town-raid-rule.js';
import {stepRiderJob} from './rider-rule.js';
import {stepNight1Drive, stepNight1Lamp, stepNight1Hearth} from './night-1-rule.js';
import {stepDay3Kiln, stepDay3Ride, stepDay3Road} from './day-3-rule.js';
import {stepMesaBore} from './day-3-mesa-rule.js';
import {stepDay4Crane, stepDay4Girders, stepDay4Ships} from './day-4-outing.js';
import { stepReach } from './steps/reach.js';
import { stepCarry } from './steps/carry.js';
import { stepChase } from './steps/chase.js';
import { stepEscort } from './steps/escort.js';
import { stepOnFoot } from './steps/onfoot.js';
import { stepHeist } from './steps/heist.js';
import { stepRescue } from './steps/rescue.js';
import { stepDefend } from './steps/defend.js';
import { stepExplore } from './steps/explore.js';
import { stepBoard } from './steps/board.js';
import { stepDrivetrain } from './steps/drivetrain.js';
import { stepRunaway } from './steps/runaway.js';
import { stepDig } from './steps/dig.js';
import { stepTalk } from './steps/talk.js';
import { stepNight2Action } from './steps/night-2-action.js';
import { stepWhistle } from './steps/whistle.js';
import { stepHaul } from './steps/haul.js';
import { stepDouse } from './steps/douse.js';
import {stepDispatch} from './steps/dispatch.js';
import {stepHeliceiling} from './steps/heliceiling.js';
import {stepTow} from './steps/tow.js';
import {stepRepair} from './steps/repair.js';
import {stepFence} from './steps/fence.js';
import {stepClear} from './steps/clear.js';
import {stepHold} from './steps/hold.js';
import { stepLines, stepLineTriggers } from './step-lines.js';
import { stepRoam } from '../open/roam-step.js';
import {stepFarSideDrive} from '../far-side/far-side-visit.js';

const runners = {'mesa-bore': stepMesaBore, 'day-3-road': stepDay3Road, 'day-3-kiln': stepDay3Kiln, 'day-3-ride': stepDay3Ride, 'night-1-hearth': stepNight1Hearth, 'night-1-drive': stepNight1Drive, 'night-1-lamp': stepNight1Lamp, 'night-1-carried': stepCarriedFootFighter, 'night-2-carried': stepCarriedFootFighter,  'rider-fight': stepRiderJob, reach: stepReach, carry: stepCarry, chase: stepChase, escort: stepEscort,
  'day-4-ships': stepDay4Ships, 'day-4-girders': stepDay4Girders, 'day-4-crane': stepDay4Crane,
  'night-5-road': stepNight5Road, 'night-5-escape': stepNight5Escape, 'night-5-action': stepNight5Action,
  'town-raid': stepTownRaid, onfoot: stepOnFoot, heist: stepHeist, rescue: stepRescue, defend: stepDefend, explore: stepExplore,
  board: stepBoard, drivetrain: stepDrivetrain, runaway: stepRunaway, dig: stepDig, whistle: stepWhistle, haul: stepHaul, douse: stepDouse, talk: stepTalk, 'night-2-action': stepNight2Action,
  roam: stepRoam, dispatch:stepDispatch, heliceiling:stepHeliceiling,
  // TOWN-JOBS-2: the town's jobs that are not fights (docs/WASTELAND_TOWN.md section 11).
  tow:stepTow, repair:stepRepair, fence:stepFence, clear:stepClear, hold:stepHold,
  // FAR-REGION: the dev drive to the Far Side (src/world/far-side/far-side-visit.js), behind far-side-open.
  'far-side-drive':stepFarSideDrive };

function clone(value) {
  if (Array.isArray(value)) return value.map(clone);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)]));
  return value;
}

export function createJob(def, seed = 0) {
  if (!def || !Array.isArray(def.steps)) throw new TypeError('A job definition needs a steps array');
  for (const step of def.steps) if (!runners[step?.kind]) throw new TypeError(`Unknown job step: ${step?.kind}`);
  return { id: def.id ?? null, seed, steps: clone(def.steps), stepIndex: 0, stepState: {}, events: [], requests: [],
    done: def.steps.length === 0, failedStep: false, lineId: def.steps[0]?.lineId ?? def.lineId ?? null };
}

export function stepJob(job, view = {}, dt = 0) {
  if (!job || !Array.isArray(job.steps)) throw new TypeError('Invalid job state');
  if (!Number.isFinite(dt) || dt < 0) throw new RangeError('dt must be a non-negative number');
  const result = { ...job, stepState: clone(job.stepState), events: [], requests: [], failedStep: false };
  if (result.done || result.stepIndex >= result.steps.length) { result.done = true; return result; }
  const step = result.steps[result.stepIndex];
  if(!result.stepState.linesStarted&&!result.stepState.lineBlocking&&step.opening?.length) {
    const openingOutcome=runners[step.kind](step,result.stepState,
      {...view,controls:{...(view.controls??{}),throttle:0,brake:0}},0,result.seed);
    const opening=stepLines(step,result.stepState,view,dt,{...openingOutcome,complete:false});
    result.stepState=opening.state??result.stepState;result.requests=opening.requests??[];
    if(result.stepState.lineBlocking)return result;
  }
  if(result.stepState.lineBlocking) {
    const held=stepLines(step,result.stepState,view,dt,{state:result.stepState,complete:false,events:[],requests:[]});
    result.stepState=held.state??result.stepState;result.requests=held.requests??[];
    return result;
  }
  const stepView=result.storyMarks?.lastStopMetres!==undefined&&view.playerStopMetres===undefined
    ?{...view,playerStopMetres:result.storyMarks.lastStopMetres}:view;
  const riderView = step.kind === 'rider-fight'
    ? {...stepView, riderFightReported:result.storyMarks?.riderFightReports?.[result.stepIndex] === true}
    : stepView;
  const outcome = runners[step.kind](step, result.stepState, riderView, dt, result.seed);
  const triggered = stepLineTriggers(step, result.stepState, view, outcome);
  const lined = stepLines(step, result.stepState, view, dt, triggered);
  result.stepState = lined.state ?? result.stepState;
  result.events = lined.events ?? [];
  result.requests = lined.requests ?? [];
  const riderResult=result.events.find(event=>event.type==='riderFight');
  if (riderResult) result.storyMarks={...result.storyMarks,riderFight:riderResult,
    riderFightReports:{...result.storyMarks?.riderFightReports,[result.stepIndex]:true}};
  const stopRequest=result.requests.find(request=>request.type==='stopMark');
  if(stopRequest) {
    const marks={...(result.storyMarks?.stopMarks??{})},previous=marks[stopRequest.id];
    const error=Math.abs(stopRequest.metres);
    if(previous===undefined||error<previous)marks[stopRequest.id]=error;
    result.storyMarks={...(result.storyMarks??{}),stopMarks:marks,lastStopMetres:stopRequest.metres};
  }
  result.lineId = lined.lineId ?? step.lineId ?? result.lineId;
  if (lined.restart) {
    result.stepState = lined.state ?? {};
    result.failedStep = true;
  } else if (lined.complete) {
    const waiting = result.stepState.lineQueue ?? [], showing = result.stepState.lineRemaining ?? 0;
    const choice = lined.events?.find(event => event.type === 'talkChoice');
    // TOWN-JOBS-2: a step's outcome may name the step the job goes on at (`goto`: a stolen truck turns an escort into a chase),
    // and a step may name where the job goes when it ends in the ordinary way (`then`); 'done' ends the job.
    const destination = (choice && step.branches?.[choice.id]) ?? lined.goto ?? step.then;
    if (destination === 'done') result.stepIndex = result.steps.length;
    else if (destination != null) {
      result.stepIndex = result.steps.findIndex(candidate => candidate.id === destination);
      if (result.stepIndex < 0) throw new Error('Unknown talk branch: ' + destination);
    } else result.stepIndex += 1;
    if (choice) result.talkResult = choice;
    const following = result.steps[result.stepIndex];
    if (following?.opening?.length) result.stepState = waiting.length ? { carriedLines: waiting } : {};
    else result.stepState = waiting.length || showing > 0 ? { lineQueue: waiting, lineRemaining: showing } : {};
    result.done = result.stepIndex >= result.steps.length;
    result.lineId = result.steps[result.stepIndex]?.lineId ?? result.lineId;
    if (result.done) result.events = [...result.events, { type: 'done' }];
  }
  return result;
}
