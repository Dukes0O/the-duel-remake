import {registerTownSystem} from '../../../machines/work/town-sim.js';

registerTownSystem('calendar',0,1,({town,calendar})=>{town.calendar=calendar;});
