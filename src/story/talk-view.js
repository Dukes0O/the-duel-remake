import {controlKey} from '../control-text.js';
import {cacheControlWords, renderControlText} from '../controls-help.js';
import {registerMenuScope} from '../menu-navigation.js';
import {STORY_PEOPLE} from './people.js';
import {missionSkull} from './mission-board-look.js';
import {mountCabinetScreen} from '../arcade/cabinet-screen.js';
// The scene rule hands this view a public page and accepts input for that exact page.
// Camera and projection are supplied by the existing world renderer.
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
// A name with an apostrophe (Clinker's boy, Sump's rider) cannot be spelled by its id, so it comes from the people list.
export const speakerName = id => STORY_PEOPLE[id]?.includes("'") ? STORY_PEOPLE[id]
  : id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

// A retired figure still owns its skeleton. Follow the anchor only while its
// entire parent chain is visible and connected to this scene.
export function createTalkSpeakerLookup(scene) {
  let lastId = null, anchor = null, nextLookup = 0;
  function onStage(node) {
    for (let part = node; part && part.visible; part = part.parent) if (part === scene) return true;
    return false;
  }
  return (id, now) => {
    if (id !== lastId || anchor && !onStage(anchor)) {
      lastId = id;
      anchor = null;
      nextLookup = 0;
    }
    if (id && !anchor && now >= nextLookup) {
      const candidate = scene.getObjectByName('story-bubble-' + id);
      anchor = onStage(candidate) ? candidate : null;
      nextLookup = now + 200;
    }
    return anchor;
  };
}

export function talkCameraPose(player, head, onFoot) {
  const dx = head.x - player.x, dz = head.z - player.z;
  const distance = Math.hypot(dx, dz);
  const ux = distance ? dx / distance : 0, uz = distance ? dz / distance : 1;
  const back = onFoot ? 1.65 : 4.8, side = onFoot ? .85 : 1.9;
  // A distant parked car must not turn its speaker into a speck.
  const reach = Math.min(distance + back, onFoot ? 5.65 : 6);
  return {position: {x: head.x - ux * reach + uz * side, y: head.y + (onFoot ? .25 : .95),
    z: head.z - uz * reach - ux * side}, target: {x: head.x, y: head.y - .18, z: head.z}};
}

// Turn the existing camera towards the panels' side, leaving the person and
// camera position alone. A close shot opens out enough to include hands and feet.
export function talkRoomPose(position, head, aspect, fov) {
  const dx = head.x - position.x, dz = head.z - position.z;
  const distance = Math.hypot(dx, dz) || 1;
  const wide = Math.max(fov, 58, 2 * Math.atan2(1.45, distance) * 180 / Math.PI);
  const offset = distance * Math.tan(wide * Math.PI / 360) * aspect * 2 / 3;
  return {target: {x: head.x - dz / distance * offset, y: head.y - .75,
    z: head.z + dx / distance * offset}, fov: wide};
}

// Keep the bubble on-screen while the tail still points to the head. At the
// very top of the picture there is more room beneath the speaker.
export function speechPlacement(point, width, height, bubbleWidth, bubbleHeight) {
  const gap = 16, margin = 10;
  const x = clamp(point.x, margin, width - margin), y = clamp(point.y, margin, height - margin);
  const left = clamp(x - bubbleWidth * .43, margin, width - bubbleWidth - margin);
  const below = y < bubbleHeight + gap + margin;
  const top = clamp(below ? y + gap : y - bubbleHeight - gap, margin, height - bubbleHeight - margin);
  return {left, top, below, tail: clamp(x - left, 4, bubbleWidth - 4)};
}

export function mountTalkView(stage, send, controlOptions = () => ({}), padControls = () => null) {
  const doc = stage.ownerDocument, win = doc.defaultView;
  const gameCanvas = stage.querySelector('#view3d canvas');
  const create = (tag, cls, words) => {
    const node = doc.createElement(tag);
    node.className = cls;
    if (words != null) node.textContent = words;
    return node;
  };
  const root = create('section', 'story-talk');
  root.setAttribute('aria-label', 'Conversation');
  root.tabIndex = -1;
  root.hidden = true;
  const speech = create('button', 'story-speech'), spokenBy = create('b', 'story-speaker'), words = create('span', 'story-words');
  speech.type = 'button';
  speech.setAttribute('aria-live', 'polite');
  speech.append(spokenBy, words);
  const thoughts = create('div', 'story-thoughts'), options = create('div', 'story-options');
  thoughts.setAttribute('aria-live', 'polite');
  const hint = create('p', 'story-inner-voice'), stocks = create('div', 'story-stocks');
  const controls = create('nav', 'story-talk-controls');
  const next = create('button', '', 'Continue'), recall = create('button', '', 'Recall lines · R');
  next.type = recall.type = 'button';
  const history = create('ol', 'story-recall');
  history.hidden = true;
  recall.setAttribute('aria-expanded', 'false');
  controls.append(next, recall);
  const body = create('div', 'story-talk-body');
  // ARCADE-CABINET-1: a talk whose page carries `cabinet` is the arcade cabinet's launcher (src/arcade/cabinet-screen.js).
  // The launcher draws it and takes the keys first; the talk's plate stays hidden. It sends the talk's first choice
  // when a go was played and its second when the player left before the go started (docs/ARCADE.md), and tells the
  // outing once the go's game is playing (ARCADE-CABINET-MENDS).
  let cabinet = null, cabinetPage = null;
  // MISSION-BOARD-READ: the board's head, its chalked news and the note in his hand. Styled in mission-board-read.css.
  const boardHead = create('h2', 'story-board-head', 'Work in Tin Town'), boardNews = create('p', 'story-board-news');
  const boardHow = create('p', 'story-board-how');
  const boardHowText = `Choose a note to read all of it. Press ${controlKey('menu', 'menu-back', 'KeyB')} to step back.`;
  const readWords = cacheControlWords((options, onFoot) => text => renderControlText(text, options, onFoot));
  let display = readWords({}, true);
  const controlNodes = new Map();
  const setWords = (node, text) => {
    node.textContent = display(text);
    if (text.includes('[[control:')) controlNodes.set(node, text);
    else controlNodes.delete(node);
    return node;
  };
  const boardHand = create('aside', 'story-board-hand');
  boardHand.setAttribute('aria-live', 'polite');
  boardHand.setAttribute('aria-label', 'The note in your hand');
  boardHand.hidden = true;
  // The board's own parts come after the choices, so that the choices keep their place in the body.
  body.append(speech, thoughts, hint, options, boardHead, boardNews, boardHow, boardHand);
  root.append(body, stocks, controls, history);
  let current = null, held = -1, selected = -1, restoreFocus = null;
  const amountRows = new Map();
  const confirmTogether = create('button', 'story-cloud story-amount-summary');
  confirmTogether.type = 'button';
  confirmTogether.addEventListener('click', () => {
    if (confirmTogether.getAttribute('aria-disabled') !== 'true') sendAmount('confirmAmount');
  });
  let drawnLine = null, optionButtons = [], opened = -1, handBack = null, handText = null;
  const readingBoard = () => root.dataset.scene === 'mission-board/read';
  // Kyle, 2 December 2026: "The player should only see high level summaries first, then selecting one will produce the
  // broader detail." The board shows each note's title, one sentence and danger; a chosen note is read in his hand.
  const boardNoteAt = index => {
    const note = readingBoard() ? current?.options[index]?.note : null;
    return note && note.op !== 'leave' ? note : null;
  };
  const skulls = count => {
    const icons = create('span', 'mission-danger');
    icons.innerHTML = missionSkull.repeat(count);
    return icons;
  };
  // A fact keeps its label in bold ("Where:", "Danger:"), and a spoken line the name of the one who asks.
  function sheetLine(line, danger) {
    const field = create('p', '');
    line = display(line);
    const label = /^([A-Z][A-Za-z ]{2,22}:) (.+)$/s.exec(line), asks = /^(.{2,24}?) (asks, .+)$/s.exec(line);
    if (label ?? asks) field.append(create('b', '', (label ?? asks)[1]), doc.createTextNode(' ' + (label ?? asks)[2]));
    else field.textContent = line;
    if (line.startsWith('Danger:') && danger) field.append(skulls(danger));
    return field;
  }
  function closeNote(refocus) {
    const was = opened;
    opened = -1;
    handBack = handText = null;
    boardHand.hidden = true;
    boardHand.replaceChildren();
    delete root.dataset.note;
    if (refocus) (optionButtons[was] ?? root).focus({preventScroll: true});
  }
  function openNote(index) {
    const option = current?.options[index], note = boardNoteAt(index);
    if (!note) return closeNote(false);
    preview(-1);
    opened = index;
    boardHand.className = 'story-board-hand stock-' + note.stock;
    const take = create('button', 'story-board-do', note.op === 'take' ? 'Take this note' : 'Pin this note back');
    const back = create('button', 'story-board-back', 'Back to the board');
    take.type = back.type = 'button';
    take.append(create('small', 'story-option-key', 'F'));
    back.append(create('small', 'story-option-key', 'B'));
    take.addEventListener('click', () => choose(index));
    back.addEventListener('click', () => closeNote(true));
    handBack = back;
    const keys = create('nav', 'story-board-hand-keys');
    keys.append(take, back);
    // A long note scrolls inside its sheet; its title and its two buttons stay in sight.
    handText = create('div', 'story-board-hand-text');
    handText.append(...(option.detail ?? '').split('\n').map(line => sheetLine(line, option.danger)));
    boardHand.replaceChildren(create('h3', '', note.title), handText, keys);
    boardHand.hidden = false;
    root.dataset.note = note.id;
    take.focus({preventScroll: true});
  }
  const stockCounters = new Map();

  function preview(index) {
    const option = current?.options[index];
    if (selected >= 0) optionButtons[selected]?.classList.remove('weighing');
    selected = option ? index : -1;
    if (selected >= 0) optionButtons[selected]?.classList.add('weighing');
    setWords(hint, option?.thought ?? '');
    hint.hidden = !option?.thought;
    for (const [stock, counter] of stockCounters) {
      const plain = option?.plain?.stock === stock ? option.plain : null;
      counter.value.textContent = String(plain?.after ?? counter.before);
      counter.node.classList.toggle('is-changing', !!plain && plain.before !== plain.after);
    }
  }
  function choose(index) {
    if (current?.options[index]) send({type: 'select', index}, current);
  }
  function sendAmount(type, id, fields = {}) {
    if (history.hidden && current?.phase === 'amounts') send({type, id, ...fields}, current);
  }
  function updateTogether() {
    if (current.confirmTogether) {
      confirmTogether.textContent = current.confirmTogether;
      confirmTogether.setAttribute('aria-disabled', String(!current.amounts.some(row => row.amount > 0)));
    }
  }
  function drawAmount(row) {
    let entry = amountRows.get(row.id);
    if (!entry) {
      const node = create('div', 'story-cloud story-amount-row');
      node.dataset.amountId = row.id;
      const label = create('span', 'story-amount-label');
      const quote = create('small', 'story-amount-quote');
      const description = create('span', 'story-amount-description');
      description.append(label, quote);
      const value = create('output', 'story-amount-value');
      value.setAttribute('aria-live', 'polite');
      value.tabIndex = 0;
      const buttons = ['less', 'more', 'all', 'confirm'].map((control, index) => {
        const button = create('button', '', ['▼', '▲', 'All', 'Confirm'][index]);
        button.type = 'button';
        button.dataset.amountControl = control;
        button.addEventListener('click', () => {
          if (button.getAttribute('aria-disabled') === 'true') return;
          if (control === 'confirm') sendAmount('confirmAmount', row.id);
          else if (control === 'all') sendAmount('setAmount', row.id, {to: 'all'});
          else sendAmount('adjustAmount', row.id, {by: control === 'less' ? -1 : 1});
        });
        return button;
      });
      node.append(description, buttons[0], value, ...buttons.slice(1));
      entry = {node, label, quote, value, buttons};
      amountRows.set(row.id, entry);
    }
    const {node, label, quote, value, buttons: [less, more, all, confirm]} = entry;
    label.textContent = row.words;
    quote.textContent = row.quote ?? '';
    quote.hidden = !row.quote;
    if (value.textContent !== String(row.amount)) value.textContent = String(row.amount);
    confirm.hidden = !!current.confirmTogether;
    value.setAttribute('aria-label', row.quote ? row.words + '. ' + row.quote : 'Amount for ' + row.words);
    for (const [button, verb, disabled] of [
      [less, 'Decrease amount for', row.amount === 0],
      [more, 'Increase amount for', row.amount === row.max],
      [all, 'Set the most for', row.amount === row.max],
      [confirm, 'Confirm', row.amount === 0],
    ]) {
      button.setAttribute('aria-label', verb + ' ' + row.words);
      // Keep focus on the row when its quantity reaches a limit.
      button.setAttribute('aria-disabled', String(disabled));
    }
    return node;
  }
  function advance() {
    if (current && history.hidden && !['options', 'amounts'].includes(current.phase)) send({type: 'advance'}, current);
  }
  function toggleHistory() {
    history.hidden = !history.hidden;
    recall.setAttribute('aria-expanded', String(!history.hidden));
    root.classList.toggle('recalling', !history.hidden);
    recall.textContent = history.hidden ? 'Recall lines · R' : 'Back to conversation · R';
    if (!history.hidden) {
      preview(-1);
      held = -1;
      history.scrollTop = history.scrollHeight;
    }
  }
  registerMenuScope(root, {
    controls: () => opened >= 0 ? boardHand : root,
    preferred() {
      if (!history.hidden) return recall;
      if (opened >= 0) return handBack?.previousElementSibling;
      if (current?.phase === 'amounts') return amountRows.get(current.amounts[0]?.id)?.value;
      if (current?.phase === 'options') return optionButtons.find(button => !button.disabled);
      return next;
    },
    horizontalGroup: element => current?.phase === 'amounts' && element.closest('[data-amount-id]'),
    handle(action, focused) {
      // A pad's menu buttons must not press the hidden plate's choice while the cabinet is up.
      if (cabinet?.isOpen) return true;
      if (action === 'menu-back') {
        if (history.hidden) return false;
        toggleHistory();
        return true;
      }
      const vertical = action === 'menu-up' || action === 'menu-down';
      const step = action === 'menu-up' ? 1 : -1;
      if (vertical && (!history.hidden || handText)) {
        (history.hidden ? handText : history).scrollTop -= step * 50;
        return true;
      }
      const row = current?.phase === 'amounts' && focused?.closest('[data-amount-id]');
      if (row && vertical) {
        sendAmount('adjustAmount', row.dataset.amountId, {by: step});
        return true;
      }
      if (row && action === 'menu-confirm' && focused === amountRows.get(row.dataset.amountId)?.value) {
        sendAmount('confirmAmount', row.dataset.amountId);
        return true;
      }
      return false;
    },
  });
  function key(event) {
    if (cabinet?.key(event)) return;
    if (!current || event.ctrlKey || event.metaKey || event.altKey) return;
    const digit = /^(?:Digit|Numpad)([0-9])$/.exec(event.code) ?? /^([0-9])$/.exec(event.key);
    const number = digit ? Number(digit[1]) || 10 : 0;
    // With a note in his hand the numbers on the board behind it do nothing.
    const index = number && opened < 0 ? current.options.findIndex((option, i) => (option.number ?? i + 1) === number) : -1;
    if (event.type === 'keyup') {
      if (index >= 0 && held === index && history.hidden) {
        held = -1;
        if (boardNoteAt(index)) openNote(index);
        else choose(index);
      }
      // The app's keyup clears drive/walk keys even when they were held before the conversation.
      return;
    }
    if (event.code === 'Escape' && history.hidden) return;
    if (current.walking && history.hidden && /^(?:Key[WASD]|Arrow(?:Up|Down|Left|Right)|ShiftLeft|ShiftRight)$/.test(event.code)) return;
    if (event.code === 'Tab') {
      // Keep native Tab and Shift+Tab within the conversation.
      // With a note in his hand, Tab stays on that note's two buttons.
      const buttons = history.hidden ? [...(opened >= 0 ? boardHand : root).querySelectorAll('button, .story-amount-value')]
        .filter(el => !el.disabled && el.offsetParent !== null) : [recall];
      const index = buttons.indexOf(doc.activeElement);
      if (buttons.length) {
        event.preventDefault();
        buttons[(index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
      }
      event.stopImmediatePropagation();
      return;
    }
    event.stopImmediatePropagation();
    event.preventDefault();
    if (current.phase === 'amounts' && history.hidden) {
      const control = doc.activeElement?.closest('[data-amount-id]');
      if (control && ['ArrowUp', 'ArrowDown'].includes(event.code))
        return sendAmount('adjustAmount', control.dataset.amountId, {by: event.code === 'ArrowUp' ? 1 : -1});
      if (control && ['Home', 'End'].includes(event.code))
        return sendAmount('setAmount', control.dataset.amountId, {to: event.code === 'End' ? 'all' : 'none'});
      if (!event.repeat && ['Enter', 'Space'].includes(event.code)) {
        if (control && doc.activeElement === amountRows.get(control.dataset.amountId)?.value)
          return sendAmount('confirmAmount', control.dataset.amountId);
        if (control || doc.activeElement === confirmTogether) return doc.activeElement.click();
      }
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(event.code)) {
        options.scrollTop += event.code.endsWith('Up') ? -50 : 50;
        return;
      }
    }
    if (event.repeat) return;
    // The board has no spoken lines to recall, and its notes must not vanish behind an empty list.
    if (event.code === 'KeyR' && readingBoard()) return;
    // At the board B steps back: from the note in his hand to the board, and from the board to the street.
    // (Escape pauses the game here as in every conversation: the game takes that key before this screen sees it.)
    if (event.code === 'KeyB' && readingBoard() && current.phase === 'options') {
      if (opened >= 0) closeNote(true);
      else choose(current.options.findIndex(option => option.note?.op === 'leave'));
      return;
    }
    if (event.code === 'KeyR' || event.code === 'Escape' && !history.hidden) return toggleHistory();
    if (opened >= 0 && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(event.code)) {
      const dy = event.code.startsWith('Page') ? handText.clientHeight * .8 : 50;
      handText.scrollTop += event.code.endsWith('Up') ? -dy : dy;
      return;
    }
    if (!history.hidden) {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(event.code)) {
        const dy = event.code.startsWith('Page') ? history.clientHeight * .8 : 50;
        history.scrollTop += event.code.endsWith('Up') ? -dy : dy;
      }
      if (['Enter', 'Space'].includes(event.code) && doc.activeElement === recall) toggleHistory();
      return;
    }
    const boardKey = event.code === 'KeyF' && root.dataset.scene === 'mission-board/read';
    if (event.code === 'Enter' || event.code === 'Space' || boardKey) {
      if (doc.activeElement === recall) toggleHistory();
      else if (['options', 'amounts'].includes(current.phase)) {
        if (opened >= 0) return doc.activeElement === handBack ? closeNote(true) : choose(opened);
        const focused = optionButtons.indexOf(doc.activeElement);
        // At the board the note he points at wins over one that kept the focus when it was hung back up.
        const at = readingBoard() && selected >= 0 ? selected : focused >= 0 ? focused : -1;
        if (boardNoteAt(at)) openNote(at);
        else if (at >= 0) choose(at);
      } else advance();
      return;
    }
    if (current.options[index]) {
      held = index;
      preview(index);
    }
  }
  function clearHeld() {
    held = -1;
    if (current) preview(-1);
  }
  function releaseGameCapture() {
    // Chromium can grant a walking click after the conversation has already opened.
    if (current && !current.walking && gameCanvas && doc.pointerLockElement === gameCanvas) doc.exitPointerLock();
  }
  const events = new AbortController();
  const capture = {capture: true, signal: events.signal};
  doc.addEventListener('pointerlockchange', releaseGameCapture, {signal: events.signal});
  win.addEventListener('keydown', key, capture);
  win.addEventListener('keyup', key, capture);
  win.addEventListener('blur', clearHeld, capture);
  next.addEventListener('click', advance);
  speech.addEventListener('click', advance);
  thoughts.addEventListener('click', advance);
  recall.addEventListener('click', toggleHistory);
  function draw(page) {
    controlNodes.clear();
    held = selected = -1;
    history.hidden = true;
    recall.setAttribute('aria-expanded', 'false');
    recall.textContent = 'Recall lines · R';
    root.classList.remove('recalling');
    root.dataset.phase = page.phase;
    root.dataset.walking = String(page.walking === true);
    // The rule's current line is empty at a choice. Keep its last spoken words
    // in the drawing only; the page passed back with an input stays untouched.
    drawnLine = page.line ?? (['options', 'amounts'].includes(page.phase) ? page.history.findLast(line => line.speaker !== 'you') : null);
    speech.hidden = !drawnLine;
    speech.classList.toggle('radio', drawnLine?.radio === true);
    speech.classList.toggle('low', drawnLine?.low === true);
    if (drawnLine) {
      spokenBy.classList.toggle('story-speaker-name', drawnLine.speaker === 'clinkers-boy');
      spokenBy.textContent = (drawnLine.radio ? 'Radio · ' : '') + speakerName(drawnLine.speaker);
      setWords(words, drawnLine.words);
    }
    next.hidden = ['options', 'amounts'].includes(page.phase);
    recall.disabled = !page.history.length;
    thoughts.replaceChildren(...page.thoughts.map(line => {
      const text = display(line);
      // Hollis signs the authored note in its last word. Move that same text
      // to the foot of the scrap, without inventing a label or changing a line.
      if (root.dataset.scene === 'note' && text.endsWith(' Hollis')) {
        const note = create('p', 'story-note');
        note.append(doc.createTextNode(text.slice(0, -6)), create('span', 'story-note-signature', text.slice(-6)));
        return note;
      }
      return setWords(create('p', 'story-cloud'), line);
    }));
    history.replaceChildren(...page.history.map(line => {
      const li = create('li', '');
      li.append(create('b', '', speakerName(line.speaker)), setWords(doc.createTextNode(''), ' ' + line.words));
      return li;
    }));
    optionButtons = page.options.map((option, index) => {
      const button = create('button', option.note ? `story-board-note story-board-${option.note.op} stock-${option.note.stock}`
        : 'story-cloud story-option-' + option.kind);
      button.type = 'button';
      // A radio aside does not turn a face-to-face conversation into a radio call.
      // The player's own questions have no delivery flag; only other voices decide the trim.
      if (page.history.some(line => line.radio) && page.history.every(line => line.radio || line.speaker === 'you')) {
        const tab = create('span', 'story-radio-tab');
        tab.setAttribute('aria-hidden', 'true');
        button.append(tab);
      }
      // The words alone, with the number key small beside them (Kyle, 19 November 2026: no SAY or ASK label).
      const number = option.number ?? index + 1;
      if (number <= 10) button.append(create('small', 'story-option-key', String(number % 10)));
      button.append(option.note ? create('strong', 'story-board-title', option.note.title) : setWords(doc.createTextNode(''), option.words));
      if (option.note) {
        // On the board a note is its title, its one sentence, its danger and how long it takes. The rest is read in his hand.
        const note = option.note;
        button.setAttribute('aria-label', note.op === 'leave' ? option.words
          : `${note.fresh && note.op === 'take' ? 'New. ' : ''}${note.title}. ${note.summary} ${note.time}`);
        if (note.fresh && note.op === 'take') button.append(create('em', 'story-board-new', 'New'));
        if (note.summary) button.append(setWords(create('span', 'story-board-what'), note.summary));
        if (note.op !== 'leave') {
          const foot = create('span', 'story-board-foot');
          if (option.danger) foot.append(skulls(option.danger));
          foot.append(create('span', 'story-board-time', note.time.replace(/\.$/, '')));
          button.append(foot);
        }
      } else if (option.detail) {
        const detail = create('small', 'story-option-detail');
        for (const line of option.detail.split('\n')) {
          const field = create('span', 'story-option-field', line);
          if (line.startsWith('Danger:') && option.danger) {
            const icons = create('span', 'mission-danger');
            icons.innerHTML = missionSkull.repeat(option.danger);
            field.append(icons);
          }
          detail.append(field);
        }
        button.append(detail);
      }
      if (option.disabled) {
        button.disabled = true;
        // The reason sits on its own line on screen; the space keeps the question and the reason apart where the page is read as text.
        button.append(doc.createTextNode(' '), create('small', 'story-option-detail', option.disabled));
      }
      button.addEventListener('click', () => boardNoteAt(index) ? openNote(index) : choose(index));
      for (const name of ['pointerenter', 'focus']) button.addEventListener(name, () => { if (held < 0) preview(index); });
      for (const name of ['pointerleave', 'blur']) button.addEventListener(name, () => { if (held < 0 && selected === index) preview(-1); });
      return button;
    });
    const grouped = root.dataset.scene !== 'mission-board/read' &&
      page.options.some(option => option.kind === 'ask' || option.kind === 'say');
    const nodes = [];
    let previousKind;
    page.options.forEach((option, index) => {
      if (grouped && option.kind !== previousKind) {
        // DAY-3-SCREENS: the page names who answers its questions (askOf), or no one when several people do. A page
        // without that word asks the last person who spoke, as before.
        const speaker = page.askOf !== undefined ? page.askOf
          : page.history.findLast(line => line.speaker !== 'you')?.speaker;
        nodes.push(create('h3', 'story-option-heading', option.kind === 'ask'
          ? 'Ask ' + (speaker ? speakerName(speaker) : 'a question')
          : page.choiceHeading ?? 'Choose what to do'));
        if (option.kind === 'say' && page.choiceHint)
          nodes.push(create('p', 'story-option-guidance', page.choiceHint));
      }
      previousKind = option.kind;
      if (option.note?.op === 'return' && page.options[index - 1]?.note?.op !== 'return')
        nodes.push(create('h3', 'story-board-pocket', 'In your pocket'));
      nodes.push(optionButtons[index]);
    });
    if (page.phase === 'amounts') {
      const summary = page.amountSummary ? [create('p', 'story-cloud story-amount-summary', page.amountSummary)] : [];
      const rows = [...summary, ...page.amounts.map(drawAmount)];
      if (page.confirmTogether) rows.push(confirmTogether);
      updateTogether();
      if (page.amountsAfterChoices) nodes.push(...rows);
      else nodes.unshift(...rows);
      for (const id of amountRows.keys()) if (!page.amounts.some(row => row.id === id)) amountRows.delete(id);
    } else amountRows.clear();
    options.replaceChildren(...nodes);
    setWords(boardNews, (page.news ?? []).join(' '));
    setWords(boardHow, boardHowText);
    boardNews.hidden = !page.news?.length;
    // The board's parts belong to every conversation's page, so the page itself keeps them out of sight elsewhere.
    boardHead.hidden = boardHow.hidden = !readingBoard();
    closeNote(false);
    stocks.replaceChildren();
    stockCounters.clear();
    const amounts = {...page.stocks};
    for (const option of page.options) if (option.plain) amounts[option.plain.stock] ??= option.plain.before;
    for (const [stock, before] of Object.entries(amounts)) {
      const node = create('div', 'story-stock'), value = create('strong', '', String(before));
      node.append(create('small', '', stock), value);
      node.dataset.stock = stock;
      stocks.append(node);
      stockCounters.set(stock, {node, value, before});
    }
    preview(-1);
  }
  let turn = 0;
  function update(page, point, scene, onFoot = true) {
    const nextDisplay = page ? readWords(controlOptions(), onFoot) : display;
    const controlsChanged = nextDisplay !== display;
    display = nextDisplay;
    if (controlsChanged && page === current && current) {
      for (const [node, text] of controlNodes) node.textContent = display(text);
      const option = current.options[opened];
      if (handText && option) handText.replaceChildren(...(option.detail ?? '').split('\n').map(line => sheetLine(line, option.danger)));
    }
    if (page !== current) {
      const opening = !current;
      const sameAmounts = page?.phase === 'amounts' && current?.phase === 'amounts' && root.dataset.scene === (scene ?? '');
      const onlyQuantity = sameAmounts && current.history.length === page.history.length &&
        current.amountSummary === page.amountSummary && JSON.stringify(current.options) === JSON.stringify(page.options) &&
        current.amounts.length === page.amounts.length && current.amounts.every((row, i) =>
          row.id === page.amounts[i].id && row.words === page.amounts[i].words && row.max === page.amounts[i].max);
      const focused = sameAmounts && options.contains(doc.activeElement) ? doc.activeElement : null;
      const optionIndex = optionButtons.indexOf(focused);
      const scroll = options.scrollTop;
      current = page;
      root.hidden = !page;
      stage.classList.toggle('in-story-talk', !!page);
      // ARCADE-CABINET-1: the cabinet's page carries its go. The game hands no page while it is paused, and the same
      // page again after, so the go waits hidden and carries on; any other page ends it. The launcher puts a go away
      // itself once its page has gone for good (the outing ended).
      if (page?.cabinet) {
        cabinet ??= mountCabinetScreen(stage, {done: index => current?.cabinet ? send({type: 'select', index}, current) : false,
          begun: () => current?.cabinet ? send({type: 'cabinetBegun'}, current) : false,
          continued: player => current?.cabinet ? send({type: 'cabinetContinue', player}, current) : false,
          // PAD-ARCADE-AND-PAUSE: what the pad holds at the go, read by the app through the arcade's controls.
          padControls});
        // A go the launcher put away while its talk was gone opens on its start screen again.
        if (page === cabinetPage && cabinet.phase) cabinet.show();
        else cabinet.start(page.cabinet);
        cabinetPage = page;
        root.hidden = true;
      } else if (cabinetPage) {
        if (page) { cabinet.stop(); cabinetPage = null; } else cabinet.hide();
      }
      if (!page) {
        if (root.contains(doc.activeElement) && restoreFocus?.isConnected) restoreFocus.focus({preventScroll: true});
        restoreFocus = null;
        return;
      }
      if (opening) {
        stage.append(root);
        restoreFocus = doc.activeElement;
        releaseGameCapture();
        root.focus({preventScroll: true});
      }
      root.dataset.scene = scene ?? '';
      root.dataset.turn = String(++turn);
      if (onlyQuantity) {
        page.amounts.forEach(drawAmount);
        updateTogether();
      }
      else {
        draw(page);
        if (page.phase === 'amounts' && !sameAmounts)
          amountRows.get(page.amounts[0]?.id)?.value.focus();
        if (sameAmounts) {
          options.scrollTop = scroll;
          if (focused) (focused.isConnected ? focused : optionButtons[optionIndex] ?? root).focus({preventScroll: true});
        }
      }
    }
    if (!page || !drawnLine || ['options', 'amounts'].includes(page.phase) || drawnLine.radio) return;
    const w = root.clientWidth, h = root.clientHeight;
    const at = point ?? {x: .5, y: .5};
    const pos = speechPlacement({x: at.x * w, y: at.y * h}, w, h, speech.offsetWidth, speech.offsetHeight);
    speech.style.left = pos.left + 'px';
    speech.style.top = pos.top + 'px';
    speech.style.setProperty('--tail', pos.tail + 'px');
    speech.classList.toggle('below', pos.below);
  }
  return {
    update,
    // ARCADE-CABINET-MENDS: the cabinet's launcher is on the screen, filling the window (src/render3d.js rests then).
    get cabinetOpen() { return !!cabinet?.isOpen; },
    dispose() {
      if (current) update(null);
      cabinet?.dispose();
      events.abort();
      root.remove();
    },
  };
}
