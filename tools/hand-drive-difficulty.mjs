// LAPTOP-TURNS: the hand-drive tool shows the difficulty it is driving. On the night of 10 December 2026 round 6 ran on Easy while it
// was believed to be Medium, because the QA page starts on Easy. The tool now sets the difficulty it was asked for (--difficulty),
// reads it back from the page at every step, prints it, and refuses to drive when the read-back is not what was asked.
export const LEVELS = ['easy', 'medium', 'hard'];

// The difficulty in force on the page: the running game's own when there is one, the menu's choice otherwise. Runs in the page.
export const readDifficultySource = `(() => {
  const app = window.__qaApp;
  if (!app) return {error: 'The QA page has no app yet.'};
  const state = app.duel?.state;
  const running = state && state.status && state.status !== 'menu';
  return {app: app.cpuDifficulty ?? null, game: running ? state.cpuDifficulty ?? null : null, level: (running ? state.cpuDifficulty : null) ?? app.cpuDifficulty ?? null};
})()`;

// Sets it in the menu's choice and in a game that is running. Runs in the page; its result is read back by the caller, not trusted.
export const setDifficultySource = level => `(() => {
  const app = window.__qaApp;
  if (!app) return false;
  app.cpuDifficulty = ${JSON.stringify(level)};
  const state = app.duel?.state;
  if (state && state.status && state.status !== 'menu') state.cpuDifficulty = ${JSON.stringify(level)};
  return true;
})()`;

// "--difficulty medium" or "--difficulty=medium" is taken out of the arguments. Returns {args, difficulty}.
export function takeDifficulty(argv) {
  const args = [];
  let difficulty = null;
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (argument === '--difficulty') difficulty = argv[++index] ?? '';
    else if (argument.startsWith('--difficulty=')) difficulty = argument.slice('--difficulty='.length);
    else args.push(argument);
  }
  if (difficulty !== null && !LEVELS.includes(difficulty)) throw Error(`--difficulty must be one of ${LEVELS.join(', ')}, not "${difficulty}".`);
  return {args, difficulty};
}

// `read` is what the page returned; `wanted` the difficulty asked for, or null. Returns the line to print, and an error when the
// drive must not go on.
export function checkDifficulty(read, wanted) {
  if (!read || read.error) return {line: 'difficulty: unreadable', error: read?.error ?? 'The difficulty could not be read from the page.'};
  const line = `difficulty: ${read.level ?? 'unknown'}`;
  if (read.game && read.app && read.game !== read.app) return {line, error: `The menu says ${read.app} but the running game says ${read.game}.`};
  if (wanted && read.level !== wanted) return {line, error: `Asked for ${wanted} but the page reads ${read.level ?? 'nothing'}. Not driving.`};
  return {line};
}
