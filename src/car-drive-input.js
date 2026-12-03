import {heldInput} from './input-contexts.js';
import {keyboardSteeringDirection} from './keyboard-steering.js';

// Combine the keyboard ramps with the controller values before they reach Duel.
export function readCarDrive(duel, keys, pad, context, dt, {arena, steering, throttle, homeDigger}) {
  const st = duel.state;
  const tyreKeyboard = st.tyreSlipRules === true && !st.airborne && st.speedMph >= 0
    ? {tyreSlip: true, car: duel.car, grip: duel.car.grip,
      traction: duel._drivingSurface(st.s, st.lateral).traction, course: duel.course}
    : undefined;
  const keyboardSteer = steering.update(keyboardSteeringDirection(keys), dt, st.speedMph, tyreKeyboard);
  const pressedThrottle = heldInput(context, 'throttle', keys);
  const keyboardThrottle = arena ? (pressedThrottle ? 1 : 0) : throttle.update(pressedThrottle, dt);
  return {
    throttle: pressedThrottle ? keyboardThrottle : pad.throttle,
    brake: heldInput(context, 'brake', keys) ? 1 : pad.brake,
    steer: keyboardSteer || pad.steer,
    boost: heldInput(context, 'boost', keys) || pad.boost,
    interact: !!(heldInput(context, 'interact', keys) || pad.interact),
    ...(homeDigger
      ? {homeDiggerKeys: Object.fromEntries(['KeyI', 'KeyK', 'KeyJ', 'KeyL', 'KeyE', 'KeyG'].map(key => [key, !!keys[key]]))}
      : {}),
  };
}
