import {CARS, COURSE} from '../config.js';
import {isCourseUnlocked} from '../course-access.js';
import {getEquippedDriverId} from '../drivers.js';
import {getUpgradeLevels, isCarUnlocked} from '../progression.js';
import {DRIVE_LESSON_CORNERS, DRIVE_LINE_ROWS, DRIVE_GEAR_ROWS, DRIVE_SNOW_ROWS, DRIVE_LESSON_STEPS,
  buildInstructorRun, chooseDriveLessonStep, suggestedDriveLessonRun} from './drive-lessons.js';
import {driveLessonAccess, finishDriveLesson} from './drive-lesson-save.js';
import {driveLessonCompletion, driveLessonGhostPose, settleDriveLessonPreparation,
  DRIVE_LESSON_VIEW} from './drive-lesson-ui.js';
import {DRIVE_RADIO_LINES} from './drive-radio-lines.js';
import {createRadioChain} from './radio-voice.js';

const DRIVE_LESSON_TABLES = Object.freeze({
  corner: DRIVE_LESSON_CORNERS, line: DRIVE_LINE_ROWS, gears: DRIVE_GEAR_ROWS, snow: DRIVE_SNOW_ROWS,
});

export function createDriveLessonController(host) {
  return new DriveLessonController(host);
}

class DriveLessonController {
  driveLessonCourse;
  driveLessonCourses;
  driveLessonMarkers;
  driveLessonMessage;
  driveLessonBriefing;
  driveLessonBoardOpen;
  driveLessonRadioText;
  _driveLessonUi;
  _driveLessonPreparing;
  _driveLessonVoice;
  _driveLessonRadioEpoch;
  _driveLessonRadioChain;
  _driveLessonRadioQueue;

  constructor(host) {
    this.host = host;
  }

  drivingLessonsAvailable() {
    return this.host._switches().enabled('driving-lessons') === true;
  }

  driveLessonProps() {
    const host = this.host;
    const run = host.duel.drivingLesson, choices = host.getRaceChoices();
    return {
      corners: DRIVE_LESSON_CORNERS, courses: COURSE,
      cars: Object.entries(CARS).filter(([, car]) => !car.workshop).map(([id, car]) => ({id, name: car.name})),
      ownedCourseIds: COURSE.filter(course => isCourseUnlocked(host.profile, course)).map(course => course.id),
      ownedCarIds: host.profile.unlockedCars, playerId: host.player?.id, progress: host.profile.drivingLessons,
      courseId: this.driveLessonCourse, carId: choices.car, difficulty: choices.difficulty,
      briefing: this.driveLessonBriefing === true, runPlayerId: run?.ownerId,
      lesson: run?.ownerId === host.player?.id ? run.lesson : null,
      lessonSaveFailed: run?.rewarded === true && run.saved === false,
    };
  }

  // The instructor board also offers lessons 2 to 4. The helipad still uses the first lesson's rows.
  driveLessonBoardProps() {
    const host = this.host;
    const engineCurve = host._switches().enabled('engine-curve') === true;
    return {
      ...this.driveLessonProps(), lessonRows: {line: DRIVE_LINE_ROWS, gears: DRIVE_GEAR_ROWS, snow: DRIVE_SNOW_ROWS},
      courseIds: this.driveLessonCourses, engineCurve,
      lessonAccess: Object.fromEntries(['line', 'gears', 'snow'].map(id =>
        [id, driveLessonAccess(host.profile.drivingLessons, id, {engineCurve})])),
    };
  }

  openDrivingLessons() {
    const host = this.host;
    if (!this.drivingLessonsAvailable() || host.duel.state.status !== 'menu' || !host.player?.id) return false;
    this.driveLessonBoardOpen = true;
    this.driveLessonMessage = '';
    this._driveLessonUi?.update();
    return true;
  }

  async startLesson({courseId, lessonId = 'corner', car, difficulty} = {}) {
    const host = this.host;
    host._refreshPlayer();
    const stageIndex = COURSE.findIndex(row => row.id === courseId);
    if (this._driveLessonPreparing || !this.drivingLessonsAvailable() || host.duel.state.status !== 'menu' ||
        !this.driveLessonBoardOpen || !Object.hasOwn(DRIVE_LESSON_TABLES, lessonId) ||
        !DRIVE_LESSON_TABLES[lessonId].some(row => row.courseId === courseId) || !host.player?.id ||
        !isCarUnlocked(host.profile, car) || !['casual', 'pro'].includes(difficulty)) return false;
    if (host.courseRefused(car, courseId, COURSE[stageIndex])) return false;
    const ownerId = host.player.id, driverId = getEquippedDriverId(host.profile);
    const upgrades = getUpgradeLevels(host.profile, car);
    if (host.profile.drivingLessons != null && host.profile.drivingLessons.version !== 1) return false;
    // A later lesson must be open. Completed lessons can be retaken while their required features are on.
    const engineCurve = host._switches().enabled('engine-curve') === true;
    if (lessonId !== 'corner' && (lessonId === 'gears' && !engineCurve ||
        !driveLessonAccess(host.profile.drivingLessons, lessonId, {engineCurve}).open &&
        host.profile.drivingLessons?.done?.[lessonId] !== true)) return false;
    const token = {};
    this._driveLessonPreparing = token;
    const location = {corner: 'corner', line: 'esses', gears: 'stretch', snow: 'snow corner'}[lessonId];
    this.driveLessonMessage = `Instructor is driving the ${location}…`;
    this._driveLessonUi?.update();
    let baseline;
    try {
      baseline = await buildInstructorRun({courseId, car, upgrades, difficulty, driverId, seed: 1989, lessonId});
    } catch (error) {
      if (this._driveLessonPreparing === token) {
        this._driveLessonPreparing = null;
        console.warn('Driving lesson instructor failed', {courseId, car, lessonId, difficulty}, error);
        this.driveLessonMessage = `The instructor can't drive this lesson in the ${CARS[car].name} yet. Try another car.`;
        this._driveLessonUi?.update();
      }
      return false;
    }
    host._refreshPlayer();
    if (this._driveLessonPreparing !== token || !this.drivingLessonsAvailable() || !this.driveLessonBoardOpen ||
        host.duel.state.status !== 'menu' || host.player?.id !== ownerId || !isCarUnlocked(host.profile, car) ||
        getEquippedDriverId(host.profile) !== driverId ||
        JSON.stringify(getUpgradeLevels(host.profile, car)) !== JSON.stringify(upgrades) ||
        host.courseRefused(car, courseId, COURSE[stageIndex]) ||
        lessonId === 'gears' && host._switches().enabled('engine-curve') !== true) {
      settleDriveLessonPreparation(this, token, 'Lesson setup changed. Choose the corner again.');
      this._driveLessonUi?.update();
      return false;
    }
    this._driveLessonPreparing = null;
    this.driveLessonBoardOpen = false;
    this.driveLessonMessage = '';
    host.prepareRace(ownerId);
    const plan = {...baseline, driverId, ownerId, retake: host.profile.drivingLessons?.done?.[lessonId] === true};
    host.audio.unlock();
    host.audio.setPaused(false);
    host.setRacePaint(car);
    this.driveLessonBriefing = true;
    host.duel.startCampaign({seed: 1989, mode: 'timetrial', car, difficulty, driverId, playerId: ownerId,
      startStage: stageIndex, upgrades, opponentCount: 0, lesson: plan});
    this._sayDriveLesson(DRIVE_LESSON_VIEW[lessonId].intro);
    host.lessonStarted(lessonId, courseId);
    this._driveLessonUi?.update();
    return true;
  }

  // Enter, R and the highlighted button start the suggested run.
  nextLessonAttempt() {
    const host = this.host;
    const run = host.duel.drivingLesson;
    if (!run || !this.drivingLessonsAvailable() || host.player?.id !== run.ownerId ||
        host.runPlayerId !== run.ownerId || host.duel.state.playerId !== run.ownerId) return false;
    if (!this.driveLessonBriefing && run.lesson.phase === 'driving') return false;
    return this.chooseLessonStep(suggestedDriveLessonRun(run.lesson));
  }

  // Switching runs from the briefing or results drops the current attempt unscored.
  chooseLessonStep(id) {
    const host = this.host;
    const run = host.duel.drivingLesson;
    if (!run || !this.drivingLessonsAvailable() || host.player?.id !== run.ownerId ||
        host.runPlayerId !== run.ownerId || host.duel.state.playerId !== run.ownerId ||
        !chooseDriveLessonStep(run.lesson, id)) return false;
    this.driveLessonBriefing = false;
    if (run.saved !== false) this.driveLessonMessage = ''; // The last pass's "saved" note does not follow the next run.
    if (id === 'watch') run.watchClip = null; // Watching again shows the late brake first.
    host._resetKeyboardInput();
    host.audio.setPaused(false);
    const started = host.duel.resetDriveLessonAttempt();
    this._driveLessonUi?.update();
    return started;
  }

  // Esc during a run returns to the briefing. Esc on the briefing or results leaves.
  lessonEscape() {
    const host = this.host;
    const run = host.duel.drivingLesson;
    if (!run || this.driveLessonBriefing || run.lesson.phase !== 'driving') return this.leaveLesson();
    if (host.player?.id !== run.ownerId || host.runPlayerId !== run.ownerId ||
        host.duel.state.playerId !== run.ownerId || !chooseDriveLessonStep(run.lesson, run.lesson.stage)) {
      return this.leaveLesson();
    }
    this.driveLessonBriefing = true;
    this.driveLessonRadioText = '';
    this._driveLessonRadioEpoch = (this._driveLessonRadioEpoch || 0) + 1;
    this._driveLessonVoice?.stop();
    this._driveLessonVoice = null;
    this._driveLessonRadioChain?.keyOff();
    host._resetKeyboardInput();
    host.duel.resetDriveLessonAttempt();
    this._driveLessonUi?.update();
    return true;
  }

  // The keys 1 to 4 on the opening screen and after a run start that run.
  lessonRunKey(code) {
    const run = this.host.duel.drivingLesson, pick = /^(?:Digit|Numpad)([1-4])$/.exec(code);
    if (!run || !pick || !(this.driveLessonBriefing || run.lesson.phase === 'result')) return false;
    return this.chooseLessonStep(DRIVE_LESSON_STEPS[pick[1] - 1].id);
  }

  leaveLesson() {
    if (this.host.duel.drivingLesson) {
      this._clearDriveLesson();
      this.host.returnToMenu();
    } else {
      this._driveLessonPreparing = null;
      this.driveLessonBoardOpen = false;
      this.driveLessonMessage = '';
    }
    this._driveLessonUi?.update();
    return true;
  }

  _clearDriveLesson() {
    const host = this.host;
    this.driveLessonBriefing = false;
    this._driveLessonPreparing = null;
    this.driveLessonBoardOpen = false;
    this.driveLessonMessage = '';
    this.driveLessonRadioText = '';
    this._driveLessonRadioEpoch = (this._driveLessonRadioEpoch || 0) + 1;
    this._driveLessonVoice?.stop();
    this._driveLessonVoice = null;
    this._driveLessonRadioChain?.dispose();
    this._driveLessonRadioChain = null;
    this._driveLessonRadioQueue = Promise.resolve();
    // The winter run's tyres do not outlast the lesson.
    if (host.duel.drivingLesson?.lesson.id === 'snow') delete host.duel.state.tyre;
    delete host.duel.drivingLesson;
    host.clearGhostPose();
    this.driveLessonMarkers = null;
  }

  _driveLessonEvent(state, event) {
    const host = this.host;
    const run = host.duel.drivingLesson;
    if (!run || state !== host.duel.state || host.player?.id !== run.ownerId ||
        host.runPlayerId !== run.ownerId || state.playerId !== run.ownerId) return;
    const response = event.driveLessonAnswer;
    if (!response) return;
    if (response.radio && response.result !== 'passed' && !this.driveLessonBriefing) {
      const watchLate = event.driveLessonReset && run.lesson.stage === 'watch' && run.watchClip === 'late';
      this._sayDriveLesson(watchLate ? 'drive.radio.v2.corner.watch-late' : response.radio);
    }
    if (host.audio.context && !host.audio.muted) {
      for (const cone of response.cones || []) host.audio._playCue?.(cone.cue);
    }
    const completion = response.result === 'passed' ? driveLessonCompletion(run, state, host.player.id) : null;
    if (completion && (!run.rewarded || completion.marginSeconds > (run.rewardMargin ?? Infinity))) {
      host._refreshPlayer();
      if (!driveLessonCompletion(run, state, host.player.id)) return;
      const result = finishDriveLesson(host.profile, completion.id, completion.marginSeconds, completion.carId,
        {engineCurve: completion.id === 'gears'}); // A gearbox lesson can only have run on the engine curve.
      if (result.ok) {
        const story = host.profileForLessonPass(result, completion);
        host.profile = story?.profile ?? result.profile;
        run.saved = host._saveProfile();
        run.rewarded = true;
        run.reward = result.reward ?? run.reward;
        run.rewardMargin = completion.marginSeconds;
        this.driveLessonMessage = run.saved ? 'Lesson progress and reward saved.' :
          'Lesson passed for this session. Progress and reward could not be saved. Keep the game open and retry saving; your last saved progress is unchanged.';
        // Brian's recorded pass line only when the reward is new; the caption that points on to the helipad always follows.
        if (run.saved && response.radio && !story?.skipPassLine) this._sayDriveLesson(response.radio);
        if (run.saved && story) host.lessonPassSaved(result);
      } else {
        this.driveLessonMessage = result.reason;
      }
      if (host.audio.context && !host.audio.muted) host.audio._playCue?.('interface.win');
    }
    this._driveLessonUi?.update();
  }

  retryLessonSave() {
    const host = this.host;
    const run = host.duel.drivingLesson, state = host.duel.state;
    if (!run?.rewarded || run.saved !== false || host.runPlayerId !== host.player?.id ||
        !driveLessonCompletion(run, state, host.player?.id)) return false;
    run.saved = host._saveProfile();
    this.driveLessonMessage = run.saved ? 'Lesson progress and reward saved.' :
      'Still unable to save. Progress and reward are available only in this session. Keep the game open and retry saving.';
    if (run.saved) this._sayDriveLesson('drive.radio.v2.' + run.lesson.id + '.pass');
    this._driveLessonUi?.update();
    return run.saved;
  }

  _sayDriveLesson(id) {
    if (!DRIVE_RADIO_LINES[id]) return;
    this._driveLessonVoice?.stop();
    this._driveLessonVoice = null;
    this._driveLessonRadioChain?.keyOff();
    this._driveLessonRadioEpoch = (this._driveLessonRadioEpoch || 0) + 1;
    this.driveLessonRadioText = DRIVE_RADIO_LINES[id].text;
    const epoch = this._driveLessonRadioEpoch, host = this.host;
    this._driveLessonRadioQueue = Promise.resolve().then(async () => {
      await host.audio._loadCueBuffers?.();
      if (epoch !== (this._driveLessonRadioEpoch || 0) || !host.duel.drivingLesson ||
          !host.audio.context || host.audio.muted || host.audio.paused) return;
      host.audio._syncMixer?.();
      const target = host.audio.mixer?.output(id) || host.audio.buses?.voice || host.audio.master;
      const chain = this._driveLessonRadioChain ??= createRadioChain(host.audio.context, target);
      chain.keyOn();
      await new Promise(resolve => {
        this._driveLessonVoice = host.audio._playCue(id, {
          destination: chain.input,
          onEnd: () => {
            if (epoch === this._driveLessonRadioEpoch) chain.keyOff();
            resolve();
          },
        });
        if (!this._driveLessonVoice) {
          chain.keyOff();
          resolve();
        }
      });
    }).catch(() => {});
  }

  afterRadio(callback) {
    const epoch = this._driveLessonRadioEpoch;
    (this._driveLessonRadioQueue ?? Promise.resolve()).then(() => {
      if (epoch === this._driveLessonRadioEpoch && this.host.duel.drivingLesson) callback();
    });
  }

  // The lesson's own cues (the cone's knock, the shift lights' ticks).
  playDriveLessonCue(id) {
    const audio = this.host.audio;
    if (audio.context && !audio.muted) audio._playCue?.(id);
  }

  getDriveLessonGhost() {
    const host = this.host;
    const run = host.duel.drivingLesson;
    if (!run || run.ownerId !== host.player?.id || run.ownerId !== host.duel.state.playerId ||
        run.lesson.phase !== 'driving' || !run.lesson.attempt || !['follow', 'beat'].includes(run.lesson.stage)) return null;
    const lead = run.lesson.stage === 'follow' ? 1 : 0;
    return driveLessonGhostPose(run.plan.instructor.poses, run.lesson.attempt.elapsedSeconds + lead,
      host.duel.state.car, host.duel.course);
  }
}
