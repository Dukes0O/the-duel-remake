import {registerTownSystem} from '../machines/work/town-sim.js';
import {settleIgnoredReports} from '../machines/work/town-reports.js';

registerTownSystem('town-events', 80, 24, ({town}) => settleIgnoredReports(town));
