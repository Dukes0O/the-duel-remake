// DAY-4-ARRIVAL-AND-GATE: the ships road's riders. Kept apart from the step so that the arena can read them without the road's code.
// DAY-4-ARRIVAL-AND-GATE: the riders' call, said once for each group when its first rider charges. Plain full sentences.
export const DAY_4_RIDER_CALLS = Object.freeze(['Auntie Solder: There are Ash riders on the ridge, so keep moving.',
  'Auntie Solder: There are more Ash riders on the salt road, so keep moving.']);
// The surround: a car that has been slow (under 8 km/h) for 2 s with two riders awake within 60 m is closed in on by both of them
// together, which the step reads as the surround (both within 22 m for 3.5 s). A car that moves is rammed in turns as before.
export const DAY_4_SURROUND = Object.freeze({slowKmh: 8, slowSeconds: 2, awakeMetres: 60, boxMetres: 22, holdMetres: 9});
