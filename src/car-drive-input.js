import {actionAmount, keyboardSteeringDirection, readHomeDiggerActions} from './input-contexts.js';

// Combine the keyboard ramps with the controller values before they reach Duel.
export function readCarDrive(duel, keys, pad, context, dt, {arena, steering, throttle, homeDigger}) {
  const st = duel.state;
  const tyreKeyboard = st.tyreSlipRules === true && !st.airborne && st.speedMph >= 0
    ? {tyreSlip: true, car: duel.car, grip: duel.car.grip,
      traction: duel._drivingSurface(st.s, st.lateral).traction, course: duel.course}
    : undefined;
  const keyboard = {keys};
  const amount = name => actionAmount(context, name, keyboard);
  const keyboardSteer = steering.update(keyboardSteeringDirection(keys, context), dt, st.speedMph, tyreKeyboard);
  const pressedThrottle = amount('throttle');
  const keyboardThrottle = arena ? pressedThrottle : throttle.update(pressedThrottle, dt);
  return {
    throttle: pressedThrottle ? keyboardThrottle : pad.throttle,
    brake: amount('brake') || pad.brake,
    steer: keyboardSteer || pad.steer,
    boost: amount('boost') > 0 || pad.boost,
    interact: amount('interact') > 0 || !!pad.interact,
    ...(homeDigger ? {homeDiggerActions: readHomeDiggerActions(context, keyboard)} : {}),
  };
}
