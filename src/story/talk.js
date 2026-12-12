// A scene is authored as lines, thoughts, questions and choices. Its question ids also
// become facts, so asking about Dace can open a second question. Only talkScreen's
// projection goes to the bubbles. Effects are delivered to the job on the final choice.
function checkWords(words) {
  if (typeof words !== 'string' || !words.trim() || words.length > 260)
    throw new TypeError('Story dialogue needs 1 to 260 characters per line.');
}

export function validateTalkScene(scene) {
  if (!scene?.lines?.length && !scene?.thoughts?.length && !scene?.choices?.length && !scene?.amounts?.length)
    throw new TypeError('A talk scene needs a line, thought or choice.');
  if (scene.questions?.length && !scene.choices?.length) throw new TypeError('Questions need a final choice.');
  const ids = new Set();
  for (const option of [...(scene.questions ?? []), ...(scene.choices ?? []), ...(scene.amounts ?? [])]) {
    if (!option.id || ids.has(option.id)) throw new TypeError('Talk option ids must be unique.');
    ids.add(option.id);
    checkWords(option.words);
    if (option.thought != null) checkWords(option.thought);
  }
  // A question that has been asked stays on the list, and its reason is what the speaker says about being asked again.
  for (const question of scene.questions ?? []) {
    if (typeof question.asked !== 'string') throw new TypeError('The talk question "' + question.id + '" needs the sentence its speaker says when asked again.');
    checkWords(question.asked);
  }
  for (const row of scene.amounts ?? []) {
    if (!Number.isSafeInteger(row.max) || row.max < 0) throw new TypeError('Invalid talk amount limit.');
  }
  for (const line of [...(scene.lines ?? []), ...(scene.questions ?? []).flatMap(question => question.lines ?? [])]) {
    if (typeof line.speaker !== 'string' || !line.speaker) throw new TypeError('A spoken line needs a speaker.');
    checkWords(line.words);
  }
  for (const thought of scene.thoughts ?? []) checkWords(thought);
}

function publicLine({speaker, words, radio, low}) {
  return {speaker, words, radio: radio === true, low: low === true};
}

function enter(scene, state, phase, index = 0) {
  if (phase === 'lines' || phase === 'answer') {
    const lines = phase === 'lines' ? scene.lines : scene.questions.find(q => q.id === state.asked.at(-1)).lines;
    const line = lines?.[index];
    if (line) return {...state, phase, index, history: [...state.history, publicLine(line)]};
    return enter(scene, state, phase === 'lines' ? 'thoughts' : 'options');
  }
  if (phase === 'thoughts' && !scene.thoughts?.[index]) phase = 'options';
  if (phase === 'options' && scene.amounts) {
    return {...refreshTalkAmounts(scene, state), phase: 'amounts', index};
  }
  if (phase === 'options' && !scene.choices?.length) phase = 'done';
  return {...state, phase, index};
}

export function startTalk(scene) {
  validateTalkScene(scene);
  return enter(scene, {history: [], asked: []}, 'lines');
}

function options(scene, state, facts) {
  const known = new Set([...facts, ...state.asked]);
  const available = option => (option.needs ?? []).every(key => known.has(key));
  const questions = (scene.questions ?? []).filter(q => available(q));
  const asks = questions.map(option => ({kind: 'ask', option: state.asked.includes(option.id)
    ? {...option, disabled: option.asked} : option}));
  const says = (scene.choices ?? []).filter(available).map(option => ({kind: 'say', option}));
  // NIGHT-5-SCREENS: a scene that sets `actionsFirst` lists what the player can do before the questions they can ask (the view
  // groups them under "Choose what to do" and then "Ask"). Every other scene keeps its questions first.
  return scene.actionsFirst ? [...says, ...asks] : [...asks, ...says];
}

// The scene writer assigns choice.plain from the ledger's plainStockChange. Rebuild the
// small shape here: an accidental author-only property must never enter the screen model.
function plainChange(change) {
  if (!['embers', 'gas'].includes(change?.stock) || !Number.isFinite(change.before) || !Number.isFinite(change.after)) return null;
  return {stock: change.stock, before: change.before, after: change.after};
}

// MISSION-BOARD-READ: a choice that is a note on the board says which note, what it is written on and what F does.
function boardNote(note) {
  return {id: String(note.id ?? ''), title: String(note.title ?? ''), stock: Number(note.stock) || 0,
    op: ['take', 'return', 'leave'].includes(note.op) ? note.op : 'leave',
    summary: String(note.summary ?? ''), time: String(note.time ?? ''), fresh: note.fresh === true};
}

// ARCADE-CABINET-1: a talk that is the arcade cabinet's launcher says which game, which go, its seed, its price and
// the initials it offers, and nothing more. The launcher knows the games by these ids (arcade/registry.js).
function cabinetGo(cabinet) {
  const whole = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const game = typeof cabinet.game === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(cabinet.game) ? cabinet.game : '';
  const initials = typeof cabinet.initials === 'string' && /^[A-Z]{3}$/.test(cabinet.initials) ? cabinet.initials : 'AAA';
  return {game, go: whole(cabinet.go), seed: whole(cabinet.seed) >>> 0, price: whole(cabinet.price), initials};
}

// The open-land rule supplies fresh limits after confirming. Keep other rows' selections in range.
export function refreshTalkAmounts(scene, state, confirmed = []) {
  const amounts = Object.fromEntries((scene.amounts ?? []).map(row =>
    [row.id, confirmed.includes(row.id) ? 0 : Math.min(row.max, state.amounts?.[row.id] ?? (row.defaultMax ? row.max : 0))]));
  return {...state, amounts};
}

// A shop quotes consecutive units at one price until stock or reputation changes.
export function amountPrice(prices, amount) {
  let total = 0;
  for (const {count, price} of prices) {
    const units = Math.min(count, amount);
    total += units * price;
    amount -= units;
    if (!amount) break;
  }
  return total;
}

// DAY-3-SCREENS: who the question list asks. The one person who answers every question offered, or null when more than one
// person answers them (the forge's questions go to Moss, Cinder, Rell and Odessa). The view heads the list "Ask" and that
// name, or "Ask a question". With no answer written in the scene it says nothing, and the view keeps its old heading.
function askedOf(questions) {
  const people = new Set(questions.flatMap(question => (question.lines ?? []).map(line => line.speaker))
    .filter(speaker => speaker && speaker !== 'you'));
  return people.size ? people.size === 1 ? {askOf: [...people][0]} : {askOf: null} : {};
}

export function talkScreen(scene, state, facts = []) {
  const line = ['lines', 'answer'].includes(state.phase) ? state.history.at(-1) : null;
  const offered = ['options', 'amounts'].includes(state.phase) ? options(scene, state, facts) : [];
  const questions = offered.filter(({kind}) => kind === 'ask').map(({option}) => option);
  const choices = offered.map(({kind, option}, index) => ({
    kind, ...(scene.questions?.some(q => q.needs?.length) || scene.choices?.some(c => c.needs?.length)
      ? {number: index + 1} : {}),
    words: option.words, thought: option.thought ?? null, plain: plainChange(option.plain),
    ...(option.detail ? {detail: option.detail} : {}),
    ...(Number.isInteger(option.danger) ? {danger: option.danger} : {}),
    ...(option.note ? {note: boardNote(option.note)} : {}),
    ...(option.disabled ? {disabled: option.disabled} : {}),
  }));
  return {phase: state.phase, line, history: state.history.map(publicLine), options: choices,
    ...askedOf(questions),
    ...(state.phase === 'amounts' ? {
      amounts: scene.amounts.map(({id, words, max, prices, pies}) => {
        const amount = state.amounts[id];
        return {id, words, max, amount, ...(prices ? {
          quote: `${amount} for ${amountPrice(prices, amount)} scrap${pies ? ` and ${amount} ${amount === 1 ? 'pie' : 'pies'}` : ''}`,
        } : {})};
      }),
      ...(scene.confirmTogether ? {confirmTogether: scene.confirmTogether.words} : {}),
      amountSummary: scene.amountSummary ?? '',
      ...(scene.amountsAfterChoices ? {amountsAfterChoices: true} : {}),
    } : {}),
    ...(scene.choiceHeading ? {choiceHeading: scene.choiceHeading} : {}),
    ...(scene.choiceHint ? {choiceHint: scene.choiceHint} : {}),
    ...(Array.isArray(scene.news) ? {news: scene.news.map(String)} : {}),
    ...(scene.walking ? {walking: true} : {}),
    ...(scene.cabinet ? {cabinet: cabinetGo(scene.cabinet)} : {}),
    thoughts: state.phase === 'thoughts' ? scene.thoughts.slice(0, state.index + 1) : [],
    stocks: Object.fromEntries(['embers', 'gas'].filter(key => Number.isFinite(scene.stocks?.[key])).map(key => [key, scene.stocks[key]]))};
}

export function actOnTalk(scene, state, action, facts = []) {
  if (action?.type === 'advance' && ['lines', 'answer', 'thoughts'].includes(state.phase))
    return {state: enter(scene, state, state.phase, state.index + 1)};
  if (state.phase === 'amounts' && action?.type === 'confirmAmount') {
    const choice = {stay: true, effects: [], asked: [], questionEffects: []};
    if (scene.confirmTogether) {
      const amounts = scene.amounts.filter(row => state.amounts[row.id] > 0 && state.amounts[row.id] <= row.max)
        .map(({id}) => ({id, amount: state.amounts[id]}));
      return amounts.length ? {state, choice: {...choice, id: scene.confirmTogether.id, amounts}} : {state};
    }
    const row = scene.amounts.find(row => row.id === action.id);
    const amount = row && state.amounts[row.id];
    return amount > 0 && amount <= row.max ? {state, choice: {...choice, id: row.id, amount}} : {state};
  }
  if (state.phase === 'amounts' && ['adjustAmount', 'setAmount'].includes(action?.type)) {
    const row = scene.amounts.find(row => row.id === action.id);
    if (!row) return {state};
    const amount = state.amounts[row.id];
    let value;
    if (action.type === 'setAmount' && ['all', 'none'].includes(action.to)) value = action.to === 'all' ? row.max : 0;
    else if (action.type === 'adjustAmount' && [1, -1].includes(action.by))
      value = Math.min(row.max, Math.max(0, amount + action.by));
    else return {state};
    return value === amount ? {state} : {state: {...state, amounts: {...state.amounts, [row.id]: value}}};
  }
  if (!['options', 'amounts'].includes(state.phase) || action?.type !== 'select' || !Number.isInteger(action.index)) return {state};
  const selected = options(scene, state, facts)[action.index];
  if (!selected || selected.option.disabled) return {state};
  const {kind, option} = selected;
  if (kind === 'ask') {
    const history = [...state.history, publicLine({speaker: 'you', words: option.words})];
    return {state: enter(scene, {...state, history, asked: [...state.asked, option.id]}, 'answer')};
  }
  return {state: {...state, phase: 'done'}, choice: {id: option.id, ...(option.stay && state.phase === 'amounts' ? {stay: true} : {}), effects: option.effects ?? [],
    asked: [...state.asked], questionEffects: state.asked.flatMap(id => scene.questions.find(q => q.id === id).effects ?? [])}};
}
