import {CONTROLLER_HELP, MENU_BACK, MENU_CONFIRM} from './input-setup.js';

const direction = (name, control, jobs = {}) =>
  ({id: 'menu.menu-' + name, control: control.toLowerCase() + ' ' + name, label: control + ' ' + name,
    prompt: 'Press ' + name + ' on the ' + control.toLowerCase() + '.', jobs});

const helpStep = {id: CONTROLLER_HELP, control: 'help button', label: 'Show controls',
  prompt: 'Press an unused button for the controls card.'};

export const controllerLayout = {
  wheel: [
    {id: 'car.steering', control: 'wheel', signed: true,
      prompt: 'Turn the wheel all the way left, then all the way right.', opposite: 'Now turn the wheel all the way right.',
      jobs: {'machine.driveLeft': -1, 'machine.driveRight': 1, 'ski.turnLeft': -1, 'ski.turnRight': 1}},
    {id: 'car.throttle', control: 'accelerator', travel: 'pedal', prompt: 'Press the pedal all the way down, then let it go.',
      jobs: {'foot.forward': 1, 'foot.sprint': 1, 'machine.driveForward': 1, 'machine.drillFast': 1, 'ski.skate': 1}},
    {id: 'car.brake', control: 'brake pedal', travel: 'pedal', prompt: 'Press the pedal all the way down, then let it go.',
      jobs: {'foot.back': 1, 'machine.driveBack': 1, 'machine.drillReverse': 1, 'ski.skid': 1}},
    {id: 'car.shift-down', control: 'left paddle', paddle: 'left', label: 'Left paddle', prompt: 'Pull the left paddle.',
      jobs: {'menu.menu-previous': 1, 'foot.belt:previous': 1, 'machine.slow': 1}},
    {id: 'car.shift-up', control: 'right paddle', paddle: 'right', label: 'Right paddle', prompt: 'Pull the right paddle.',
      jobs: {'menu.menu-next': 1, 'foot.belt:next': 1, 'machine.machine-switch': 1}},
    direction('up', 'Direction pad', {'car.weapon:ufo': 1, 'machine.slopeUp': 1}),
    direction('right', 'Direction pad', {'car.weapon:bomb': 1, 'machine.machine-mode-toggle': 1}),
    direction('down', 'Direction pad', {'car.weapon:crossbow': 1, 'machine.slopeDown': 1}),
    direction('left', 'Direction pad', {'car.weapon:star': 1, 'machine.interact': 1}),
    {id: 'car.boost', control: 'boost button', prompt: 'Press the wheel button you want for Boost.', jobs: {'machine.work': 1, 'ski.tuck': 1}},
    {id: 'car.interact', control: 'use button', prompt: 'Press the wheel button you want to use things or get in and out of the car.',
      jobs: {'foot.use': 1, 'foot.enter-car': 1, 'machine.unload': 1}},
    {id: 'foot.jump', control: 'jump button', prompt: 'Press the wheel button you want for Jump.', jobs: {'machine.machine-send': 1, 'ski.pop': 1}},
    {id: 'foot.belt:draw', control: 'draw button', prompt: 'Press the wheel button you want to draw or put away what you are holding.',
      jobs: {'machine.machine-home-job': 1, 'machine.machine-lever': 1, 'car.tow-hook': 1}},
    {id: 'car.camera-cycle', control: 'camera button', prompt: 'Press the wheel button you want to change camera.', jobs: {'machine.camera-cycle': 1, 'ski.heli-camera': 1}},
    helpStep,
  ],
  joystick: [
    {id: 'machine.swing', control: 'stick left and right', signed: true,
      prompt: 'Move the stick all the way left, then all the way right.', opposite: 'Now move the stick all the way right.',
      jobs: {'foot.lookX': 1, 'heli.rollLeft': -1, 'heli.rollRight': 1, 'machine.driveLeft': -1, 'machine.driveRight': 1,
        'machine.swingLeft': -1, 'machine.swingRight': 1, 'machine.chuteLeft': -1, 'machine.chuteRight': 1, 'ski.turnLeft': -1, 'ski.turnRight': 1,
        'arcade.left': -1, 'arcade.right': 1}},
    {id: 'machine.boom', control: 'stick forward and back', signed: true,
      prompt: 'Move the stick all the way back, then all the way forward.', opposite: 'Now move the stick all the way forward.',
      jobs: {'foot.lookY': -1, 'heli.pitchForward': 1, 'heli.pitchBack': -1, 'machine.driveForward': 1, 'machine.driveBack': -1,
        'machine.boomUp': 1, 'machine.boomDown': -1, 'machine.drillFast': 1, 'machine.drillReverse': -1, 'ski.skate': 1, 'ski.skid': -1,
        'arcade.up': 1, 'arcade.down': -1}},
    {id: 'machine.arm', control: 'twist', signed: true,
      prompt: 'Twist the stick all the way left, then all the way right.', opposite: 'Now twist the stick all the way right.',
      jobs: {'foot.left': -1, 'foot.right': 1, 'heli.yawLeft': -1, 'heli.yawRight': 1, 'machine.armIn': -1, 'machine.armOut': 1, 'machine.slopeUp': -1, 'machine.slopeDown': 1}},
    {id: 'machine.bucket', control: 'slider', travel: 'slider', prompt: 'Move the slider from one end to the other, then back.',
      jobs: {'heli.liftPosition': 1, 'machine.bucketCurl': -1, 'machine.bucketDump': 1}},
    {id: 'foot.fire', control: 'trigger', label: 'Trigger', prompt: 'Squeeze the trigger.', reuse: MENU_CONFIRM,
      jobs: {'heli.heli-hook': 1, 'heli.pour': 1, 'machine.work': 1, 'machine.machine-send': 1, 'ski.pop': 1, 'arcade.fire': 1}},
    {id: 'foot.aim', control: 'thumb button', thumbButton: true, label: 'Thumb button', prompt: 'Press the thumb button.', reuse: MENU_BACK,
      jobs: {'heli.heli-autopilot': 1, 'machine.unload': 1, 'ski.tuck': 1, 'arcade.use': 1}},
    {id: 'heli.heli-camera', control: 'thumb switch up', thumbSwitch: 'up', label: 'Thumb switch up', prompt: 'Press up on the thumb switch.',
      jobs: {'menu.menu-up': 1, 'machine.camera-cycle': 1}},
    direction('right', 'Thumb switch', {'machine.machine-mode-toggle': 1}),
    direction('down', 'Thumb switch', {'machine.slow': 1, 'machine.interact': 1, 'machine.machine-lever': 1}),
    direction('left', 'Thumb switch', {'machine.machine-switch': 1, 'machine.machine-home-job': 1}),
    {id: 'heli.pause', control: 'pause button on the base', prompt: 'Press a button on the joystick base for Pause.',
      jobs: {'car.pause': 1, 'foot.pause': 1, 'firetruck.pause': 1, 'machine.pause': 1}},
    helpStep,
  ],
};

const jobsByKind = Object.fromEntries(Object.entries(controllerLayout).map(([kind, steps]) =>
  [kind, new Map(steps.flatMap(step => Object.entries(step.jobs ?? {}).map(([job, direction]) => [job, {step, direction}])))]
));

export function layoutJob(kind, id) {
  return jobsByKind[kind]?.get(id);
}

export function unassignedLayoutJobs(steps, available) {
  const all = steps.flatMap(step => [step.id, ...Object.keys(step.jobs ?? {})]);
  return [...new Set(all)].filter(id => !available(id));
}
