// The limits a person's body and movements must keep (Kyle, 8 December 2026: a person is built and judged whole, before
// any detail). Kyle saw Marigold with arms like plain tubes and no hands, and the player carrying a crate through Ratchet
// with knees that bent the wrong way. Every check we had passed both, because each looked at seams, stretched edges and
// the face. docs/ART_LINE.md, "A person, whole, before any detail", says how the two checks that read this table run:
// tools/test-people-whole.mjs (the body standing still) and the movement checks (tools/test-crew-motion.mjs and
// tools/test-people-motion.mjs).
//
// Lengths are shares of the person's standing height H, measured on the body as it stands (crown to sole, a hat or a
// hood included), between the rig's own joints. The ranges were set on 8 December 2026 by measuring every body built
// the chosen way (`people/`, `crew/` and the Ash men's files) with tools/test-people-whole.mjs, and widened a little
// past them. A body table measures a straight, bare body between bony landmarks; a rig measures between joint centres
// with its fingers resting curled and its hands often in gloves, so its arm reads about a tenth shorter than a table's
// (JOINT_CENTRE_ARM) and its hand anywhere from a fist to a long glove. A child's head, arm, foot and leg come from the
// child's row in tools/blender/child_proportions.py instead, within CHILD_SPREAD of each value.
//
// Girth and the taper of a limb were tried on 8 December and left out: through a coat sleeve, a long coat's skirt or a
// separate clothing shell the cut swung from a tenth to half of H on bodies that are fine, so it could not tell a tube
// from a sleeve. A tube arm is caught by its end instead (HAND_PIECES) and by the arm's length.

export const ADULT_BODY = Object.freeze({
  head: [0.115, 0.17],           // crown to chin; the rebuilt bodies measure 0.128 to 0.164
  shoulders: [0.15, 0.31],       // between the shoulder joints; 0.158 (Rell) to 0.304 (the Ash thrower's armour)
  arm: [0.355, 0.45],            // shoulder joint to elbow to wrist to the farthest fingertip; 0.366 to 0.426
  hand: [0.06, 0.15],            // wrist joint to the farthest fingertip, straight; 0.064 (a fist) to 0.141 (a glove)
  foot: [0.128, 0.20],           // heel to toe along the ground; 0.131 to 0.199 (boots). The old shared figures: 0.091 to 0.127
  leg: [0.46, 0.56],             // hip joint to the floor; 0.484 to 0.543
});
export const JOINT_CENTRE_ARM = 0.9;
export const CHILD_SPREAD = 0.15;

// A hand has a palm, a thumb and fingers. Cut across the hand at five places from half way to nine tenths of the way
// from the wrist to the farthest fingertip, and at one of them the cut must cross at least this many separate pieces.
// A tube's end, a mitten or a box crosses one. Every rebuilt bare hand crosses 3 to 6; a gloved crew hand resting in a
// grip crosses 2 or more, its thumb apart from its fingers. Every old shared figure crosses 1.
export const HAND_PIECES = 2;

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
