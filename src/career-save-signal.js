// SAVE-COPY-FILES: the career and town stores say "something was just saved" here. The laptop copy listens.
// A listener can never disturb a save.
const listeners = new Set();

export function onCareerSaved(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function announceCareerSave() {
  for (const listener of listeners) {
    try { listener(); } catch (error) { console.warn('Career copy listener failed: ' + error.message); }
  }
}
