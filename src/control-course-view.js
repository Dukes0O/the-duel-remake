import {helpBindingName, promptControlOptions} from './controls-help.js';
import {configuredControllerKind} from './input-contexts.js';
import {yardHomeScreen} from './screen-yard-home.js';

const sentenceStart = text => text && text[0].toUpperCase() + text.slice(1);

function lessonPrompt(course, options) {
  let missing;
  const name = (context, action, use, gesture) => {
    const text = helpBindingName(context, [action], {...options, form: 'sentence', gesture});
    if (!text && use) missing ??= use;
    return text;
  };
  const car = (action, use, gesture) => name('car', action, use, gesture);
  const drive = () => car('throttle', 'accelerator');
  const right = () => car('steerRight', 'right turn control');
  const brake = () => car('brake', 'brake pedal');
  const pause = () => car('pause', 'pause button');
  const crossbow = () => car('weapon:crossbow', 'button for the third weapon');
  const starting = (action, rest) => `${sentenceStart(action)} ${rest}.`;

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
      text = 'A gear changes how fast the car can go at a given engine speed. ' +
        starting(car('shift-up', 'control for shifting up'), 'to go up a gear');
      break;
    case 'shift-down': text = starting(car('shift-down', 'control for shifting down'), 'to go back down a gear'); break;
    case 'boost':
      text = starting(drive(), `to get moving, then ${car('boost', 'boost button')} for a short burst of extra speed called boost`);
      break;
    case 'camera': text = starting(car('camera-cycle', 'button for the camera'), 'to change where you see the car from'); break;
    case 'pause':
      text = course.openedOverlay === 'pause' && course.state.paused ?
        'The game is paused. ' + starting(pause(), 'again to return to the car') :
        starting(pause(), 'to pause the game, then use the same control again to return to the car');
      break;
    case 'help':
      text = 'The controls card lists every control. ' +
        starting(car('help', 'button for the controls card'), 'to open it, then use the same control again to close it');
      break;
    case 'ramp':
      text = starting(drive(), 'to drive up the ramp, a slope that launches the car into the air'); break;
    case 'air-turn':
      text = starting(right(), 'while the car is in the air') + ` If you land first, ${drive()} to drive up the ramp again.`;
      break;
    case 'leave-car': {
      const stop = car('brake', null);
      const leave = car('interact', 'button to leave the car', 'hold');
      text = stop ? starting(stop, `to stop if you are moving, then ${leave} to step out`) :
        starting(leave, 'to step out of the car');
      break;
    }
    case 'enter-car':
      if (!course.state.onFoot) return {skip: 'You are already in the car.'};
      text = starting(car('interact', 'button to leave the car', 'release'),
        `while you are near the car, then ${name('foot', 'enter-car', 'button to get into the car', 'hold')} to get back in`);
      break;
    case 'open-yard':
      text = starting(pause(), `and choose Open the yard, then ${name('menu', 'menu-confirm', 'button to confirm')} to open it`) +
        ' The yard is where you prepare your car between events.';
      break;
    case 'close-yard':
      if (!course.yardOpen) return {skip: 'The yard is already closed.'};
      text = starting(name('menu', 'menu-back', 'Back button'), 'or choose Close the yard to return to the car');
      break;
    case 'wreck':
      text = 'Your car is parked for this course. The crossbow on the front of the car shoots short arrows. ' +
        starting(crossbow(), 'to fire the weapon in the third place and hit the wreck, the broken car ahead');
      break;
    case 'rear-weapon':
      text = 'This car has an oil slick in the second place. ' +
        starting(car('weapon:bomb', 'button for the second weapon'), 'to spill slippery oil behind the car');
      break;
    case 'star-shield':
      text = 'Each weapon has its own control. You can fire any of them without switching weapons. ' +
        starting(car('weapon:star', 'button for the fourth weapon'),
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
    const set = kind === 'gamepad' ? 'gamepad' : kind || 'keyboard';
    skip = `This ${set} has no ${prompt.missing} yet. You can set one up in Controller setup.`;
  }
  const confirm = skip && helpBindingName('menu', ['menu-confirm'], {...options, form: 'sentence'});
  const text = skip ? skip + (confirm ? ` ${sentenceStart(confirm)} to pass this step.` : ' Choose Continue to pass this step.') : prompt.text;
  const showModal = !app.controlsHelpOpen && (course.complete || course.state.paused);
  const buttons = [];
  if (showModal && !course.yardOpen) {
    if (skip) buttons.push({label: 'Continue', action: 'control-course-skip'});
    if (!course.complete) buttons.push({label: 'Return to the car', action: 'resume'});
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
