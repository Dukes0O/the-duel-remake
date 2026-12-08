// The limits a person's body and movements must keep (Kyle, 8 December 2026: a person is built and judged whole, before
// any detail). Kyle saw Marigold with arms like plain tubes and no hands, and the player carrying a crate through Ratchet
// with knees that bent the wrong way. Every check we had passed both, because each looked at seams, stretched edges and
// the face. docs/ART_LINE.md, "A person, whole, before any detail", says how the two checks that read this table run:
// tools/test-people-whole.mjs (the body standing still) and the movement checks (tools/test-crew-motion.mjs and
// tools/test-people-motion.mjs).
//
// Lengths are shares of the person's standing height H, measured on the body as it stands (crown to sole). The adult
// ranges are rounded from ordinary adult body tables (segment lengths after Drillis and Contini; girths from adult
// survey ranges) and widened to take every adult build the cast list writes (slight to wide). A child's rows come from
// tools/blender/child_proportions.py for the child's age instead. A girth is the distance round the limb at the named
// place, measured on the largest closed loop of a cut across the limb.

export const ADULT_BODY = Object.freeze({
  head: [0.115, 0.155],          // crown to chin
  shoulders: [0.21, 0.31],       // across the outside of the upper arms at the shoulder joints
  arm: [0.40, 0.48],             // shoulder joint to the tip of the longest finger, arm straight
  hand: [0.09, 0.125],           // wrist joint to the tip of the longest finger
  foot: [0.13, 0.165],           // heel to toe
  leg: [0.44, 0.54],             // hip joint to the floor
  upperArmGirth: [0.13, 0.24],   // half way from shoulder to elbow (a sleeve counts, a cape does not)
  wristGirth: [0.075, 0.13],
  thighGirth: [0.24, 0.42],      // half way from hip to knee
  ankleGirth: [0.11, 0.18],
});

// A limb is not a tube: it is thicker near the body than at its end.
export const TAPER = Object.freeze({
  upperArmToWrist: 1.15,         // the upper arm's girth is at least this many times the wrist's
  thighToAnkle: 1.4,
});

// A hand has a palm, a thumb and fingers. Cut across the hand two thirds of the way from the wrist to the fingertips,
// and the cut must cross at least this many separate pieces (fingers, or fingers and thumb). A tube's end, a mitten
// or a box crosses one. A glove counts when its fingers are modelled.
export const HAND_PIECES = 3;

// The joints, as a person's body allows them, in degrees. They are measured from the joint positions in the world,
// never from the numbers a rig stores, because two rigs can store the same bend with opposite signs (the crew rig did,
// and its knees bent like elbows). A knee's bend is the angle between the thigh and the shin, positive when the knee
// lies in front of the line from hip to ankle, as every knee does when it bends. An elbow's bend is positive when the
// hand comes forward of the line of the upper arm. A hip's swing is the thigh's angle from straight down, forward
// positive, in the plane the person faces along. An ankle's bend is positive when the toes point down.
export const JOINTS = Object.freeze({
  knee: [-5, 145],
  elbow: [-5, 150],
  hipSwing: [-30, 125],          // 125 forward for a deep crouch or a high seat; 30 back at the end of a running stride
  ankle: [-30, 50],
});

// How a person moves over the ground. H is the standing height.
export const GAIT = Object.freeze({
  // A foot that carries the weight (its sole within 2 cm of the ground and the other foot in the air or lighter) may move
  // over the ground by at most this much in metres before it lifts again.
  plantedSlide: 0.03,
  // One stride is one foot's heel strike to the same foot's next. At a walk (up to 2 m/s) it is this share of H; at a run
  // the share is wider. The body's gait follows how fast the person actually moves, never the clock: a clip that plays
  // at its own rate while the person moves at another slides the feet.
  walkStride: [0.65, 0.95],
  runStride: [0.9, 2.1],
  walkSpeedLimit: 2.0,           // metres a second; faster than this a person runs
  // A foot never crosses the other foot's line by more than this, in metres, seen from behind.
  crossing: 0.04,
});

// A carried thing (a crate, a lamp, a sack, the brand, the valve) is held: each hand that holds it stays within this many
// metres of its grip on every frame, and the thing never passes through the body.
export const CARRY_GRIP = 0.03;
