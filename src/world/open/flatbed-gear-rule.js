// FLATBED-SPEED-AND-GEARS (docs/board/cards/FLATBED-SPEED-AND-GEARS.md, "Claude answers"): Odessa fits Tin Town's flatbed one
// more gear at a time, up to 9, at her forge shed. The flatbed must stand in the shed's bay; the next gear is offered when the
// player speaks to her, at its price in scrap and her rate by Tin Town's word (src/world/open/service-rule.js). A fitted gear
// is a ledger mark (`flatbed-gear-6` to `flatbed-gear-9`), as Bess's plating is, so it needs no new save field.
// Pure: no DOM, no Three.js, nothing from src/app.js.
import {flatbedGearsFromMarks, workVehicleDefinition} from '../../vehicles/work-vehicles.js';

// Scrap for each gear, before Odessa's rate: about what a weapon's three upgrades cost, 1,400 in all.
export const FLATBED_GEAR_PRICES = Object.freeze({6: 150, 7: 250, 8: 400, 9: 600});
export const GEAR_WORDS = Object.freeze({6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth'});
export const GEAR_SERVICE = Object.freeze({id: 'gears', by: 'odessa', needs: {fact: 'word', of: 'tin-town', atLeast: 'Wary'}});

/** The gear Odessa would fit next: a number from 6 to 9 while the car is the flatbed and its box has room, else null. */
export function nextFlatbedGear(world, view) {
  if (view?.car?.workVehicle !== 'flatbed') return null;
  const gears = flatbedGearsFromMarks(world?.ledger?.marks);
  return gears < workVehicleDefinition('flatbed').gearbox.mostGears ? gears + 1 : null;
}
