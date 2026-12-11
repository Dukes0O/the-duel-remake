// How long a stride is, for anyone drawn on foot (PEOPLE-MOTION-STORY): the story and town people
// (src/world/story-people-view.js) and the box stand-in (src/onfoot-figures.js) take their strides from these.
// `leg` is hip to ankle and `height` the standing height, both in metres; `speed` is in metres a second. One stride is
// one foot's landing to the same foot's next.
//
// A walking stride is drawn from the leg: each foot is on the ground for `stance` of a cycle, from `reach` radians of
// leg ahead of the hip to `reach` behind it (the walk PEOPLE-REBUILD-NIGHT-2 set), kept within 0.67 to 0.93 of the
// height (GAIT.walkStride in tools/people-limits.mjs) for a body with unusually short or long legs. `share` is the
// person's own share of that stride (PEOPLE-WALK-NATURAL), taken before the limits so a stride never leaves them.
// A running stride is drawn from the leg and the speed as animals of every size run (Alexander's stride rule: `stride`
// legs times the speed's Froude number to the power `power`), within 0.95 to 2 of the height (GAIT.runStride); a
// running foot is on the ground while the body covers `contact` of the leg over it.
export const WALK_STANCE = .55;
const WALK_REACH = .46;
const RUN = Object.freeze({stride: 2.5, power: .3, contact: .85});
const GRAVITY = 9.81;

export function walkStride(leg, height, share = 1) {
  return Math.min(.93 * height, Math.max(.67 * height, 2 * Math.sin(WALK_REACH) / WALK_STANCE * leg * share));
}

export function runStride(leg, height, speed) {
  const froude = Math.max(.1, speed * speed / (GRAVITY * leg));
  return Math.min(2 * height, Math.max(.95 * height, RUN.stride * leg * Math.pow(froude, RUN.power)));
}

// The share of a running stride a foot spends on the ground.
export function runDuty(leg, stride) {
  return Math.min(.45, Math.max(.2, RUN.contact * leg / stride));
}
