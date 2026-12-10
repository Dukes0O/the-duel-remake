// Show Night's screens (BOWL-HOOKS): the night picker, the HUD with the crowd
// meter and Big Mo's caption, the card between events and the night's results.
// They read the app and state.bowlNight and never change race state; buttons
// call the app's Show Night methods.
import {SHOW_NIGHTS} from './bowl-show.js';
import {BOWL_CHALLENGE_LINES as CHALLENGE} from './bowl-lines.js';
import {bowlHudView, featuredBowlTricks} from './bowl-night.js';
import {BOWL_SCHOOL_LESSONS} from './bowl-school.js';
import {BIG_MO, BOARD_LINES, BOWL_EVENT_NAMES, BOWL_INSANE_LINES, BOWL_RESULTS as WORDS, BOWL_TURN_LINES} from './bowl-lines.js';
import {boardPanel, boardStandingLines} from './bowl-board-screen.js'; // SHOW-LEADERBOARD
import {ALL_EVENTS, bestsOf, insaneBestsOf} from '../show-board.js';
import {createTurnScreens} from './bowl-turns-screens.js'; // BOWL-TURNS: the Turn Show
import {chooseShowWeapon, SHOW_WEAPONS} from './bowl-weapons.js';
import {WEAPON_PICTURES} from './bowl-weapons-view.js'; // BOWL-WEAPONS-LOOK: the weapons as drawn
import {createBowlSightHud} from './bowl-sight-hud.js';
import {createBowlReplayHud} from './bowl-replay-hud.js';
import {FIREWORKS, createFireworksSound, fireworksSince} from './bowl-fireworks.js';
import {createTowDragSound} from './bowl-tow.js';
import {BOWL_RIVALS} from './bowl-rivals.js';
import {arenaTrickStrip, secretCardMarkup, BOWL_TRICK_GUIDE, bowlGateLabel, bowlLessonInstruction, bowlLessonReason, bowlOpeningLines, bowlResultReady, bowlStrip, bowlTowControlLine, bowlTrickEntryMarkup, createBowlHud, playBowlHudCue} from './bowl-hud.js';
import {helpBindingName, promptControlOptions} from '../controls-help.js';
import './bowl-screens.css';

const LEVELS = [['easy', 'EASY'], ['medium', 'MEDIUM'], ['hard', 'HARD']];
const button = (label, action, extra = '', primary = false) =>
  `<button type="button" class="${primary ? 'primary-action' : 'secondary-action'}" data-action="${action}"${extra}>${label}</button>`;
export function createBowlScreens({app, ui, escapeHTML, projectPlayer}) {
  let pickerFrom = null, level = null, openingNight = null, help = null, boardView = null;
  let jumpFade = null, schoolPanel = null, renderedLesson = null, openingSound = null;
  const renderHud = createBowlHud({stage: ui.stage, app, projectPlayer});
  const renderSight = createBowlSightHud(ui.stage); // BOWL-MISSILE
  const renderReplay = createBowlReplayHud(ui.stage); // BOWL-REPLAY
  const soundFireworks = createFireworksSound(id => app._showNightCue?.(id)); // BOWL-FIREWORKS
  const soundTowDrag = createTowDragSound(id => app._showNightCue?.(id)); // BOWL-SOUND
  const turns = createTurnScreens({app, escapeHTML, eventGuide});
  const say = text => `<p>${escapeHTML(text)}</p>`;
  // A card shows Big Mo's line for what just happened, whatever he is still saying aloud.
  const moLine = (id, text = BIG_MO[id]) => text ? `<p class="bowl-mo">${escapeHTML(text)}</p>` : '';
  const night = () => app.duel.state.bowlNight ?? null;

  function challengeCard(state) {
    const show = state.bowlNight, row = show.challenge, run = app.showNightRun?.();
    const opening = show.challengeOpening, result = show.result;
    const back = run?.from === 'yard' ? CHALLENGE.yard : CHALLENGE.menu;
    const lines = opening ? [row.lines.intro, ...(row.firstBout ? [CHALLENGE.first] : []), ...(row.id === 'slack' ? [CHALLENGE.slack] : [])]
      : [row.lines[result.won ? 'won' : 'lost'],
        ...(run?.settled?.purse > 0 ? [CHALLENGE.purse(run.settled.purse)] : []),
        ...(result.won && run?.settled?.saved && !run.settled.purse ? [run.settled.alreadyPaid ? CHALLENGE.alreadyPaid : CHALLENGE.walletFull] : []),
        ...(run?.settled?.saved === false ? [CHALLENGE.saving] : [])];
    return `<section class="bowl-panel bowl-result" role="dialog" aria-modal="true" aria-labelledby="bowl-title" data-bowl-result="challenge">
      <header><p class="eyebrow">THE BOWL · ${escapeHTML(BOWL_EVENT_NAMES[row.event])}</p><h2 id="bowl-title">${escapeHTML(opening ? CHALLENGE.title(row.name) : result.won ? WORDS.eventWonTitle : WORDS.eventLostTitle)}</h2></header>
      ${lines.map(line => moLine('', line)).join('')}
      ${opening ? say(app.duel.state.bowlNight.lent ? WORDS.pickTruckLent : WORDS.pickTruckOwned) : say(CHALLENGE.score(BOWL_EVENT_NAMES[row.event], result.score.toLocaleString()))}
      <footer>${button(opening ? CHALLENGE.start : CHALLENGE.again, opening ? 'show-night-challenge-begin' : 'show-night-challenge-again', '', true)}${button(back, 'show-night-leave', ` data-to="${run?.from === 'yard' ? 'yard' : 'menu'}"`)}</footer></section>`;
  }
  const promptOptions = () => app.duel.featureFlags?.enabled?.('controls-setup') ? promptControlOptions(app) : {};
  const promptKey = ({controllers = []}) => JSON.stringify(
    controllers.map(({pad, bindings}) => [pad.id, pad.mapping, bindings]));
  let fallenEvent=null, firstFallFrame=0;
  function resultReady(show){
    const event=show?.event;
    if(event?.rex?.phase==='fallen'){
      if(fallenEvent!==event){fallenEvent=event;firstFallFrame=performance.now();}
      if(performance.now()-firstFallFrame<10000)return false;
    }else fallenEvent=null;
    // BOWL-FIREWORKS: the card holds back while the first shells go up over a clear screen.
    const state = app.duel?.state;
    const since = state?.bowlNight === show ? fireworksSince(state, app.turnShowView?.()) : null;
    if (since != null && since < FIREWORKS.before) return false;
    return bowlResultReady(show);
  }

  const arenaShow = state => app.duel.course?.def?.tricks && !app.duel.course.def.bowl &&
    app.duel.featureFlags?.enabled('arena-tricks') ? state.arenaTrickShow : null;
  const eventIsRunning = state => !!(state.bowlNight?.event || arenaShow(state)) && ['countdown', 'racing'].includes(state.status);
  function closeHelp() {
    const opened = help;
    help = null;
    if (opened?.resume && app.duel.state === opened.state && opened.state.paused) app.togglePause();
  }
  ui.stage.ownerDocument.defaultView.addEventListener('keydown', event => {
    // SHOW-LEADERBOARD: Escape closes the board first and nothing behind it.
    if (boardView && event.code === 'Escape') {
      boardView = null;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const state = app.duel.state;
    const showing = help?.state === state && state.paused;
    const legacyHelp = event.code === 'KeyH' && !app.duel.featureFlags?.enabled?.('controls-setup');
    if (!eventIsRunning(state) || !legacyHelp && !(event.code === 'Escape' && showing)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (showing) return closeHelp();
    help = {state, resume: !state.paused};
    if (help.resume) app.togglePause();
    playBowlHudCue(app, 'bowl.card.open');
  }, {capture: true, signal: app._inputEvents?.signal});

  function trickCard(state) {
    const show = state.bowlNight ?? arenaShow(state);
    const landed = show.trickKinds, options = promptOptions();
    return `<section class="bowl-panel bowl-trick-card" role="dialog" aria-modal="true" aria-labelledby="bowl-title">
      <h2 id="bowl-title">Trick card</h2>
      <ul>${BOWL_TRICK_GUIDE.map(entry => `<li>${bowlTrickEntryMarkup(entry, landed.includes(entry.kind), options)}</li>`).join('')}</ul>
      ${state.bowlTow ? say(bowlTowControlLine(options)) : ''}
      ${secretCardMarkup(show.foundTricks, options)}
      <footer>${button(help.resume ? 'Keep driving' : 'Back to pause', 'show-night-tricks-close', '', true)}</footer>
    </section>`;
  }

  function openingCard() {
    const choices = app.showNightChoices?.(), offer = choices?.offerSchool && openingNight === 1;
    const definition = SHOW_NIGHTS[openingNight - 1];
    const featured = featuredBowlTricks(openingNight), options = promptOptions();
    const illustrations = featured.flatMap(kind => BOWL_TRICK_GUIDE.filter(entry => entry.kind === kind))
      .map(entry => `<li>${bowlTrickEntryMarkup({...entry, points: ''}, false, options)}</li>`).join('');
    return `<section class="bowl-panel bowl-opening${offer ? ' bowl-school-offer' : ''}" role="dialog" aria-modal="true" aria-labelledby="bowl-title">
      <h2 id="bowl-title">${escapeHTML(definition.name)}</h2>
      ${bowlOpeningLines(openingNight, choices?.lent).map(line => `<p class="bowl-mo">${escapeHTML(line)}</p>`).join('')}
      ${say(definition.events.map(event => BOWL_EVENT_NAMES[event]).join(' · '))}
      ${featured.length ? say('These tricks pay double tonight.') : ''}
      ${illustrations ? `<ul>${illustrations}</ul>` : ''}
      ${featured.includes('doubles') ? say('Hold the trick key through the second turn to earn double points.') : ''}
      ${offer ? say('First time here? Come to Trick School first.') : ''}
      <footer>${offer ? button('Trick School', 'show-night-school', '', true) : ''}
        ${button(offer ? 'Not now' : 'Start the night', 'show-night-confirm', '', !offer)}
        ${button('Back to nights', 'show-night-back')}</footer>
    </section>`;
  }

  function picker() {
    const choices = app.showNightChoices?.();
    if (!choices) return '';
    level ??= choices.level;
    const rows = choices.nights.map(entry => {
      const definition = SHOW_NIGHTS[entry.night - 1];
      const line = entry.state === 'won' ? WORDS.pickNightWon(entry.night) : entry.state === 'open' ? WORDS.pickNightOpen(entry.night)
        : entry.state === 'locked' ? WORDS.pickNightLocked(entry.night) : WORDS.pickNightLater;
      const start = ['open', 'won'].includes(entry.state)
        ? button(WORDS.pickStart(entry.night), 'show-night-start', ` data-night="${entry.night}"`, entry.state === 'open') : '';
      return `<li class="bowl-night-row" data-night-state="${entry.state}">
        <b>${escapeHTML(definition.name)}</b><div>${say(definition.newTonight)}${say(line)}</div>${start}</li>`;
    }).join('');
    const levels = LEVELS.map(([id, label]) =>
      `<button type="button" class="choice${id === level ? ' on' : ''}" data-action="show-night-level" data-level="${id}" aria-pressed="${id === level}">${label}</button>`).join('');
    // BOWL-INSANE-MODE: one switch beside the list of nights.
    const insane = choices.insane === undefined ? ''
      : `<div class="bowl-insane"><button type="button" class="choice${choices.insane ? ' on' : ''}" data-action="show-night-insane" aria-pressed="${choices.insane}">${BOWL_INSANE_LINES.button(choices.insane)}</button>${say(BOWL_INSANE_LINES.note)}</div>`;
    return `<section class="bowl-panel" role="dialog" aria-modal="true" aria-labelledby="bowl-title"><header><p class="eyebrow">THE BOWL</p><h2 id="bowl-title">${WORDS.pickTitle}</h2></header>${say(WORDS.pickIntro)}${say(choices.lent ? WORDS.pickTruckLent : WORDS.pickTruckOwned)}<div class="segmented" role="group" aria-label="How hard the show is">${levels}</div>${insane}<ol class="bowl-nights">${rows}</ol>${choices.message ? `<p class="bowl-message" role="status">${escapeHTML(choices.message)}</p>` : ''}${say(BOWL_TURN_LINES.pickerNote)}<footer>${button('Trick School', 'show-night-school')}${button(BOWL_TURN_LINES.pickerButton, 'show-turns-open')}${button(BOARD_LINES.openButton, 'show-board-open')}${button(WORDS.closeButton, 'show-night-close')}</footer></section>`;
  }

  function lessonPanel(state, visible) {
    if (!visible) {
      if (schoolPanel) { schoolPanel.hidden = true; schoolPanel.style.display = 'none'; }
      return;
    }
    if (!schoolPanel) {
      schoolPanel = ui.stage.ownerDocument.createElement('section');
      schoolPanel.className = 'bowl-hud bowl-panel bowl-school-lesson';
      schoolPanel.setAttribute('aria-label', 'Trick School');
      Object.assign(schoolPanel.style, {left: '14px', transform: 'none',
        width: 'min(340px, 47vw)', minWidth: '0', padding: '10px 14px', zIndex: '5'});
      ui.stage.append(schoolPanel);
    }
    schoolPanel.hidden = false;
    schoolPanel.style.display = 'block';
    const show = state.bowlNight, {lesson: kind, schoolReason} = show.event;
    const lesson = BOWL_SCHOOL_LESSONS.find(item => item.kind === kind);
    const guide = BOWL_TRICK_GUIDE.find(entry => entry.kind === kind);
    const done = BOWL_SCHOOL_LESSONS.filter(item => show.school.completed.includes(item.kind))
      .map(item => BOWL_TRICK_GUIDE.find(entry => entry.kind === item.kind).name);
    const options = promptOptions();
    const why = schoolReason?.until > show.clock ? bowlLessonReason(schoolReason, options) : '';
    const key = [kind, done.join(','), why, state.bowlSchoolSavePending, promptKey(options)].join('|');
    if (renderedLesson !== key) {
      renderedLesson = key;
      const instruction = lesson && guide ? bowlLessonInstruction(lesson, guide, options) : '';
      const content = lesson && guide
        ? `<div class="bowl-school-move">${bowlTrickEntryMarkup({...guide, points: ''}, false, options)}</div>${say(lesson.meaning)}${instruction ? say(instruction) : ''}`
        : moLine('school.done');
      const hook = state.bowlTow ? `<small>${escapeHTML(bowlTowControlLine(options))}</small>` : '';
      schoolPanel.innerHTML = `<b class="bowl-hud-event">TRICK SCHOOL</b><p class="bowl-hud-gate" hidden></p>${content}${hook}
        ${done.length ? `<small aria-label="Completed lessons">${done.map(name => '✓ ' + escapeHTML(name)).join(' · ')}</small>` : ''}
        ${why ? `<p role="status">${escapeHTML(why)}</p>` : ''}
        ${state.bowlSchoolSavePending ? say('Your lesson progress is waiting to be saved.') : ''}
        <footer>${button('Back to nights', 'show-night-pick')}</footer>`;
    }
    const gate = schoolPanel.querySelector('.bowl-hud-gate'), label = bowlGateLabel(state);
    if (gate.textContent !== label) gate.textContent = label;
    gate.hidden = !label;
  }

  function leaveButtons() {
    const run = app.showNightRun?.();
    return (run?.from === 'yard' ? button(WORDS.yardButton, 'show-night-leave', ' data-to="yard"') : '') +
      button(WORDS.menuButton, 'show-night-leave', ' data-to="menu"');
  }

  function eventGuide(event) {
    if(event!=='scrapasaurus')return '';
    const truck='<path fill="#e2d2aa" d="M8 35h14l4-9h16l8 9h5v8H8z"/><g fill="#252522" stroke="#e2d2aa"><circle cx="18" cy="43" r="5"/><circle cx="44" cy="43" r="5"/></g>';
    const box='<rect x="77" y="21" width="21" height="15" fill="#e8ab38"/><circle cx="88" cy="17" r="5" fill="none" stroke="#ddd5bb" stroke-width="3"/>';
    const pictures=[
      [truck+'<path d="M101 40L57 28l3 21z" fill="#ff832d"/>','Get away from its head when its chest glows.'],
      [truck+box+'<path d="M52 32L86 17" stroke="#e8d181" stroke-dasharray="3 2"/>','When it sags, face the glowing box and press F to hook it.'],
      ['<g transform="translate(66 0) scale(-1 1)">'+truck+'</g>'+box+'<path d="M56 35l30-18" stroke="#e8d181" stroke-width="2"/>','Drive away and pull, holding Space when it pulls you back.'],
    ];
    return '<div class="bowl-rex-guide">'+pictures.map(([picture,line])=>
      '<p><svg width="108" height="52" viewBox="0 0 108 52" aria-hidden="true">'+picture+'</svg> '+escapeHTML(line)+'</p>').join('')+'</div>';
  }

  function paintJumpFade(resetIn) {
    if (resetIn == null) {
      if (jumpFade) jumpFade.hidden = true;
      return;
    }
    if (!jumpFade) {
      jumpFade = ui.stage.ownerDocument.createElement('div');
      jumpFade.setAttribute('aria-hidden', 'true');
      Object.assign(jumpFade.style, {position: 'absolute', inset: '0', background: '#150e0b',
        pointerEvents: 'none', zIndex: '8'});
      ui.stage.append(jumpFade);
    }
    jumpFade.hidden = false;
    jumpFade.style.opacity = String(Math.max(0, Math.min(1, 4 * Math.min(resetIn, 1 - resetIn))));
  }

  // BOWL-TOW: what Big Mo paid for a rival dragged up into the crowd, and whether it is still to be saved.
  function towBonusLine(bonus) {
    if (!bonus) return null;
    const paid = WORDS.towBonus(BOWL_RIVALS[bonus.rival]?.name, bonus.scrap);
    return app.showNightRun?.()?.towBonusUnsaved ? `${paid} ${WORDS.towBonusUnsaved(bonus.scrap)}` : paid;
  }

  function eventCard(state) {
    const show = state.bowlNight, result = show.lastResult, name = BOWL_EVENT_NAMES[result.event] ?? result.event;
    const next = BOWL_EVENT_NAMES[SHOW_NIGHTS[show.night - 1].events[show.show.eventIndex]];
    const standalone = !!show.singleEvent;
    const lines = [result.event === 'sideBySide' ? WORDS.eventRace(result.won, BOWL_RIVALS[result.rival]?.name)
      : result.event === 'lastTruckRolling' ? WORDS.eventKnockouts(result) // BOWL-RIVALS
        : result.event === 'carCrush' ? WORDS.eventCrush(result) : result.bestGo ? WORDS.eventJump(result) : null,
      result.fullHouse ? WORDS.eventFullHouse(result.fullHouseBonus) : null, WORDS.eventScore(result.score),
      towBonusLine(result.towBonus),
      result.won ? standalone ? null : WORDS.eventNext(next) : WORDS.eventRetry(name)].filter(Boolean);
    const advance = standalone && result.won ? '' : button(result.won ? WORDS.nextButton : WORDS.retryButton, 'show-night-next', '', true);
    const leaveNote = standalone ? '' : say(WORDS.leaveNote);

    if (result.event === 'scrapasaurus') lines.unshift(...WORDS.eventRex(result)); // BOWL-REX-FIGHT
    const freestyleLoss = !result.won && result.event === 'freestyle' ? show.event.freestyleLines?.lost : undefined;
    const resultLine = moLine(`event.${result.won ? 'won' : 'lost'}.${result.event}`, freestyleLoss);
    return `<section class="bowl-panel bowl-result" role="dialog" aria-modal="true" aria-labelledby="bowl-title" data-bowl-result="${result.won ? 'won' : 'lost'}"><header><p class="eyebrow">NIGHT ${show.night} · ${escapeHTML(name.toUpperCase())}</p><h2 id="bowl-title">${result.won ? WORDS.eventWonTitle : WORDS.eventLostTitle}</h2></header>${resultLine}${lines.map(say).join('')}${eventGuide(result.won ? SHOW_NIGHTS[show.night-1].events[show.show.eventIndex] : result.event)}<footer>${advance}${button(WORDS.leaveButton, 'show-night-leave', ` data-to="${app.showNightRun?.()?.from === 'yard' ? 'yard' : 'menu'}"`)}</footer>${leaveNote}</section>`;
  }

  function nightCard(state) {
    const result = state.bowlNight.result, settled = app.showNightRun?.()?.settled, last = state.bowlNight.lastResult;
    // The night ends on its last event, so its results also say how that event ended (BOWL-RIVALS).
    const lines = [...(last?.event === 'lastTruckRolling' ? [WORDS.eventKnockouts(last)]
      : last?.event === 'sideBySide' ? [WORDS.eventRace(true, BOWL_RIVALS[last.rival]?.name)] : []), WORDS.nightTotal(result.score)];
    if (settled?.purse > 0) lines.push(WORDS.nightPurse(settled.purse));
    else if (settled?.alreadyPaid) lines.push(WORDS.nightPurseAlready);
    if (settled?.saved === false || settled?.ok === false) {
      lines.push(settled.purse > 0 ? WORDS.nightPurseUnsaved : WORDS.nightResultsUnsaved);
    }
    const wild = result.insane === true;
    for (const event of settled?.bests || []) lines.push((wild ? WORDS.nightBestInsane : WORDS.nightBest)(BOWL_EVENT_NAMES[event] ?? event));
    lines.push(...boardStandingLines(app.showBoard, app.player.name, settled?.bests, {insane: wild}));
    if (state.bowlNight.secretHint) lines.push('Secret trick hint: ' + state.bowlNight.secretHint);
    if (state.bowlNight.foundTricks?.length === 7) lines.push('You found all seven secret tricks.');
    if (result.lent) lines.push(WORDS.nightTruckBack);

    if (last?.rexPoints) lines.push(WORDS.eventRexPoints(last.rexPoints));
    if (result.towBonus) lines.push(towBonusLine(result.towBonus));
    if (result.events.some(entry => entry.event === 'scrapasaurus')) lines.push(WORDS.eventRexYard); // BOWL-REX-FIGHT
    return `<section class="bowl-panel bowl-result" role="dialog" aria-modal="true" aria-labelledby="bowl-title" data-bowl-result="night"${fireworksSince(state) != null ? ' data-fireworks' : ''}><header><p class="eyebrow">THE BOWL</p><h2 id="bowl-title">${WORDS.nightTitle(result.night)}</h2></header>${moLine('night.won')}${moLine(`rex.seen.${result.night}`)}<ul class="bowl-scores">${result.events.map(entry => `<li><span>${escapeHTML(BOWL_EVENT_NAMES[entry.event] ?? entry.event)}</span><b>${entry.score.toLocaleString()}</b></li>`).join('')}</ul>${lines.map(say).join('')}<footer>${button(WORDS.pickButton, 'show-night-pick', '', true)}${leaveButtons()}</footer></section>`;
  }

  return {
    // The parts of the screen that change what the modal layer shows.
    key(state) {
      const show = night();
      const prompts = openingNight || help?.state === state ? promptKey(promptOptions()) : '';
      const insane = pickerFrom && app.showNightInsane?.() ? 'insane' : '';
      return `${state.status}:${pickerFrom ?? ''}:${openingNight ?? ''}:${level ?? ''}:${show?.phase ?? ''}:${show?.challengeOpening ?? ''}:${show?.attempts.length ?? ''}:${app.showNightRun?.()?.settled?.saved ?? ''}:${app.showNightRun?.()?.settled ? 'paid' : ''}:${resultReady(show)}:${help?.state === state}:${turns.key(state)}:${prompts}:${boardView?.event ?? ''}:${app.showBoard?.version ?? ''}:${insane}`;
    },
    modal(state, {yardActive = false} = {}) {
      if (state.bowlNight?.challenge && (state.bowlNight.challengeOpening ||
          state.status === 'bowl_break' && resultReady(state.bowlNight))) return challengeCard(state);
      if (state.status === 'bowl_weapon_pick') {
        const picks = state.bowlNight.event.weaponChoices.map(id => {
          const weapon = SHOW_WEAPONS[id];
          return `<li><span aria-hidden="true">${WEAPON_PICTURES[id] ?? weapon.picture}</span> ${button(weapon.name, 'show-night-weapon', ` data-weapon="${id}"`)}${say(weapon.line)}</li>`;
        });
        return `<section class="bowl-panel" role="dialog" aria-modal="true" aria-labelledby="bowl-title"><h2 id="bowl-title">Choose your show weapon</h2><p>Use F in Last Truck Rolling.</p><ul class="bowl-weapon-picks">${picks.join('')}</ul></section>`;
      }
      if (eventIsRunning(state) && state.paused && help?.state === state) return trickCard(state);
      if (state.bowlNight && state.status === 'bowl_break' && !resultReady(state.bowlNight)) return '';
      // SHOW-LEADERBOARD: the board, from the night picker or from the race leaderboard.
      if (boardView && (state.status === 'menu' || yardActive) && !app.turnShowView?.()) {
        return boardPanel({board: app.showBoard.board, status: app.showBoard.status, event: boardView.event,
          name: app.player.name, escapeHTML});
      }
      if (boardView && state.status !== 'menu' && !yardActive) boardView = null;
      // BOWL-TURNS: a Turn Show, or its setup, has its own screens.
      const turn = turns.modal(state, {yardActive});
      if (turn) { pickerFrom = null; return turn; }
      if (state.bowlNight?.turn || app.turnShowView?.()) return null;
      if (state.bowlNight && state.status === 'bowl_break')
        return state.bowlNight.phase === 'complete' ? nightCard(state) : eventCard(state);
      if (pickerFrom && (state.status === 'menu' || yardActive)) return openingNight ? openingCard() : picker();
      if (pickerFrom && state.status !== 'menu' && !yardActive) { pickerFrom = null; openingNight = null; }
      return null;
    },
    // The race HUD's Show Night part, drawn every frame from the state.
    hud(state) {
      const show = state.bowlNight;
      const fadeUntil = show?.event?.goFadeUntil;
      paintJumpFade(state.paused || fadeUntil == null ? null : fadeUntil - show.clock);
      if (help && (help.state !== state || !state.paused)) help = null;
      const active = !!show && state.status !== 'menu';
      ui.stage.classList.toggle('bowl-night-active', active);
      const watchingFinish = state.status === 'bowl_break' && !resultReady(show);
      const course = app.duel.course;
      const view = !state.paused && (eventIsRunning(state) || watchingFinish) ? bowlHudView(state, course) : null;
      const arenaHud = !state.paused && arenaShow(state) && eventIsRunning(state);
      lessonPanel(state, !!show?.school && !!view);
      const options = view?.event === 'lastTruckRolling' || view?.event === 'scrapasaurus' ? promptOptions() : undefined;
      const strip = arenaHud ? arenaTrickStrip(state)
        : bowlStrip(state, show?.school ? null : view, id => show?.challenge?.id === id ? show.challenge.name : BOWL_RIVALS[id]?.name, options);
      if (strip && show?.event?.go && !show.turn && view.event !== 'bestTrick') {
        strip.gapLabel = `Go ${show.event.go.number} of 3`;
      }
      if (strip && view?.event === 'lastTruckRolling' && state.bowlWeapon?.kind) {
        const weapon = state.bowlWeapon, warning = state.opponents.find(rival => rival.bowlWeapon?.phase === 'tell');
        // BOWL-MISSILE: the mouse works the missile, and it loads on its own clock.
        const missile = weapon.kind === 'missile';
        const use = missile ? 'Right click' : helpBindingName('car', ['interact'], options);
        const wait = missile ? state.bowlMissile?.load ?? 0 : weapon.phase === 'rest' ? Math.max(0, weapon.time) : 0;
        const ready = wait > 0 ? ` · ${wait.toFixed(1)} s` : '';
        strip.gapLabel = warning ? `${BOWL_RIVALS[warning.bowlRival].name}: ${warning.bowlWeapon.kind}!`
          : [use, SHOW_WEAPONS[weapon.kind].name].filter(Boolean).join(' · ') + ready;
      }
      renderHud(state, course, strip, !!(show?.school && view && state.bowlOutside?.gate));
      renderSight(state);
      renderReplay(state);
      soundFireworks(state, app.turnShowView?.());
      soundTowDrag(state);
    },
    // A Show Night button. Returns true when it was one.
    handle(target) {
      const action = target.dataset.action;
      if (action === 'show-night-challenge-begin') return app.beginChallengeBout?.() === true;
      if (action === 'show-night-challenge-again') return app.goAgainChallengeBout?.() === true;
      if (action === 'show-night-weapon') return chooseShowWeapon(app.duel, target.dataset.weapon);
      if (action === 'show-turns-open') { pickerFrom = null; openingNight = null; turns.open(); return true; }
      if (action === 'show-board-open') {
        boardView = {event: ALL_EVENTS};
        // Opening the board also puts a player who already has records on it, and reads what the others have.
        void app.showBoard.sync(app.player.name, bestsOf(app.profile), insaneBestsOf(app.profile)).catch(() => {});
        return true;
      }
      if (action === 'show-board-event') { if (boardView) boardView.event = target.dataset.event; return true; }
      if (action === 'show-board-close') { boardView = null; return true; }
      if (turns.handle(target)) return true;
      if (!action?.startsWith('show-night-')) return false;
      if (action === 'show-night-open') {
        pickerFrom = target.dataset.from === 'yard' ? 'yard' : 'menu';
        openingNight = level = null;
        app.clearShowNightMessage?.();
      } else if (action === 'show-night-close') { pickerFrom = null; openingNight = null; }
      else if (action === 'show-night-level') level = target.dataset.level;
      else if (action === 'show-night-insane') app.setShowNightInsane?.(!app.showNightInsane?.());
      else if (action === 'show-night-start') {
        const selected = Number(target.dataset.night);
        if (!SHOW_NIGHTS[selected - 1]) return false;
        openingNight = selected;
        app.audio?.unlock?.();
        app._showNightCue?.('bowl.night.open');
        clearTimeout(openingSound);
        openingSound = setTimeout(() => {
          if (openingNight === selected) app._showNightCue?.('bowl.night.new');
        }, 650);
      } else if (action === 'show-night-back') openingNight = null;
      else if (action === 'show-night-school') {
        if (app.startBowlSchool?.({from: pickerFrom ?? 'menu'})) {
          pickerFrom = null;
          openingNight = null;
        }
      } else if (action === 'show-night-confirm' && openingNight) {
        if (openingNight === 1 && app.showNightChoices?.()?.offerSchool) app.skipBowlSchoolOffer?.();
        if (app.startShowNight?.(openingNight, {from: pickerFrom ?? 'menu', cpuDifficulty: level})) {
          pickerFrom = null;
          openingNight = null;
        }
      } else if (action === 'show-night-tricks') {
        const state = app.duel.state;
        if (!state.paused || !eventIsRunning(state)) return false;
        help = {state, resume: false};
        playBowlHudCue(app, 'bowl.card.open');
      } else if (action === 'show-night-tricks-close') closeHelp();
      else if (action === 'show-night-next') {
        if (night()?.singleEvent) app.duel.continueBowlNight();
        else app.continueShowNight?.();
      }
      else if (action === 'show-night-leave') { pickerFrom = null; app.leaveShowNight?.(target.dataset.to); }
      else if (action === 'show-night-pick') {
        const from = app.showNightRun?.()?.from ?? 'menu';
        app.leaveShowNight?.(from);
        pickerFrom = from; level = null;
      }
      return true;
    },
  };
}
