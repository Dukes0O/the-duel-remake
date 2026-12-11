import {isTrue} from './facts.js';
import {FLATBED_GEAR_PRICES} from './flatbed-gear-rule.js';

const rates = {Sworn: .5, Friendly: .75, Strangers: 1, Wary: 1.25};
export function servicePrice(service, word, car) {
  if (word === 'Cold') return null;
  // FLATBED-SPEED-AND-GEARS: a gear's price is its own, at the same rate as a repair (`car.nextGear` is the gear offered).
  const base = service === 'wash' ? 6 : service === 'gears' ? FLATBED_GEAR_PRICES[car.nextGear]
    : Math.max(4, 2 * Math.ceil((car.maxArmour - car.armour) / 10));
  return Math.ceil(base * rates[word]);
}

// Recheck the quote against the current world before issuing any effects.
// OPEN-SHARED debits partially on overdraft; the shed only sells whole services.
export function doService(offer, world) {
  if (!isTrue({fact: 'scrap', atLeast: offer.price}, world))
    return {short: offer.price - world.scrap};
  return {choice: {id: offer.id, effects: [{type: 'scrap', by: -offer.price}]}};
}

export function wrenchLimit(worldJob, maximum) {
  return worldJob?.serviceSheds ? maximum * .6 : maximum;
}
