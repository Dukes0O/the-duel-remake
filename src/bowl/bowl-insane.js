// BOWL-INSANE-MODE: Show Night's insane mode, which the player switches on. The player's choice is remembered in the
// Show Night record (bowl-save.js). A night, a Turn Show go and Trick School take it as they start and carry it in
// state.bowlNight.insane, so a race replays the same way from its seed and inputs. Every part of Show Night's third
// round (the tow, the missile, the replay of a hit, the fireworks) asks insaneNight and nothing else.
export const INSANE_FLAG = 'bowl-insane';

export const insaneSwitchOn = flags => flags?.enabled?.(INSANE_FLAG) === true;

export const insaneNight = state => state?.bowlNight?.insane === true;
