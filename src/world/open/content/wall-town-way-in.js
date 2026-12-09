// Local metres from Ratchet's origin. The gap is at the hut (positive-z) end, measured between the middles of the latch
// post and the hut post. 1.2 since RATCHET-WALKS-OUTLINES, so that the gap between the posts' steel bands is the metre the
// story gives it: at 1 the bands left 0.81 m clear, and trader 1, 0.87 m across the shoulders, stood outside all day.
export const TOWN_GATE_GAP = 1.2;

// Follow the sunken approach until it reaches the Gate Yard floor. A straight
// line between guards crosses the rock shoulder. The last turn meets the ramp.
export const TOWN_MARKET_TRACK = [
  [-45, 32.3], [-39, 29.8], [-29, 29], [-21, 28.7], [-15, 26.5],
  [-9, 21], [-4.5, 15.5], [0, 9], [3, 5.3], [7, 1.9],
  [10, -4.2], [10.9, -10.2], [11.15, -13.2], [13.7, -15], [17.5, -16], [26, -16],
];
