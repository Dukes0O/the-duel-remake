# STORY-OUT-OF-APP

`src/app.js` went from 4,017 to 3,595 lines. App delegates the established entry points. The controller owns the captions, race marks, thanks timer, Water Road state and gas-save owner. Moved Kogane methods `_storyOn`, `_storyAvailable`, `koganeStepNow`, `_storyCourseId`, `storyProps`, `openStory`, `startStoryDuel`, `_storyRunFor`, `_storyRadioNow`, `_storyTimer`, `_storyUntimer`, `_storySay`, `_storyBonus`, `_storyLessonStarted`, `_storyLessonPass`, `_storyLessonSaid`, `storyMenuOpened`, `_storyLeave` and `_cancelStoryThanks`.
Moved Water, Everburn, nights and Deep methods `_waterRoad`, `waterStep`, `waterArenaChoice`, `waterYardStage`, `_waterArenaSettled`, `_waterYardArrived`, `everburnStep`, `_sideJobOpen`, `everburnSideJob`, `gasRunAvailable`, `gasRun`, `startNight1`, `startNight2`, `chooseNight2Replay`, `night2Continue` and `_settleDeepStory`.
Left in App the shared start, retry and lifecycle hooks (`start`, `dispose`, `startCampaign`, `setRaceSettings`, `restart`, `startArenaEvent`, `_startArenaFight`, `worldJobAgain`, `leaveWorldJob`, `_inputAction`, `selectPlayer`, `returnToMenu`, `returnToYard` and `visitWasteland`) because they coordinate other modes. `_settleResult`, `_settleArenaResult`, `_writeFuelResult` and the shared save helpers still own cross-mode awards and writes. Open roam, town, helicopter, Deep departure and chart methods keep their separate responsibilities. App supplies the existing Deep and helicopter imports to the controller.
Night 1, Night 2, the four guards and build passed on `87b1ff4e9`. The full Easy proof first passed on `1da9a1e7c`. The PR records the merged Easy rerun, the follow-up town and App checks, exact suite results, and laptop checks.
**Changed assertions** None. **Removed** Story method bodies and story-only imports from App after extraction. **Left for another card** No behavior fixes identified.

## For Claude to review

Each moved write still reaches `the-duel-players-v2`. `openStory` (Kogane and Everburn reads), `everburnStep('read')`, `storyMenuOpened` (Ana) and both `_settleDeepStory` branches still call `_saveProfile()`. `gasRun` reservation, `prepareGasSettlement` delivery/retry and `chooseNight2Replay` replacement still call `savePlayers(candidate)`. `settleNight` still calls `_saveShopProfile(previous)` on a change. The PR maps each call and its save timing.

## For Claude to run

Independent save review and laptop scenarios `story-night-2`, `night-1-look`, `look-night-1-lamp` and `raider-flight`. The PR lists the laptop-only suites.
