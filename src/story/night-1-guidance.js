// Screen labels and new play guidance. Existing dialogue and letters stay authored in scenes.
export function night1GatePrompt(control) {
  const exit = control ? `hold ${control} to get out` : 'get out';
  return `Stop and ${exit}. Carry the pot to the hearth.`;
}
export const NIGHT_1_GATE_PROMPT = night1GatePrompt('F');
export const NIGHT_1_HEARTH_PROMPT = 'Carry the pot to the hearth.';
export const NIGHT_1_ROAD_HINT = 'This is your plan. If you take another road, Cinder will guide you along it.';
export const NIGHT_1_ROAD_HEADING = 'Choose your road';
export const NIGHT_1_CHOICE_DETAILS = {
  east: 'Start on the fast road. The Ash Men watch the bridge and can follow.',
  wash: 'Start through the Wash. Keep to the stones and keep your dust down.',
  boneyard: "Start past Dot's diner. Watch for scavengers dragging scrap into the road.",
  'tip-half': 'Give Clinker half your remaining lumps and drive on.',
  'break-out': 'Fight the four riders and cross the bridge before time runs out.',
  'give-dot': 'Get out and carry one lump to the oven. Bring a pie to Tin Town.',
  'promise-dot': 'Keep the fire now. Promise Dot an ember by the fourth night.',
  'pass-dot': 'Keep every remaining lump for Tin Town and drive on.',
};
export const NIGHT_1_ROAD_RADIO = {
  east: 'You are on the East Road now; follow it towards Tin Town.',
  wash: 'You have turned into the Wash. Keep to the stones and hold a steady pace.',
  boneyard: "You have taken the Boneyard road. Watch for scavengers dragging scrap into the road.",
};
