import {MPH_TO_KMH} from '../scablands-ground-rules.js';

export const NIGHT_1_RIDER_WARNING_SECONDS = 2;

// ASH-RIDERS-CLIMB-OUT: where a rider's crew sit, measured from the drawn models, in the vehicle's own metres: each seat's
// place across the vehicle (+ toward the right-hand door, where the drawn wheel is), how far ahead of its centre, the
// hips above the ground, and how far out the hips are when he reaches the sill and once he stands beside the vehicle.
// Every car is drawn from the Dusthawk's seats (0.36 m each side, body 0.95 m wide each side at the doors). With
// `ash-vehicles` on, the buggy has one middle seat in a tub 0.49 m wide each side, and the scout bike one saddle.
const CAR_SEATS = Object.freeze({seats: Object.freeze([-.36, .36]), ahead: .03, hips: .84, sill: .75, stand: 1.3});
const CREW_SEATS = Object.freeze({
  car: CAR_SEATS,
  'ash-raider-buggy': Object.freeze({seats: Object.freeze([0]), ahead: -.39, hips: .68, sill: .45, stand: .95}),
  'ash-scout-bike': Object.freeze({seats: Object.freeze([0]), ahead: -.35, hips: .87, sill: .3, stand: .7}),
});

export const RIDER_RULE = Object.freeze({
  wash: Object.freeze({
    bankOffset: 250, scatter: 9, homeScale: 3, roadblockScatter: 1.5, approachMph: 22,
    starts: [[-20,203], [102,216], [-126,181], [-160,-175], [170,-170], [32,-217]],
    roadblock: [[0,16], [0,-15], [-8,2], [8,1], [5,19], [-6,-18]],
  }),
  // Six wrecked cars fit the existing twelve-person foot-figure rig.
  maximumField: 6, crewPerCar: CAR_SEATS.seats.length, crewSeats: CREW_SEATS, crewRunMetres: 48, crewMps: 5.7,
  // ASH-RIDERS-CLIMB-OUT: the way out of a wreck. The first man sits for crewSitSec, turns to his door and slides to the
  // sill (crewTurnSec), then stands up out of it and steps down (crewStandSec), his hips rising to crewStandHips; his mate
  // starts crewNextSec after him. A man whose door is shut crosses the cabin (crewCrossSec) once his mate is out. Out,
  // he walks crewWalkMetres clear at crewWalkMps, then runs, passing crewRoundMetres beyond his car's end if the run
  // would cross it.
  crewSitSec: .35, crewTurnSec: .35, crewStandSec: .5, crewNextSec: .25, crewCrossSec: .45, crewStandHips: .92,
  crewWalkMps: 1.6, crewWalkMetres: 1.2, crewRoundMetres: .6,
  retreatFraction: .25, retreatMph: 39, homeRadius: 7, aftermathSec: 3,
  // NIGHT-2-TRY-FIXES: a rider still within its fight's getaway distance of the player drives on away in legs of this length.
  getawayLegMetres: 40,
  // LONG-HAUL-ESCORT-STAKES: where a shadowing Rat keeps while the escorted cart is guarded, behind it and to one side.
  shadowBack: 40, shadowSide: 30,
  // STORY-NIGHT-2-FLOW: the siege circle, the box a bailing man is kept out of round the player's car, and the run he gives up.
  circleMph: 20, circleLeadRadians: .45, crewClearHalfWidth: 1.45, crewClearHalfLength: 2.85, crewStuckSec: 4,
  crewProgressMetres: .5,

  minimumBoxRiders: 5, verticalReach: 2.5, boxMph: 10 / MPH_TO_KMH, boxSeconds: 3,
  boxRange: 8, bumperLength: 7.5, bumperHalfWidth: 2.1, boxStopMetres: 9,
  boxHalfWidth: 2.9, boxHalfLength: 5.2, boxInterceptSec: 1.2, boxPaceMph: 65,
  boxChaseGain: 2.5, boxBrakeGain: 2, boxLook: 12, boxJoinMetres: 48,
  boxBrakeMphSec: 84, boxFifthOffset: 4, axisShare: .6,

  probeMetres: 8, probeRadius: 1.25, swerveRadians: .95, swerveMph: 22,
  openingTellMetres: 74, openingTellSec: 1.1, openingTellMph: 26, openingAlignRadians: .65,
  openingBrakeMetres: 26, openingBrakeGain: 1.5, openingChargeSec: 3.2, turnRadians: .75, turnMph: 32,
  openingSafeSec: 6, openingAvoidMph: 34, openingAvoidLook: 45, openingAvoidTurn: 1.25,
  ashRange: 46, ashFlightSec: .75, ashRadius: 5, ashLifetime: 2, ashCooldownSec: 3,
  difficulty: Object.freeze({
    easy: Object.freeze({armor: .60, pace: .55, aim: .27, lead: .15, approachMph: 58, openingChargeMph: 53}),
    medium: Object.freeze({armor: .85, pace: .76, aim: .46, lead: .55, approachMph: 64, openingChargeMph: 64}),
    hard: Object.freeze({armor: 1.90, pace: 1, aim: .70, lead: 1, approachMph: 70, openingChargeMph: 75}),
  }),
});

export function stepRiderJob(step, state, view) {
  const fight = view.riderFight;
  if (!fight?.outcome) return {state};
  const result = {type:'riderFight', id:step.id, outcome:fight.outcome, smothered:[...fight.smothered]};
  const complete = fight.elapsed - fight.endedAt >= RIDER_RULE.aftermathSec;
  return {state, events:view.riderFightReported ? [] : [result], complete};
}
