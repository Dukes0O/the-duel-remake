// The Ships in the Sand job data that two suites still read (test-deck-plates.mjs and test-job-vehicle.mjs). The strand's
// story page was set aside on 8 December 2026 (docs/story/strands-set-aside.md); the data is kept here word for word because
// the suites check the still plates, the ladders and the job-level vehicle field against real job steps. No game file reads it.

const place = (id, x, z, radius = 12, y = 0) => Object.freeze({id, position:Object.freeze({x, y, z}), radius});
const path = (...places) => Object.freeze(places);
const step = (kind, fields) => Object.freeze({kind, ...fields});

const lockup = place('dome-lockup', 0, 90, 8, .3), cellDoor = place('dome-lockup-door', 6, 96, 3, .3);
const deckTown = place('deck-town', 0, -430, 20, -2), lighthouse = place('lighthouse-door', 170, -395, 18, -.5);
const trailer = place('pilot-boat-trailer', 158, -378, 8, -.5), northGate = place('town-north-gate', 0, -205, 14, .2);
const gatehouse = place('old-gatehouse', -400, -405, 10, 30.1);

export const SHIPS_JOBS = Object.freeze([
  Object.freeze({id:'ships-visiting-hours', storyId:'ships', number:1, name:'Visiting Hours', kind:'on-foot',
    opensWhen:Object.freeze({chapterDone:22, yearAtLeast:15, yearsSinceChapter:Object.freeze({22:1}), workDone:['brian-salt-test']}),
    lineId:'story.ships.1.start', resultLineId:'story.ships.1.won', easy:Object.freeze({markerRadius:8}),
    steps:[
      step('reach',{what:'Drive Vesper round to the lockup behind the Dome.', place:lockup, radius:8, wonLineId:'story.ships.1.exit'}),
      step('onfoot',{what:'Get out and walk Vesper to the cell door.', places:[Object.freeze({...cellDoor, action:'use'})], radius:3,
        requiresExit:true, returnToCar:lockup, exitCarLineId:'story.ships.1.exit',
        opening:['story.ships.1.baron', 'story.ships.1.vesper', 'story.ships.1.rent', 'story.ships.1.oil', 'story.ships.1.word']}),
    ], rewards:['baron-logbook']}),
  Object.freeze({id:'ships-nothing-to-report', storyId:'ships', number:2, name:'Nothing to Report', kind:'on-foot',
    opensWhen:Object.freeze({jobDone:'ships-visiting-hours', workDone:['pell-reads-logbook'], standingAtLeast:Object.freeze({'deck-town':30}), lowLineId:'story.ships.b1.friend'}),
    lineId:'story.ships.2.start', resultLineId:'story.ships.2.won', easy:Object.freeze({markerRadius:3, knockedDownRecovery:'last-marker'}),
    steps:[step('onfoot',{what:'Climb the three ships for their logs, then climb the mast.',
      places:[
        Object.freeze({...place('log-good-hope', -45, -415, 3, 4), action:'use', hint:'story.ships.2.log1.go', lineId:'story.ships.2.log1'}),
        Object.freeze({...place('log-marigold', 45, -440, 3, 4), action:'use', hint:'story.ships.2.log2.go', lineId:'story.ships.2.log2'}),
        Object.freeze({...place('log-patience', 5, -470, 3, 4), action:'use', hint:'story.ships.2.log3.go', lineId:'story.ships.2.log3', thenLineId:'story.ships.2.accurate'}),
        Object.freeze({...place('patience-mast-top', 12, -462, 3, 18), action:'use', hint:'story.ships.2.mast.go', lineId:'story.ships.2.mast', thenLineId:'story.ships.2.light'}),
      ], radius:3, requiresExit:true, returnToCar:deckTown, exitCarLineId:'story.ships.2.exit', climbs:true,
      startLineId:'story.ships.2.vesper', afterStartLineId:'story.ships.2.imre'})],
    rewards:['lighthouse-on-map']}),
  Object.freeze({id:'ships-night-watch', storyId:'ships', number:3, name:'Night Watch', kind:'rescue',
    opensWhen:Object.freeze({jobDone:'ships-nothing-to-report', season:'spring', weather:'dust-storm'}),
    lineId:'story.ships.3.start', resultLineId:'story.ships.3.won', easy:Object.freeze({seats:2, boardSeconds:1.5, radius:10}),
    steps:[step('rescue',{what:'Steer by the beam. Pick up two lookouts, then reach the lighthouse.',
      people:[place('lost-lookout-1', 70, -385, 10, -2), place('lost-lookout-2', 120, -415, 10)], seats:2, boardSeconds:1.5, radius:10, stopSpeed:.5,
      home:lighthouse, homeRadius:18, weather:'dust-night', startLineId:'story.ships.3.vesper',
      peopleLineIds:['story.ships.3.one', 'story.ships.3.two'], nearLineId:'story.ships.3.stop',
      sayOnce:[{lineId:'story.ships.3.dustmonger', ifPeace:'dustmonger'}, {lineId:'story.ships.3.crisp'}]})],
    rewards:['deck-town-standing']}),
  Object.freeze({id:'ships-the-keeper', storyId:'ships', number:4, name:'The Keeper', kind:'on-foot',
    opensWhen:Object.freeze({jobDone:'ships-night-watch'}),
    lineId:'story.ships.4.start', resultLineId:'story.ships.4.clue', easy:Object.freeze({markerRadius:3}),
    steps:[step('onfoot',{what:'Climb the lighthouse stairs behind Vesper.',
      places:[
        Object.freeze({...place('stairs-landing-1', 172, -393, 3, 8), action:'use', lineId:'story.ships.4.drawings'}),
        Object.freeze({...place('stairs-landing-2', 168, -393, 3, 16), action:'use', lineId:'story.ships.4.letters'}),
        Object.freeze({...place('lamp-room', 170, -397, 3, 24), action:'use'}),
      ], radius:3, climbs:true, weather:'dust-night',
      closing:['story.ships.4.isolde', 'story.ships.4.dead', 'story.ships.4.told', 'story.ships.4.years', 'story.ships.4.cup', 'story.ships.4.sea', 'story.ships.4.why', 'story.ships.4.leak', 'story.ships.4.salt', 'story.ships.4.letgo', 'story.ships.4.dead2', 'story.ships.4.lamp']})],
    rewards:['isolde-found']}),
  Object.freeze({id:'ships-under-tow', storyId:'ships', number:5, name:'Under Tow', kind:'tow',
    opensWhen:Object.freeze({jobDone:'ships-the-keeper', workDone:['lamp-keeper', 'mend-boat-trailer']}),
    lineId:'story.ships.5.start', resultLineId:'story.ships.5.won', easy:Object.freeze({raiders:1, snapSpeed:14}),
    vehicle:'tow-rig', steps:[step('tow',{what:'Hook the boat and tow it slowly to your north gate.', load:'pilot-boat', loadTonnes:15, origin:trailer, hookRadius:6,
      path:path(trailer, place('tow-past-deck-town', 60, -345, 12, -.1), place('tow-lake-shore', 0, -300, 12, 1.1), northGate),
      destination:northGate, radius:14, snapSpeed:12, easySnapSpeed:14, snapLineId:'story.ships.5.snap', restartFrom:'last-marker',
      side:'defend', raiders:path(place('clean-pickup-a', 120, -350, 8), place('clean-pickup-b', 30, -320, 8)), easyRaiders:1, supportCrew:'vesper',
      startLineId:'story.ships.5.vane', afterStartLineId:'story.ships.5.hand', hookLineId:'story.ships.5.hook', movingLineId:'story.ships.5.vesper',
      raidersLineId:'story.ships.5.bump', sayNear:[{place:deckTown, radius:70, lineId:'story.ships.5.imre'}],
      closing:['story.ships.5.bo', 'story.ships.5.know', 'story.ships.5.maam', 'story.ships.5.what']})],
    rewards:['pilot-boat-at-gate', 'isolde-in-town']}),
  Object.freeze({id:'ships-the-gatehouse', storyId:'ships', number:6, name:'The Gatehouse', kind:'story',
    opensWhen:Object.freeze({jobDone:'ships-under-tow', yearsSinceJob:Object.freeze({'ships-under-tow':1}), workDone:['drawing-office', 'copy-the-drawings']}),
    lineId:'story.ships.6.start', resultLineId:'story.ships.6.reveal', easy:Object.freeze({}),
    vehicle:Object.freeze({oneOf:['titan_monster', 'dusthawk_rally'], lendIfNone:'titan_monster', lendLineId:'story.ships.6.mo'}),
    steps:[
      step('reach',{what:'Drive Hollis up the Ridge to the old gatehouse.', place:gatehouse, radius:10,
        sayAt:[{distance:300, lineId:'story.ships.6.left'}, {distance:230, lineId:'story.ships.6.knees'}, {distance:180, lineId:'story.ships.6.green'}, {distance:110, lineId:'story.ships.6.tam'}, {distance:100, lineId:'story.ships.6.goat'}],
        wonLineId:'story.ships.6.view'}),
      step('hold',{what:'Hollis asked to go in alone. Wait by the car.', place:gatehouse, radius:30, seconds:20, easySeconds:20,
        sayAt:[{seconds:5, lineId:'story.ships.6.wait.vesper'}, {seconds:10, lineId:'story.ships.6.wait.isolde'}, {seconds:17, lineId:'story.ships.6.out'}], noRaiders:true,
        closing:['story.ships.6.reveal', 'story.ships.6.isolde']}),
    ], nextVisit:['story.ships.6.letter'], rewards:['gate-log', 'sea-works-open']}),
]);
