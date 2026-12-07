// Every person of the open land, from one file for each card, so that cards built at the same time do not edit the
// same table. Checked as it is loaded.
import {checkPerson, requireSound} from '../check-tables.js';
import {TOWN_PEOPLE} from './people-town.js';
import {FORGE_PEOPLE} from './people-forge.js';
import {DRY_PUMP_PEOPLE} from './dry-pump-places.js';
import {TOLL_PEOPLE} from './mall-road-toll-places.js';
import {SITES_PEOPLE} from './people-sites.js';
import {HANGAR_PEOPLE} from './the-hangar-places.js';
import {DOG_PEOPLE} from './dog-came-back-places.js';
import {LIGHTS_PEOPLE} from './lights-on-the-whites-places.js';

export const DRY_PUMP_CAST = Object.freeze(requireSound(DRY_PUMP_PEOPLE, checkPerson, 'Dry Pump people'));

export const PEOPLE = Object.freeze(requireSound([...TOWN_PEOPLE, ...FORGE_PEOPLE, ...SITES_PEOPLE], checkPerson, 'The people of the open land'));

export const LIGHTS_CAST = Object.freeze(requireSound(LIGHTS_PEOPLE, checkPerson, 'Lights on the Whites people'));
export const TOLL_CAST = Object.freeze(requireSound(TOLL_PEOPLE, checkPerson, 'Mall Road Toll people'));

export const HANGAR_CAST = Object.freeze(requireSound(HANGAR_PEOPLE, checkPerson, 'Hangar people'));
export const DOG_CAST = Object.freeze(requireSound(DOG_PEOPLE, checkPerson, 'The dog that came back people'));
