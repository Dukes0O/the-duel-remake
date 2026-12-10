import {getEquippedDriverId} from '../drivers.js';
import {getUpgradeLevels, isCarUnlocked, replacePlayerProfile} from '../progression.js';
import {bestsOf, insaneBestsOf} from '../show-board.js';
import {wastelandUnlocked} from '../wasteland-access.js';
import {challengeFor} from './bowl-challengers.js';
import {challengeBankedNight, settleChallengeBout} from './bowl-challenge.js';
import {BOWL_INSANE_LINES, BOWL_SOUND_CUES} from './bowl-lines.js';
import {SHOW_TRUCK, bowlNightPlayable, settleShowNight} from './bowl-night.js';
import {insaneSwitchOn} from './bowl-insane.js';
import {bowlInsaneChoice, bowlSchoolRecord, bowlTowBonusPaid, foundBowlTricks, holdsBowlRecord, payBowlTowBonus, recordBowlSchool, recordBowlSecret,
  setBowlInsane} from './bowl-save.js';
import {beginGo, createTurnShow, currentTurn, noteSettled, passKeyboard, recordGo,
  settleTurnGo, turnScoreboard, turnShowNights} from './bowl-turns.js';

export function createBowlController(host) {
  return new BowlController(host);
}

class BowlController {
  constructor(host) {
    this.host = host;
    this._bowlRun = null;
    this._turnShow = null;
    this._turnShowLeft = false;
    this._turnPassing = false;
    this._showNightMessage = '';
    this._pendingSecrets = new Map();
    this._pendingBowlSchool = new Map();
    this._pendingInsane = new Map();
    this._pendingTowBonus = new Map();
  }

  // Show Night opens with the Wasteland's easter egg (SHOW-NIGHT-EGG-LOCK). The active player must have found the gate,
  // or already hold a Show Night record, so nobody who played before loses it. Nothing here writes to a save.
  showNightAvailable() {
    if (this.host._switches().enabled('titan-bowl') !== true) return false;
    const profile = this.host.profile;
    return wastelandUnlocked(profile) || holdsBowlRecord(profile);
  }

  // A driver who has no Titan borrows the show's truck for the race only.
  showNightChoices() {
    if (!this.showNightAvailable()) return null;
    const host = this.host;
    host._refreshPlayer();
    const savedWins = host.profile.bowl?.nightsWon;
    const won = new Set((Array.isArray(savedWins) ? savedWins : []).filter(Number.isSafeInteger));
    const nights = [1, 2, 3, 4, 5].map(night => {
      if (!bowlNightPlayable(night)) return {night, state: 'later'};
      if (won.has(night)) return {night, state: 'won'};
      return {night, state: night === 1 || won.has(night - 1) ? 'open' : 'locked'};
    });
    const school = this._bowlSchoolForDriver();
    this._flushInsane(host.player.id);
    return {
      nights, lent: !isCarUnlocked(host.profile, SHOW_TRUCK), level: host.cpuDifficulty,
      message: this._showNightMessage || '', offerSchool: !won.size && !school.offered,
      ...(this.insaneAvailable() ? {insane: this.showNightInsane()} : {}),
    };
  }

  // BOWL-INSANE-MODE: the switch on the Show Night screen, one choice for each player.
  insaneAvailable() {
    return this.showNightAvailable() && insaneSwitchOn(this.host._switches());
  }

  showNightInsane() {
    if (!this.insaneAvailable()) return false;
    return this._pendingInsane.get(this.host.player.id) ?? bowlInsaneChoice(this.host.profile);
  }

  setShowNightInsane(on) {
    const host = this.host;
    if (!this.insaneAvailable() || this._turnShow || host.duel.state.bowlNight || typeof on !== 'boolean' ||
        (host.duel.state.status !== 'menu' && !host.isYardHomeActive())) return false;
    this._pendingInsane.set(host.player.id, on);
    this._showNightMessage = this._flushInsane(host.player.id) ? '' : BOWL_INSANE_LINES.unsaved;
    return true;
  }

  _flushInsane(id) {
    if (!this._pendingInsane.has(id)) return true;
    const on = this._pendingInsane.get(id);
    const durable = this._durableBowlOwner(id);
    if (!durable) return false;
    const {registry, owner} = durable;
    const edit = setBowlInsane(owner.profile, on);
    if (!edit.ok) return false;
    const saved = this.host._saveProfile({
      registry: edit.changed ? replacePlayerProfile(registry, id, edit.profile) : registry,
      changed: edit.changed,
      mergeUnsaved: profile => setBowlInsane(profile, on).profile,
    });
    if (!saved) return false;
    this._pendingInsane.delete(id);
    return true;
  }

  clearShowNightMessage() {
    this._showNightMessage = '';
    this.retryTowBonus();
  }

  skipBowlSchoolOffer() {
    const host = this.host;
    if (!this.showNightAvailable() || this._turnShow || host.duel.state.bowlNight ||
        (host.duel.state.status !== 'menu' && !host.isYardHomeActive())) return false;
    return this._rememberBowlSchool();
  }

  startBowlSchool({from = 'menu'} = {}) {
    const host = this.host;
    if (!this.showNightAvailable() || this._turnShow) return false;
    if (host.duel.state.status !== 'menu' && !host.isYardHomeActive()) return false;
    if (host.duel.state.status !== 'menu') host.returnToMenu();
    if (!this._launchBowlNight(1, {from, school: true})) return false;
    host.duel.state.bowlSchoolSavePending = !this._rememberBowlSchool();
    return true;
  }

  showNightRun() {
    const run = this._bowlRun;
    return run && run.playerId === this.host.player.id ? run : null;
  }

  startShowNight(night, {from = 'menu', cpuDifficulty} = {}) {
    if (this._turnShow) return false;
    const entry = this.showNightChoices()?.nights.find(item => item.night === night);
    if (!entry || !['open', 'won'].includes(entry.state)) return false;
    const host = this.host;
    if (host.duel.state.status !== 'menu' && !host.isYardHomeActive()) return false;
    if (host.duel.state.status !== 'menu') host.returnToMenu();
    return this._launchBowlNight(night, {from, cpuDifficulty});
  }

  startChallengeBout(challengerId, {from = 'menu', playerId = this.host.player.id} = {}) {
    const host = this.host;
    if (!this.showNightAvailable() || host._switches().enabled('show-night-challenge') !== true ||
        !['story-choices', 'save-points'].every(flag => host._switches().enabled(flag) === true) ||
        this._turnShow || playerId !== host.player.id || !['menu', 'yard'].includes(from) ||
        host.duel.state.status !== 'menu' && !host.isYardHomeActive()) return false;
    host._refreshPlayer();
    const row = challengeFor(host.profile, challengerId, host.cpuDifficulty);
    if (!row) return false;
    const challenge = {...row, bankedNight: challengeBankedNight(host.profile),
      firstBout: !(host.profile.story?.ledger?.marks ?? []).some(mark => mark.startsWith('challenge/'))};
    if (host.duel.state.status !== 'menu') host.returnToMenu();
    if (!this._launchBowlNight(row.night, {from, eventIndex: row.eventIndex, challenge, insane: false})) return false;
    host.duel.state.bowlNight.challengeOpening = true;
    host.duel.state.paused = true;
    host._showNightCue('bowl.night.open');
    return true;
  }

  beginChallengeBout() {
    const run = this.showNightRun(), state = this.host.duel.state;
    if (!run?.challenge || run.runId !== this.host.runId || !state.bowlNight?.challengeOpening) return false;
    state.bowlNight.challengeOpening = false;
    state.paused = false;
    this.host._resetKeyboardInput();
    return true;
  }

  goAgainChallengeBout() {
    const host = this.host, run = this.showNightRun(), night = host.duel.state.bowlNight;
    if (!run?.challenge || run.runId !== host.runId || night?.phase !== 'challenge') return false;
    if (!run.settled?.saved) this._settleChallengeBout(night.result, host.duel.state);
    if (!run.settled?.saved) return false;
    const {challenge, from} = run;
    host.returnToMenu();
    return this.startChallengeBout(challenge, {from});
  }

  // One run for the active player, either a whole night or one Turn Show go.
  _launchBowlNight(night, {from = 'menu', cpuDifficulty, eventIndex = 0, turn = null, school = false, insane = null, challenge = null} = {}) {
    const host = this.host;
    host._refreshPlayer();
    const owned = isCarUnlocked(host.profile, SHOW_TRUCK);
    host._prepareBowlRace(SHOW_TRUCK);
    this._flushTowBonus(host.player.id);
    const started = host.duel.startBowlNight({
      night, owned, foundTricks: this.foundTricksForDriver(), upgrades: getUpgradeLevels(host.profile, SHOW_TRUCK),
      playerId: host.player.id, driverId: getEquippedDriverId(host.profile), difficulty: host.difficulty,
      cpuDifficulty: ['easy', 'medium', 'hard'].includes(cpuDifficulty) ? cpuDifficulty : host.cpuDifficulty,
      seed: 1989, eventIndex, turn, challenge, school: school ? this._bowlSchoolForDriver() : null,
      insane: insane ?? this.showNightInsane(),
      towBonusPaid: bowlTowBonusPaid(host.profile, night) || !!this._pendingTowBonus.get(host.player.id)?.has(night),
    });
    if (!started) return false;
    this._bowlRun = {
      runId: host.runId, playerId: host.player.id, night, from: from === 'yard' ? 'yard' : 'menu',
      settled: null, turn: !!turn, school, ...(challenge ? {challenge: challenge.id} : {}),
    };
    if (!school) host.duel.state.bowlSchoolSavePending = !this._flushBowlSchool(host.player.id);
    return true;
  }

  continueShowNight() {
    const host = this.host;
    if (!this.showNightRun() || this._bowlRun.runId !== host.runId) return false;
    host._resetKeyboardInput();
    return host.duel.continueBowlNight();
  }

  leaveShowNight(to = 'menu') {
    const host = this.host;
    if (!host.duel.state.bowlNight) return false;
    host.returnToMenu();
    if (to === 'yard' && host.wastelandUnlocked()) host.visitWasteland({arrived: true});
    return true;
  }

  // BOWL-TOW: Big Mo's bonus for a rival dragged into the crowd, saved to the driver's own wallet as it is earned.
  // A save that fails is kept and tried again; bowl-save.js pays each night's bonus once.
  payTowBonus(state, bonus) {
    const host = this.host, run = this.showNightRun(), night = state?.bowlNight;
    if (!night?.insane || night.school || !run || run.school || run.runId !== host.runId || state !== host.duel.state ||
        state.playerId !== run.playerId || night.towBonus?.rival !== bonus?.rival) return false;
    const pending = this._pendingTowBonus.get(run.playerId) ?? new Set();
    this._pendingTowBonus.set(run.playerId, pending.add(night.night));
    run.towBonusUnsaved = !this._flushTowBonus(run.playerId);
    return true;
  }

  _flushTowBonus(id) {
    const nights = [...(this._pendingTowBonus.get(id) ?? [])];
    if (!nights.length) return true;
    const durable = this._durableBowlOwner(id);
    if (!durable) return false;
    const {registry, owner} = durable;
    let updated = owner.profile;
    for (const night of nights) {
      const edit = payBowlTowBonus(updated, night);
      if (!edit.ok) return false;
      updated = edit.profile;
    }
    const saved = this.host._saveProfile({
      registry: replacePlayerProfile(registry, id, updated),
      changed: updated !== owner.profile,
      mergeUnsaved: profile => nights.reduce((current, night) => payBowlTowBonus(current, night).profile, profile),
    });
    if (!saved) return false;
    this._pendingTowBonus.delete(id);
    if (this._bowlRun?.playerId === id) this._bowlRun.towBonusUnsaved = false;
    return true;
  }

  // Only the player at the wheel can be written to, so a bonus still waiting is tried again for whoever that is.
  retryTowBonus() {
    const id = this.host.player?.id;
    if (this._pendingTowBonus.has(id)) this._flushTowBonus(id);
  }

  towBonusPending(id) { return this._pendingTowBonus.has(id); }

  // Save the purse and records once for the run that earned them.
  _settleShowNight(result, state) {
    if (this._bowlRun?.challenge) return this._settleChallengeBout(result, state);
    const host = this.host;
    const run = this._bowlRun;
    if (!run || run.settled || run.runId !== host.runId || state !== host.duel.state ||
        state.playerId !== host.player.id || run.playerId !== host.player.id ||
        result?.playerId !== host.player.id) return false;
    this._flushTowBonus(host.player.id);
    host._refreshPlayer();
    const {profile, ...outcome} = settleShowNight(host.profile, result);
    let saved = true;
    if (outcome.changed) {
      host.profile = profile;
      saved = host._saveProfile();
    }
    run.settled = {...outcome, saved};
    if (outcome.purse > 0) host._showNightCue('bowl.purse');
    this._shareBests(saved);
    return true;
  }

  _settleChallengeBout(result, state) {
    const host = this.host, run = this.showNightRun(), night = state?.bowlNight;
    if (!run?.challenge || run.settled?.saved || run.runId !== host.runId || state !== host.duel.state ||
        state.playerId !== run.playerId || result?.playerId !== run.playerId ||
        result !== night?.result || night.phase !== 'challenge' || result.challengerId !== run.challenge) return false;
    const durable = this._durableBowlOwner(run.playerId);
    if (!durable) { run.settled = {saved: false, purse: 0}; return false; }
    const edit = settleChallengeBout(durable.owner.profile, result);
    if (!edit.ok) { run.settled = {...edit, saved: false}; return false; }
    const saved = host._saveProfile({registry: replacePlayerProfile(durable.registry, run.playerId, edit.profile),
      changed: edit.changed, mergeUnsaved: profile => settleChallengeBout(profile, result).profile});
    const {profile, ...outcome} = edit;
    run.settled = {...outcome, saved};
    if (saved && outcome.purse > 0) host._showNightCue('bowl.purse');
    this._shareBests(saved);
    return saved;
  }

  // SHOW-LEADERBOARD: the player's saved bests go to the board everyone on this laptop shares. A failure is no loss: the
  // next save or the next opening of the board sends the whole set again.
  _shareBests(saved) {
    const host = this.host, bests = bestsOf(host.profile), insane = insaneBestsOf(host.profile);
    if (saved !== false && host.showBoard && (Object.keys(bests).length || Object.keys(insane).length))
      host.showBoard.submit(host.player.name, bests, insane).catch(() => {});
  }

  _showNightCue(id) {
    const cue = BOWL_SOUND_CUES[id];
    const audio = this.host.audio;
    if (!cue || audio?.muted || audio?.context?.state !== 'running') return;
    try { audio._playCue(cue); } catch { /* A missing sound is harmless. */ }
  }

  // Two to four players share the keyboard. Each go starts with its driver
  // active and saves only to that driver's profile.
  turnShowChoices(pickedIds = []) {
    if (!this.showNightAvailable()) return null;
    const host = this.host;
    if (host.duel.state.status === 'menu') host._refreshPlayers();
    const players = host.players.players.map(player => ({id: player.id, name: player.name}));
    const picked = (Array.isArray(pickedIds) ? pickedIds : []).filter(id => players.some(player => player.id === id));
    const profiles = picked.map(id => host.players.players.find(player => player.id === id).profile);
    return {players, picked, nights: turnShowNights(profiles), level: host.cpuDifficulty,
      ...(this.showNightInsane() ? {insane: true} : {})};
  }

  turnShowView() {
    const show = this._turnShow;
    if (!show) return null;
    return {show, turn: currentTurn(show), board: turnScoreboard(show), lastGo: show.goes.at(-1) ?? null};
  }

  startTurnShow(night, playerIds, {cpuDifficulty} = {}) {
    if (!this.showNightAvailable() || this._turnShow) return false;
    const host = this.host;
    if (host.duel.state.status !== 'menu' && !host.isYardHomeActive()) return false;
    if (host.duel.state.status !== 'menu') host.returnToMenu();
    host._refreshPlayers();
    const ids = Array.isArray(playerIds) ? playerIds : [];
    const players = ids.map(id => host.players.players.find(player => player.id === id)).filter(Boolean)
      .map(player => ({id: player.id, name: player.name, profile: player.profile}));
    if (players.length !== ids.length) return false;
    const created = createTurnShow({
      night, players, hostId: host.player.id, insane: this.showNightInsane(),
      cpuDifficulty: ['easy', 'medium', 'hard'].includes(cpuDifficulty) ? cpuDifficulty : host.cpuDifficulty,
    });
    if (!created.ok) return false;
    this._turnShow = created.show;
    return this._handOver();
  }

  _handOver() {
    const host = this.host;
    const turn = currentTurn(this._turnShow);
    if (!turn || this._turnShow.phase !== 'handoff') return false;
    if (host.duel.state.status !== 'menu') {
      this._turnPassing = true;
      try { host.returnToMenu(); } finally { this._turnPassing = false; }
    }
    if (host.player.id !== turn.playerId && !host.selectPlayer(turn.playerId)) {
      this._endTurnShow();
      return false;
    }
    host._resetKeyboardInput();
    host._showNightCue('bowl.turn.up');
    return true;
  }

  beginTurn() {
    const host = this.host;
    const show = this._turnShow, turn = currentTurn(show);
    if (!turn || show.phase !== 'handoff' || host.duel.state.status !== 'menu') return false;
    if (host.player.id !== turn.playerId && !host.selectPlayer(turn.playerId)) return false;
    const started = beginGo(show);
    if (!started.ok) return false;
    if (!this._launchBowlNight(show.night, {
      cpuDifficulty: show.cpuDifficulty, eventIndex: turn.eventIndex, turn: {driver: turn.name},
      insane: show.insane === true,
    })) return false;
    this._turnShow = started.show;
    return true;
  }

  _recordTurnGo(result, state) {
    const host = this.host;
    const show = this._turnShow, run = this._bowlRun, turn = currentTurn(show);
    if (!show || show.phase !== 'driving' || !run?.turn || run.runId !== host.runId ||
        state !== host.duel.state || !turn || state.playerId !== turn.playerId ||
        host.player.id !== turn.playerId || run.playerId !== turn.playerId) return false;
    this.retryTowBonus();
    const recorded = recordGo(show, {...result, lent: state.bowlNight.lent === true});
    if (!recorded.ok) return false;
    this._turnShow = recorded.show;
    host._refreshPlayer();
    const {profile, ...outcome} = settleTurnGo(host.profile, recorded.show, recorded.go, host.player.id);
    let saved = true;
    if (outcome.changed) {
      host.profile = profile;
      saved = host._saveProfile();
    }
    this._turnShow = noteSettled(this._turnShow, recorded.go.index, {...outcome, saved});
    if (outcome.purse > 0) host._showNightCue('bowl.purse');
    this._shareBests(saved);
    return true;
  }

  passTurnKeyboard() {
    const host = this.host;
    const show = this._turnShow;
    if (!show || show.phase !== 'result' || host.duel.state.status !== 'bowl_break') return false;
    const passed = passKeyboard(show);
    if (!passed.ok) return false;
    this._turnShow = passed.show;
    if (passed.show.phase === 'handoff') return this._handOver();
    this._turnPassing = true;
    try { host.returnToMenu(); } finally { this._turnPassing = false; }
    this._selectTurnHost();
    host._showNightCue('bowl.turn.winner');
    return true;
  }

  leaveTurnShow() {
    if (!this._turnShow) return false;
    if (this.host.duel.state.status !== 'menu') {
      this.host.returnToMenu();
      return true;
    }
    this._endTurnShow();
    return true;
  }

  _selectTurnHost() {
    const host = this.host;
    const hostId = this._turnShow?.hostId;
    if (hostId && host.player.id !== hostId && host.duel.state.status === 'menu') host.selectPlayer(hostId);
  }

  _endTurnShow() {
    if (!this._turnShow) return;
    this._selectTurnHost();
    this._turnShow = null;
  }

  // A fresh press starts the go without holding that key down for driving.
  _turnHandoffKey(e) {
    if (this._turnShow?.phase !== 'handoff' || this.host.duel.state.status !== 'menu') return false;
    if (e.repeat) {
      // A key still held from the last screen cannot press READY either.
      e.preventDefault();
      return true;
    }
    if (['Tab', 'Escape', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
      'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(e.code)) return true;
    if (['Enter', 'NumpadEnter', 'Space'].includes(e.code) && e.target?.closest?.('button')) return true;
    e.preventDefault();
    this.beginTurn();
    return true;
  }

  recordSecret(state, kind) {
    if (state.bowlNight?.challenge) return; // The completed bout records its discoveries in the same write as its purse.
    const id = state.playerId;
    const pending = this._pendingSecrets.get(id) ?? new Set();
    pending.add(kind);
    this._pendingSecrets.set(id, pending);
    state.bowlSecretSavePending = !this._flushBowlSecrets(id);
  }

  foundTricksForDriver() {
    const id = this.host.player.id;
    this._flushBowlSecrets(id);
    return [...new Set([...foundBowlTricks(this.host.profile), ...(this._pendingSecrets.get(id) ?? [])])];
  }

  _durableBowlOwner(id) {
    const {status, registry} = this.host.readDurablePlayers();
    if (status !== 'ready' || registry.activePlayerId !== id || this.host.player.id !== id) return null;
    const owner = registry.players.find(player => player.id === id);
    return owner ? {registry, owner} : null;
  }

  _flushBowlSecrets(id) {
    const pending = this._pendingSecrets.get(id);
    if (!pending?.size) return true;
    const durable = this._durableBowlOwner(id);
    if (!durable) return false;
    const {registry, owner} = durable;
    let updated = owner.profile;
    for (const kind of pending) {
      const edit = recordBowlSecret(updated, kind);
      if (!edit.ok) return false;
      updated = edit.profile;
    }
    const saved = this.host._saveProfile({
      registry: replacePlayerProfile(registry, id, updated),
      changed: updated !== owner.profile,
      mergeUnsaved: profile => foundBowlTricks(updated)
        .reduce((current, kind) => recordBowlSecret(current, kind).profile, profile),
    });
    if (!saved) return false;
    this._pendingSecrets.delete(id);
    return true;
  }

  _bowlSchoolForDriver() {
    const id = this.host.player.id;
    this._flushBowlSchool(id);
    const record = bowlSchoolRecord(this.host.profile), pending = this._pendingBowlSchool.get(id);
    return pending ? {offered: true, completed: [...new Set([...record.completed, ...pending.completed])]} : record;
  }

  _rememberBowlSchool(completed = []) {
    const id = this.host.player.id;
    const pending = this._pendingBowlSchool.get(id);
    this._pendingBowlSchool.set(id, {
      offered: true, completed: [...new Set([...(pending?.completed ?? []), ...completed])],
    });
    return this._flushBowlSchool(id);
  }

  _flushBowlSchool(id) {
    const pending = this._pendingBowlSchool.get(id);
    if (!pending) return true;
    const durable = this._durableBowlOwner(id);
    if (!durable) return false;
    const {registry, owner} = durable;
    const edit = recordBowlSchool(owner.profile, pending);
    if (!edit.ok) return false;
    const saved = this.host._saveProfile({
      registry: edit.changed ? replacePlayerProfile(registry, id, edit.profile) : registry,
      changed: edit.changed,
      mergeUnsaved: profile => recordBowlSchool(profile, bowlSchoolRecord(edit.profile)).profile,
    });
    if (!saved) return false;
    this._pendingBowlSchool.delete(id);
    return true;
  }

  recordSchoolTick(state, message) {
    const host = this.host;
    const run = this.showNightRun(), night = state.bowlNight;
    if (!night?.school || !run?.school || run.runId !== host.runId || state !== host.duel.state ||
        state.playerId !== run.playerId || message.playerId !== run.playerId ||
        message.lesson !== night.event?.lesson || !night.school.completed.includes(message.lesson)) return false;
    state.bowlSchoolSavePending = !this._rememberBowlSchool(night.school.completed);
    return !state.bowlSchoolSavePending;
  }

  flushSchoolOnMenuReturn(state) {
    const run = this.showNightRun();
    if (state.bowlNight && run && run.runId === this.host.runId && state.playerId === run.playerId) {
      this._flushBowlSchool(run.playerId);
    }
    delete state.bowlSchoolSavePending;
  }

  clearRun() {
    this.retryTowBonus();
    this._bowlRun = null;
    if (this._turnShow && !this._turnPassing) this._turnShowLeft = true;
  }

  finishMenuReturn() {
    if (this._turnShowLeft) {
      this._turnShowLeft = false;
      this._endTurnShow();
    }
  }
}
