import {heldFootItem} from './onfoot-weapons.js';
import {helpBindingName, promptControlOptions} from './controls-help.js';
import {configuredControllerKind} from './input-contexts.js';
import {yardHomeScreen} from './screen-yard-home.js';

const sentenceStart = text => text && text[0].toUpperCase() + text.slice(1);

function lessonPrompt(course, options) {
  let missing;
  const name = (context, action, use, gesture, motion) => {
    const text = helpBindingName(context, [action], {...options, form: 'sentence', gesture, motion});
    if (!text && use) missing ??= use;
    return text;
  };
  const car = (action, use, gesture) => name('car', action, use, gesture);
  const drive = () => car('throttle', 'accelerating');
  const right = () => car('steerRight', 'turning right');
  const brake = () => car('brake', 'braking');
  const pause = () => car('pause', 'pausing');
  const crossbow = () => car('weapon:crossbow', 'firing the third weapon');
  const starting = (action, rest) => `${sentenceStart(action)} ${rest}.`;
  const foot = (action, use, gesture, motion) => name('foot', action, use, gesture, motion);
  const heli = (action, use, gesture) => name('heli', action, use, gesture);
  const slider = helpBindingName('heli', ['liftPosition'], {...options, form: 'sentence'});
  const lift = () => slider ? slider + ' forward from the middle' : heli('liftUp', 'climbing', 'hold');
  const down = () => slider ? slider + ' back from the middle' : heli('liftDown', 'descending', 'hold');
  const tilt = () => heli('pitchForward', 'tilting forward');
  const walk = () => foot('forward', 'walking forward');
  const takeLauncher = () => {
    const weapons = course.state.footWeapons;
    if (heldFootItem(course.state)?.id === 'rpg') return '';
    if (weapons.belt?.choice && weapons.belt.choice !== 'rpg') {
      const cycle = foot('belt:next') || foot('belt:previous', 'choosing a weapon from the belt');
      return starting(cycle, 'until you take out the rocket launcher');
    }
    return starting(foot('belt:draw', 'taking a weapon from the belt'), 'to take out the rocket launcher');
  };
  const liftOffIfNeeded = () => `If the helicopter is on the ground, ${lift()} to lift off.`;

  let text;
  switch (course.stepId) {
    case 'accelerate': text = starting(drive(), 'to speed up'); break;
    case 'brake': {
      const release = car('throttle', null, 'release');
      text = release ? starting(release, `and ${brake()} to slow the car until it stops`) :
        starting(brake(), 'to slow the car until it stops');
      break;
    }
    case 'first-bend':
      text = starting(drive(), `to get moving, then ${right()} to follow the first bend where the road curves right`);
      break;
    case 'second-bend':
      text = starting(drive(), `to get moving, then ${right()} to stay on the road through this sharper right turn`);
      break;
    case 'shift-up':
      text = 'A low gear pulls hard from a stop. A high gear lets the car go fast. ' +
        starting(car('shift-up', 'shifting up'), 'to go up a gear');
      break;
    case 'shift-down': text = starting(car('shift-down', 'shifting down'), 'to go back down a gear'); break;
    case 'boost':
      text = starting(drive(), `to get moving, then ${car('boost', 'boosting')} for a short burst of extra speed called boost`);
      break;
    case 'camera': text = starting(car('camera-cycle', 'changing the camera'), 'to change where you see the car from'); break;
    case 'pause':
      text = course.openedOverlay === 'pause' && course.state.paused ?
        'The game is paused. ' + starting(pause(), 'again to return to the car') :
        starting(pause(), 'to pause the game, then use the same control again to return to the car');
      break;
    case 'help':
      text = 'The controls card lists every control. ' +
        starting(car('help', 'opening the controls card'), 'to open it, then use the same control again to close it');
      break;
    case 'ramp':
      text = starting(drive(), 'to drive up the ramp, a slope that launches the car into the air'); break;
    case 'air-turn':
      text = starting(right(), 'to turn the car right while it is in the air') + ` If you land first, ${drive()} to drive up the ramp again.`;
      break;
    case 'leave-car': {
      const stop = car('brake', null);
      const leave = car('interact', 'leaving the car', 'hold');
      text = stop ? starting(stop, `to stop if you are moving, then ${leave} to step out`) :
        starting(leave, 'to step out of the car');
      break;
    }
    case 'enter-car':
      if (!course.state.onFoot) return {skip: 'You are already in the car.'};
      text = starting(car('interact', 'leaving the car', 'release'),
        `while you are near the car, then ${name('foot', 'enter-car', 'getting into the car', 'hold')} to get back in`);
      break;
    case 'open-yard':
      text = starting(pause(), `and choose Open the yard, then ${name('menu', 'menu-confirm', 'confirming')} to open it`) +
        ' The yard is where you prepare your car between events.';
      break;
    case 'close-yard':
      if (!course.yardOpen) return {skip: 'The yard is already closed.'};
      text = starting(name('menu', 'menu-back', 'going back'), 'or choose Close the yard to return to the car');
      break;
    case 'foot-walk': {
      const move = walk();
      text = starting(move, /accelerator|stick/.test(move) ? 'gently to walk forward' : 'to walk forward');
      break;
    }
    case 'foot-sprint': {
      const sprint = foot('sprint', 'sprinting', options.device ? undefined : 'hold');
      text = starting(sprint, sprint.includes('accelerator') ? 'to run as fast as you can' :
        `while you ${walk()} to run as fast as you can`);
      break;
    }
    case 'foot-turn':
      text = starting(options.device ? foot('lookX', 'turning right', undefined, 'right') :
        foot('turnRight', 'turning right'), 'to turn right'); break;
    case 'look-up':
      text = (options.device ? '' : 'Click the picture once so the mouse can turn the view. ') +
        starting(foot('lookY', 'looking up', undefined, 'up'), 'to look up');
      break;
    case 'look-down': text = starting(foot('lookY', 'looking down', undefined, 'down'), 'to look down'); break;
    case 'sidestep': text = starting(foot('right', 'stepping sideways'), 'to step right without turning'); break;
    case 'foot-jump': text = starting(foot('jump', 'jumping'), 'to jump'); break;
    case 'use-crate':
      text = `Go up to the supply box, then ${foot('use', 'using things')} to take the rockets inside.`; break;
    case 'belt-draw':
      text = 'Your belt holds tools and weapons. ' +
        starting(foot('belt:draw', 'taking a weapon from the belt'), 'to take out the rocket launcher'); break;
    case 'foot-aim':
      text = takeLauncher() ||
        starting(foot('aim', 'aiming', 'hold'), 'to aim at the target car ahead until the launcher finds it');
      break;
    case 'foot-fire':
      text = takeLauncher() || `Keep the target in front of you, then ${foot('fire', 'firing')} to fire a rocket and hit it.`;
      break;
    case 'belt-stow':
      text = starting(foot('belt:draw', 'putting a weapon away'), 'again to put the rocket launcher back on the belt'); break;
    case 'foot-enter':
      text = `Stand beside the parked car and ${foot('enter-car', 'getting into the car', 'hold')} to climb in.`; break;
    case 'heli-liftoff':
      text = starting(lift(), 'to lift off and climb to about three metres above the pad') +
        (slider ? ' Move the slider back to the middle to hold your height.' :
          ' Let go when you reach that height and hold steady for five seconds.');
      break;
    case 'heli-hover':
      text = 'To hover is to stay in the same place in the air. ' +
        starting(lift(), 'to climb, then stay inside the circle and between two and five metres above the pad for ten seconds');
      break;
    case 'heli-landing':
      text = starting(lift(), `to climb at least two metres, then ${down()} gently to come down on the pad`); break;
    case 'heli-tilt':
      text = `${liftOffIfNeeded()} Then ${tilt()} to tip the helicopter forward in the air.`; break;
    case 'heli-yaw':
      text = `${liftOffIfNeeded()} Then ${heli('yawRight', 'turning the nose right')} to turn the nose to the right.`;
      break;
    case 'heli-carry': {
      const hook = heli('heli-hook', 'using the hook');
      text = starting(lift(), `to lift off, then ${tilt()} to fly over the crate`) +
        ` ${starting(hook, 'to hook it')} Fly to the marked circle and ${down()} until the crate rests inside it.` +
        ` ${starting(hook, 'again to let it go')}`;
      break;
    }
    case 'heli-pour':
      text = 'The water bucket is ready below you. ' +
        starting(heli('pour', 'pouring water', 'hold'), 'to pour water from the bucket');
      break;
    case 'heli-autopilot':
      text = 'Autopilot can fly the helicopter for you. ' +
        starting(heli('heli-autopilot', 'turning on autopilot'), 'to turn it on'); break;
    case 'heli-view':
      text = starting(heli('heli-camera', 'changing the camera'), 'to change where you see the helicopter from'); break;
    case 'wreck':
      text = 'Your car is parked for this course. The crossbow on the front of the car shoots short arrows. ' +
        starting(crossbow(), 'to fire the weapon in the third place and hit the wreck, the broken car ahead');
      break;
    case 'rear-weapon':
      text = 'This car has an oil slick in the second place. ' +
        starting(car('weapon:bomb', 'firing the second weapon'), 'to spill slippery oil behind the car');
      break;
    case 'star-shield':
      text = 'Each weapon has its own control. You can fire any of them without switching weapons. ' +
        starting(car('weapon:star', 'firing the fourth weapon'),
          'to use the Star Shield in the fourth place and protect the car from damage for a short time');
      break;
    case 'moving-target': text = starting(crossbow(), 'to fire the crossbow and hit the moving car'); break;
    default: text = 'You finished the course. You can return to the course list and choose another one.';
  }
  return {text, missing};
}

export function controlCourseScreen(app) {
  const course = app.controlCourse;
  if (!course) return null;
  const options = promptControlOptions(app);
  const prompt = lessonPrompt(course, options);
  let skip = prompt.skip;
  if (prompt.missing) {
    const bound = options.controllers?.find(({pad}) => pad === options.device);
    const kind = options.device && configuredControllerKind(options.device, bound?.bindings);
    const set = kind === 'gamepad' ? 'gamepad' : kind || (options.device ? 'controller' : 'keyboard');
    skip = `This ${set} has no control for ${prompt.missing} yet. You can set one up in Controller setup.`;
  }
  const confirm = skip && helpBindingName('menu', ['menu-confirm'], {...options, form: 'sentence'});
  const text = skip ? skip + (confirm ? ` ${sentenceStart(confirm)} to pass this step.` : ' Choose Continue to pass this step.') : prompt.text;
  const showModal = !app.controlsHelpOpen && (course.complete || course.state.paused);
  const buttons = [];
  if (showModal && !course.yardOpen) {
    if (skip) buttons.push({label: 'Continue', action: 'control-course-skip'});
    if (!course.complete) {
      buttons.push({label: course.flight ? 'Return to the helicopter' : 'Return to practice', action: 'resume'});
      if (course.flight) buttons.push({label: 'Restart the course', action: 'restart'});
    }
    if (course.stepId === 'open-yard' && !skip) buttons.push({label: 'Open the yard', action: 'control-course-yard-open'});
    buttons.push({label: 'Return to the course list', action: 'control-course-setup'});
  }
  const preferred = skip ? 'control-course-skip' :
    course.stepId === 'open-yard' ? 'control-course-yard-open' : buttons[0]?.action;
  return {text, skip: !!skip, showModal, buttons, preferred, yardOpen: course.yardOpen,
    heading: course.complete ? 'Course complete' : 'Course paused'};
}

export function controlCourseModal(screen) {
  if (!screen?.showModal) return '';
  if (screen.yardOpen) return yardHomeScreen({practice: true});
  return `<section class="result-panel" role="dialog" aria-modal="true" aria-labelledby="control-course-title">
    <h2 id="control-course-title">${screen.heading}</h2>
    <div class="result-actions">
      ${screen.buttons.map(({label, action}) => `<button class="${action === screen.preferred ? 'start-button' : 'secondary-button'}"
        type="button" data-action="${action}">${label}</button>`).join('')}
    </div>
  </section>`;
}

export function runControlCourseAction(app, action, {renderMenu, showCourses} = {}) {
  const course = app.controlCourse;
  if (!course) return false;
  if (action === 'control-course-yard-open') return course.openYard();
  if (action === 'control-course-yard-close') return app.closeControlCourseYard();
  if (action === 'control-course-skip') return controlCourseScreen(app).skip && course.skipStep();
  if (action !== 'control-course-setup') return false;

  const device = app.activePromptDevice ?? course.practiceDevice;
  const {controlCourseId, complete} = course;
  if (!app.endControlCourse()) return false;
  renderMenu?.(app.duel.state);
  showCourses?.({id: controlCourseId, device, complete});
  return true;
}

export function controlCourseMenuScope(screen, root, {back, closeYard} = {}) {
  if (!screen || !root || root.hidden) return null;
  return {root, preferred: screen.yardOpen ? '[data-action="control-course-yard-close"]' :
    `[data-action="${screen.preferred}"]`, back: screen.yardOpen ? closeYard : back};
}
