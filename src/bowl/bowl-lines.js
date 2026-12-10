// Every word Show Night puts on screen (BOWL-HOOKS): Big Mo's captions and the
// results screen. Plain, whole sentences that a person would say out loud, each
// with one job (Kyle, 19 November 2026; docs/story/night-2-lines-review.md).
// Data only: no DOM, no game state. Cards that add events or nights add their
// lines here under the same keys (BOWL-RIVALS, BOWL-TURNS, BOWL-REX-FIGHT).

// The sound each new Show Night event makes. Since BOWL-SOUND every cue plays a
// recording of its own, under its own name in src/sound-bank.js, built by
// tools/audio/build-bowl-sound.mjs (the crush set by build-bowl-crush.mjs).
import {SECRETS} from './bowl-secrets.js';

export const BOWL_SOUND_CUES = Object.freeze({
  // BOWL-SOUND, insane mode: the tow, the missile, the replay of a hit and the fireworks; then BOWL-REX-3's.
  ...Object.fromEntries(['tow.fire', 'tow.bite', 'tow.drag', 'tow.snap', 'tow.letgo', 'tow.bonus', 'crowd.delivered',
    'missile.sight', 'missile.seek', 'missile.lock', 'missile.fire', 'missile.fly', 'missile.hit', 'missile.miss',
    'missile.loaded', 'replay.start', 'replay.end', 'firework.burst', 'firework.crowd', 'rex.eyes.aim', 'rex.eyes.lock',
    'rex.beam', 'rex.beam.over', 'rex.bomb.hatch', 'rex.bomb.launch', 'rex.bomb.whistle', 'rex.bomb.land',
    'rex.bomb.tick', 'rex.bomb.burst', 'rex.stagger'].map(name => [`bowl.${name}`, `bowl.${name}`])),
  // BOWL-REX-FIGHT and BOWL-REX-2: the Scrapasaurus (src/bowl/bowl-rex.js REX_CUES).
  'bowl.rex.roar': 'bowl.rex.roar',             // it rears up and its chest glows: fire is coming (the tell)
  'bowl.rex.fire': 'bowl.rex.fire',    // the fire comes out, into the cone drawn on the floor
  'bowl.rex.fire.end': 'bowl.rex.fire.end',  // the fire stops
  'bowl.rex.scorch': 'bowl.rex.scorch', // the fire or a thrown car catches the player's truck
  'bowl.rex.box.open': 'bowl.rex.box.open', // it crouches to rest and a battery box opens, sparking
  'bowl.rex.bump': 'bowl.rex.bump',         // the truck runs into its legs and is pushed away
  'bowl.rex.lift': 'bowl.rex.lift',       // it picks up a junk car to throw, and the ring shows on the floor
  'bowl.rex.throw': 'bowl.rex.throw',    // the junk car leaves its jaws
  'bowl.rex.throw.land': 'bowl.rex.throw.land',   // the junk car comes down in the ring
  'bowl.rex.burst': 'bowl.rex.burst',
  'bowl.rex.sag': 'bowl.rex.sag',
  'bowl.rex.rise': 'bowl.rex.rise',
  'bowl.rex.sweep': 'bowl.rex.sweep',
  'bowl.rex.brace': 'bowl.rex.brace',
  'bowl.hook.fire': 'bowl.hook.fire',
  'bowl.hook.bite': 'bowl.hook.bite',
  'bowl.hook.clang': 'bowl.hook.clang',
  'bowl.hook.tight': 'bowl.hook.tight',
  'bowl.hook.jerk': 'bowl.hook.jerk',
  'bowl.hook.letgo': 'bowl.hook.letgo',
  'bowl.rex.box.out': 'bowl.rex.box.out',
  'bowl.rex.box.drag': 'bowl.rex.box.drag',
  'bowl.rex.fall': 'bowl.rex.fall',      // the third box is smashed and it falls over
  'bowl.rex.gate': 'bowl.rex.gate',    // it walks out through the car park gate
  'bowl.out.over': 'bowl.out.over',
  'bowl.out.leap': 'bowl.out.leap',
  'bowl.out.gate': 'bowl.out.gate',
  'bowl.gate.shut': 'bowl.gate.shut',
  'bowl.gate.open': 'bowl.gate.open',
  'bowl.out.back': 'bowl.out.back',
  'bowl.out.stands': 'bowl.out.stands',
  'bowl.secret.start': 'bowl.secret.start',
  'bowl.secret.found': 'bowl.secret.found',
  'bowl.secret.cheer': 'bowl.secret.cheer',
  'bowl.secret.armed': 'bowl.secret.armed',
  'bowl.secret.hint': 'bowl.secret.hint',
  'bowl.trick.late': 'bowl.trick.late',
  'bowl.trick.go': 'bowl.trick.go',         // the turn-start rush (app.js does not play bowlTrickGo yet)
  'bowl.trick.land': 'bowl.trick.land',
  'bowl.trick.new': 'bowl.trick.new',
  'bowl.trick.slam': 'bowl.trick.slam',
  'bowl.trick.cyclone': 'bowl.trick.cyclone',
  'bowl.trick.wheelie': 'bowl.trick.wheelie',
  'bowl.hammer.rise': 'bowl.hammer.rise',
  'bowl.hammer.hit': 'bowl.hammer.hit',
  'bowl.hammer.miss': 'bowl.hammer.miss',
  'bowl.saw.spin': 'bowl.saw.spin',
  'bowl.saw.cut': 'bowl.saw.cut',
  'bowl.saw.hot': 'bowl.saw.hot',
  'bowl.launcher.tell': 'bowl.launcher.tell',
  'bowl.launcher.fire': 'bowl.launcher.fire',
  'bowl.launcher.fill': 'bowl.launcher.fill',
  'bowl.rhino.horn': 'bowl.rhino.horn',
  'bowl.dragon.fire': 'bowl.dragon.fire',
  'bowl.out.of.the.bowl': 'bowl.out.of.the.bowl',
  'bowl.knockout': 'bowl.knockout',
  'bowl.weapon.pick': 'bowl.weapon.pick',
  'bowl.wall.bounce': 'bowl.wall.bounce',
  'bowl.wall.hard': 'bowl.wall.hard',
  'bowl.wall.big': 'bowl.wall.big',
  'bowl.wall.scrape': 'bowl.wall.scrape',
  'bowl.race.lights': 'bowl.race.lights',
  'bowl.race.finish': 'bowl.race.finish',
  'bowl.rival.jump': 'bowl.rival.jump',
  'bowl.rival.jump.fallback': 'bowl.rival.jump.fallback',
  'bowl.mo': 'bowl.mo',        // Big Mo starts a caption: a short PA chime
  'bowl.night.open': 'bowl.night.open',
  'bowl.night.new': 'bowl.night.new',
  'bowl.crowd.rise': 'bowl.crowd.rise',        // the crowd meter passes a quarter mark
  'bowl.event.won': 'bowl.event.won',       // an event is won
  'bowl.event.lost': 'bowl.event.lost',     // an event is lost and can be tried again
  'bowl.purse': 'bowl.purse',         // the purse is paid into the scrap wallet
  'bowl.school.tick': 'bowl.school.tick',
  'bowl.school.next': 'bowl.school.next',
  'bowl.school.why': 'bowl.school.why',
  'bowl.school.done': 'bowl.school.done',
  'bowl.turn.up': 'bowl.turn.up',       // BOWL-TURNS: the pass-the-keyboard screen opens for the next player
  'bowl.turn.winner': 'bowl.turn.winner',       // BOWL-TURNS: the Turn Show is over and the scoreboard names the winner
  // BOWL-RIVALS: a rival knocked out in Last Truck Rolling plays the arena's wreck
  // cue when the player did it ('arena.wreck-credit', already played by the game's
  // audio for an arena wreck) and Big Mo's chime with his line otherwise.
  // BOWL-SOUND-CRUSH: the crush set, each its own recording (src/sound-bank.js); bowlCrushCues picks them.
  'bowl.crush.car': 'bowl.crush.car',         // the truck's wheels first bite a junk car (four takes in turn)
  'bowl.crush.bus': 'bowl.crush.bus',         // a bus or the RV: longer and deeper, with a boom from the hollow body
  'bowl.crush.stack': 'bowl.crush.stack',     // a burning stack: the deepest, with a rush of sparks
  'bowl.crush.glass': 'bowl.crush.glass',     // a quarter of a second after the bite, on cars and buses: windows going
  'bowl.crush.groan': 'bowl.crush.groan',     // while the wheels are on the wreck: metal groaning, held and let go
  'bowl.crush.off': 'bowl.crush.off',         // the truck comes off the wreck: a clank as it settles
  'bowl.crush.flat': 'bowl.crush.flat',       // a wreck run over again: a dull flat crunch, half as loud
  'bowl.crush.pancake': 'bowl.crush.pancake', // a piece crushed by a truck coming down out of the air
  'bowl.crush.ooh': 'bowl.crush.ooh',         // a bus, the RV, a stack or the Bus Pile: the crowd's "ooh"
  'bowl.crush.chain': 'bowl.crush.chain', // another piece in the chain
  'bowl.crush.hint': 'bowl.crush.hint',
  'bowl.crush.fullhouse': 'bowl.crush.fullhouse',     // all the pieces are crushed
  'bowl.go.ready': 'bowl.go.ready',
  'bowl.long.clear': 'bowl.long.clear',
  'bowl.high.clear': 'bowl.high.clear',
  'bowl.free.rival': 'bowl.free.rival',     // BOWL-FREESTYLE-NIGHTS: the rival's score climbs
  'bowl.free.lead': 'bowl.free.lead',       // the player goes ahead
  'bowl.free.behind': 'bowl.free.behind',   // the rival goes back ahead
  'bowl.free.beaten': 'bowl.free.beaten',   // the player passes the rival's final score
  'bowl.free.bar': 'bowl.free.bar',         // a bar cleared in Freestyle
  'bowl.high.fail': 'bowl.high.fail',
  'bowl.best.rival': 'bowl.best.rival',
  'bowl.best.rival.slam': 'bowl.best.rival.slam',
  'bowl.best.round.won': 'bowl.best.round.won',
  'bowl.best.round.lost': 'bowl.best.round.lost',
});

// What a crushed piece is, for its sound: the course's pieces name their kind (junkCar, bowlBus, bowlRv,
// bowlBurningHeap) and BOWL-CRUSH's field adds the Bus Pile.
export function bowlCrushKind(kind) {
  const name = String(kind || '');
  if (/pile/i.test(name)) return 'pile';
  if (/heap|stack/i.test(name)) return 'stack';
  if (/bus|rv/i.test(name)) return 'bus';
  return 'car';
}

export function bowlCrushHintLine(piece) {
  const kind = piece.sourceKind ?? piece.kind;
  const target = piece.bowlCrushGroup === 'bowl-second-bus-pile' ? 'the second Bus Pile'
    : piece.bowlCrushGroup ? 'the Bus Pile'
    : piece.id.startsWith('bowl-row-') ? 'the Row'
    : kind === 'bowlBus' ? 'the bus'
    : kind === 'bowlRv' ? 'the RV'
    : bowlCrushKind(kind) === 'stack' ? 'the burning stack'
    : 'the junk car';
  return `Steer for ${target}!`;
}

// The sounds of one crush, in order: {cue, at (seconds after the bite), scale}. A pancake on a car replaces the
// bite with the heavier one; on a bigger piece it lands under that piece's own bite. Glass goes a quarter of a
// second later on everything but a stack; the crowd says "ooh" for everything but a car. A wreck run over again
// is the flat crunch alone. The groan and the clank follow the wheels on and off the wreck (src/audio.js).
export function bowlCrushCues({kind, pancake = false, flat = false} = {}) {
  const piece = bowlCrushKind(kind);
  if (flat) return [{cue: 'bowl.crush.flat', at: 0, scale: 1}];
  const bite = piece === 'car' ? 'bowl.crush.car' : piece === 'stack' ? 'bowl.crush.stack' : 'bowl.crush.bus';
  const cues = pancake && piece === 'car' ? [{cue: 'bowl.crush.pancake', at: 0, scale: 1}]
    : [{cue: bite, at: 0, scale: 1}, ...(pancake ? [{cue: 'bowl.crush.pancake', at: 0, scale: .6}] : [])];
  if (piece !== 'stack') cues.push({cue: 'bowl.crush.glass', at: .25, scale: 1});
  if (piece !== 'car') cues.push({cue: 'bowl.crush.ooh', at: .35, scale: 1});
  return cues;
}

// The rivals' names joined as a person would say them: "A", "A and B", "A, B and C".
// Also used by the Turn Show's lines (BOWL-TURNS) below.
const names = list => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;

export const BOWL_EVENT_NAMES = Object.freeze({
  trickSchool: 'Trick School',
  scrapasaurus: 'The Scrapasaurus', // BOWL-REX-FIGHT
  carCrush: 'Car Crush',
  longJump: 'Long Jump',
  highJump: 'High Jump',
  bestTrick: 'Best Trick',
  freestyle: 'Freestyle',
  sideBySide: 'Side by Side',
  lastTruckRolling: 'Last Truck Rolling',
});

// What the player must do now: the HUD's one line for each event.
export const BOWL_GOALS = Object.freeze({
  // BOWL-REX-FIGHT: what to do now, by what the Scrapasaurus is doing.
  scrapasaurus: ({phase, hook, boxes = [], beam = null, bomb = null} = {}, release = 'F') => {
    if (phase === 'fallen') return 'THE SCRAPASAURUS IS DOWN';
    if (phase === 'tell' || phase === 'fire') return 'ITS CHEST IS GLOWING, SO GET CLEAR';
    if (hook?.phase === 'attached') return hook.tight ? 'KEEP PULLING' : 'DRIVE AWAY AND PULL';
    // BOWL-REX-3. An open box's lines come first; no line points at a bomb's ring.
    if (phase === 'beam' && beam?.phase === 'aim') return 'TURN ACROSS THE RED LINE';
    if (phase === 'lift' || phase === 'throw') return 'Dodge the thrown car.';
    if (hook?.phase === 'dragging' && !hook.bomb) return release ? `PRESS ${release.toUpperCase()} TO RELEASE` : 'RELEASE THE BOX';
    if (phase === 'rest') return 'HOOK THE GLOWING BOX';
    if (bomb?.onCable) return 'DRAG IT INTO ITS LEGS';
    if (bomb?.canBite) return 'HOOK THE BOMB';
    return ['WATCH THE SCRAPASAURUS','TWO BOXES LEFT','ONE BOX LEFT'][boxes.filter(Boolean).length];
  },
  carCrush: target => `Crush ${target} pieces.`,
  longJump: target => `Clear ${target} buses.`,
  highJump: height => `Clear the ${height} m flame bar.`,
  bestTrick: rival => !rival ? 'Land your best trick.'
    : rival.points ? `Beat Big Kettle's ${rival.trick}.` : 'Land any trick to win this round.',
  freestyle: (target, rival = 'Old Bess') => `Beat ${rival}'s ${target} points.`,
  sideBySide: (rival = 'the other truck') => `Beat ${rival} over two laps.`,
  lastTruckRolling: (left = []) => left.length
    ? `Knock out ${names(left)}, and be the last truck still rolling.`
    : 'Knock the other trucks out and be the last one still rolling.',
});

// The Scrapasaurus's battery boxes still to smash, as a person would say it (BOWL-REX-FIGHT).



// Big Mo, the announcer (docs/WASTELAND_WORLD.md section 7).
export function freestyleLines(rival) {
  const pronoun = rival === 'Old Bess' ? 'her' : 'their';
  return {
    intro: `Now it is Freestyle, and you have ninety seconds. ${rival} has already been round, and you can watch ${pronoun} score climb on the board.`,
    lead: `Our driver has gone ahead of ${rival}, so keep it going!`,
    behind: `${rival} is back in front, so it is time for a trick you have not done yet.`,
    beaten: `${rival} is beaten, so every point from now on is for the record.`,
    lost: `${rival} finished ahead this time, so try mixing in a trick you have not done yet.`,
  };
}

export const BIG_MO = Object.freeze({
  'school.done': 'The floor is yours to practise on, and you can find the secrets for yourself if you tap the keys quickly.',
  ...Object.fromEntries(SECRETS.map(trick => ['secret.' + trick.id, 'You found the ' + trick.name.slice(4) + '!'])),
  'secret.all': 'You have found every secret trick in the show!',
  'secret.armed': 'Something has got into that engine!',
  // BOWL-REX-FIGHT: the Scrapasaurus. Nights one to four end with a hint of what waits for night five.
  'rex.seen.1': 'Did anybody else hear a roar under the stands just now? No? Good, then it was probably my tummy.',
  'rex.seen.2': 'Something under the stands ate our spare tyres again. I am sure it is nothing to worry about.',
  'rex.seen.3': 'Did you see that big shape behind the wall tonight? Please do not tell anyone about it yet.',
  'outside.gate': 'How did that truck get up there? Follow the gate marker to get back in!',
  'rex.seen.4': 'Our driver has beaten every truck in the Bowl, so next time I will have to open the big gate under the stands. I am a little bit scared.',
  'event.scrapasaurus.intro': 'You beat every truck in the Bowl, so here is the Scrapasaurus! It is heading for the car park gate, and if it gets out it will eat every car in the car park.',
  'rex.tell': 'Look at its chest glowing. That means fire is coming, so get away from its head.',
  'rex.rest': 'The cage is up. Face the glowing box and fire your hook with F!',
  'rex.out.1': 'One box is out! Press F to drop it. Two to go.',
  'rex.out.2': 'Two out! Let that one go. The last eye is behind its head.',
  'rex.out.3': 'All three are out! Look at it fall!',
  'rex.noBox': 'The box was shut. Wait for the cage to open.',
  'rex.slack': 'The cable is slack. Drive away until it goes tight.',
  'rex.brace': 'It pulled you in, so press Space as you pull.',
  'rex.scorch': 'Ouch, that truck got toasted. Watch its chest, and move when it glows.',
  'rex.bump': 'Circle its legs and aim for the open eye.',
  'rex.lift': 'It has picked up a car to throw! Keep moving and stay away from the ring on the floor.',
  // BOWL-REX-3: the eye beam and the bombs. Big Mo's calls, then why a try failed, once each in a fight.
  'rex.eyes': 'Its eyes are lighting up, so do not stand still!',
  'rex.bombs': 'Now it is lobbing bombs across the floor!',
  'rex.bombHooked': 'The bomb is on the hook, so take it back where it came from!',
  'rex.stagger': 'That bomb went off right under the Scrapasaurus!',
  'rex.beamOver': 'The truck went clean over the beam!',
  'rex.why.beam': 'The beam burns along the red line, so turn across the line and not along it.',
  'rex.why.bombLand': 'The bomb came down on you, so watch for its shadow on the floor.',
  'rex.why.bombNear': 'The bomb went off beside you, so move away when its tick gets fast.',
  'rex.why.bombLate': 'The bomb went off before it reached the Scrapasaurus, so hook it sooner.',
  'rex.gone': 'It walked straight out of the gate and into the car park. The crowd is not happy about their cars.',
  'rex.toasted': 'That truck has been toasted too many times, so we have to stop the show and cool it down.',
  'event.won.scrapasaurus': 'The Scrapasaurus is down, and the crowd is going wild! It will make a lovely ornament for your yard.',
  'event.lost.scrapasaurus': 'The Scrapasaurus won that round, but your truck is ready for another go, so let us try that again.',
  'night.1.open': 'Ladies and gentlemen, and also dogs, welcome to the Bowl! Tonight we have a brand new driver, so let us make some noise.',
  'night.2.open': 'Welcome back to the Bowl! Our new driver came back for more, and I can see a few more dogs in the crowd tonight.',
  'night.3.open': 'Tonight there are four trucks in the Bowl, and only one of them will still be rolling at the end.',
  'night.4.open': 'The crowd is bigger than ever tonight. Somebody told them our driver never gives up, and they want to see it for themselves.',
  'night.5.open': 'This is the last night of the season, and something very large is waiting under the stands. Drive carefully, everyone.',
  'lent.truck': 'Our driver has no truck yet, so tonight the show lends its own. Please bring it back in one piece.',
  'event.longJump.intro': 'Jump right over the buses. Use nitro near the ramp if you need more distance.',
  'event.highJump.intro': 'Drive straight over the flame bar. It gets one metre higher every time you clear it.',
  'event.bestTrick.intro': 'This is Best Trick. Big Kettle jumps first in every round, and you take the round by landing a bigger trick off the Big Jump.',
  'best.roof': 'Big Kettle landed on its roof, so any trick you land wins this round.',
  'best.repeat': 'The same trick again pays less, so try a different one.',
  'best.noTrick': 'You landed no trick, so tap a key as soon as the truck leaves the ramp.',
  'event.carCrush.intro': 'Drive down the line, then keep going. You have a minute to crush as many pieces as you can.',
  'night.2.freestyleFloor': 'Tonight the buses from Long Jump stay out for Freestyle.',
  'night.3.freestyleFloor': 'Tonight the two Bus Piles are back for Freestyle.',
  'night.5.freestyleFloor': 'Tonight the flame bar stays over the Big Jump for Freestyle.',
  'event.sideBySide.intro': 'It is time for Side by Side. Two trucks race two laps, and the first one across the line wins.',
  'event.lastTruckRolling.intro': 'Here comes Last Truck Rolling. Four trucks go in, and the last one still moving wins.',
  'moment.fullHouse': 'That is a Full House! Every piece on the floor is crushed.',
  'crush.pancake': 'That was a pancake, with three times the points.',
  'moment.crush': 'That car is now a pancake, and the crowd loves pancakes.',
  'moment.carLaunch': 'Did you see that? The truck drove up a car and took off like a rocket.',
  'moment.bigJump': 'What a jump! That truck was in the air longer than my last holiday.',
  'moment.flip': 'A full flip, and it landed on its wheels! I did not know trucks could do that.',
  'moment.roof': 'That one landed on its roof, but the crowd still liked it, and so did I.',
  'moment.donut': 'Round and round it goes. That is a proper donut, and the dirt is everywhere.',
  'crowd.25': 'The crowd is starting to warm up.',
  'crowd.50': 'Listen to that! The crowd is on its feet now.',
  'crowd.75': 'The crowd is going wild, so every trick is worth more right now.',
  'crowd.100': 'I have never heard the Bowl this loud. Keep it going!',
  'event.won.longJump': 'That was enough buses to go through!',
  'event.lost.longJump': 'Get a fast run at the ramp and keep the truck straight over the buses.',
  'event.won.highJump': 'The truck cleared the flames!',
  'event.lost.highJump': 'Keep the truck straight and build speed before you reach the ramp.',
  'event.won.bestTrick': 'Our driver landed the bigger tricks, so Best Trick goes to our driver!',
  'event.lost.bestTrick': 'Big Kettle landed the bigger tricks this time, so try a trick you have not done yet.',
  'event.won.carCrush': 'Our driver crushed enough pieces to go through to the next event.',
  'event.won.freestyle': 'That was a Freestyle to remember, and the score is good enough to go on.',
  'event.won.sideBySide': 'Our driver crossed the line first, so the night belongs to our driver!',
  'event.won.lastTruckRolling': 'Our driver is still rolling at the end, so the night belongs to our driver!',
  'event.lost.carCrush': 'Time ran out before you crushed enough pieces, so let us try that again.',

  'event.lost.sideBySide': 'The other truck got there first, but you can race it again.',
  'event.lost.lastTruckRolling': 'Another truck won that one, but the trucks are lining up again.',
  // BOWL-RIVALS: who is in the other lane, who is in the Bowl tonight, and who is out.
  'rival.old-bess': 'In the other lane is Old Bess, Moss\'s cousin. She has never once been in a hurry, but she never gives up.',
  'rival.rust-rhino': 'In the other lane is Rust Rhino. Watch out for that horn, because Rust Rhino likes to charge.',
  'rival.big-kettle': 'In the other lane is Big Kettle. It takes a while to get the boiler going, and then it is hard to stop.',
  'rival.tin-lizard': 'In the other lane is Tin Lizard, the quickest and most slippery truck in the show.',
  'rival.dragon-wagon': 'In the other lane is Dragon Wagon, the fastest truck in the show, and it loves to show off on the ramps.',
  'rivals.night.3': 'In the Bowl with our driver tonight are Big Kettle, Tin Lizard and Old Bess.',
  'rivals.night.4': 'In the Bowl with our driver tonight are Rust Rhino, Tin Lizard and Big Kettle.',
  'rivals.night.5': 'In the Bowl with our driver tonight are Dragon Wagon, Rust Rhino and Tin Lizard.',
  'out.old-bess': 'Old Bess is out! She is going to have a little rest now.',
  'out.rust-rhino': 'Rust Rhino is out! That horn will not be charging at anybody else tonight.',
  'out.big-kettle': 'Big Kettle is out, and all the steam has gone out of it.',
  'out.tin-lizard': 'Tin Lizard is out! It was not quick enough to get away this time.',
  'out.dragon-wagon': 'Dragon Wagon is out, and its fire has gone out too.',
  // BOWL-TOW: said only after the driver has dragged something up there. Nothing names the stands before it.
  'tow.car': 'That car has a better seat than I do now.',
  'tow.bus': 'That bus has a better seat than I do now.',
  'tow.rv': 'That camper has a better seat than I do now.',
  'tow.truck.old-bess': 'Did that truck just drag Old Bess into the crowd? Somebody give our driver a bonus!',
  'tow.truck.rust-rhino': 'Did that truck just drag Rust Rhino into the crowd? Somebody give our driver a bonus!',
  'tow.truck.big-kettle': 'Did that truck just drag Big Kettle into the crowd? Somebody give our driver a bonus!',
  'tow.truck.tin-lizard': 'Did that truck just drag Tin Lizard into the crowd? Somebody give our driver a bonus!',
  'tow.truck.dragon-wagon': 'Did that truck just drag Dragon Wagon into the crowd? Somebody give our driver a bonus!',
  'tow.again': 'There goes another one, and the people up there had better make some room.',
  'tow.snapped': 'The cable caught on something and snapped, so fire the hook again.',
  'night.won': 'That is the end of the show, and what a show it was. Thank you all for coming, and that includes the dogs.',
  // A Turn Show go (BOWL-TURNS): one go each, so nobody is told to try again.
  'turn.open': 'Here comes the next driver, so give them a big cheer!',
  'turn.won': 'That go won the event, and it goes straight up on the scoreboard.',
  'turn.lost': 'That go did not win the event, but every point still goes on the scoreboard.',
});

// The results screens. Functions take the facts they need and return one sentence.
export const BOWL_RESULTS = Object.freeze({
  // BOWL-REX-FIGHT: how the fight with the Scrapasaurus ended.
  eventRex: ({boxes = 0, reason} = {}) => [
    boxes === 3 ? 'You pulled out all three battery boxes, and it fell over.'
      : boxes === 0 ? 'Its three battery boxes are still in place.'
        : `You pulled out ${boxes === 1 ? 'one' : 'two'} of its three battery boxes.`,
    reason === 'gate' ? 'It reached the car park gate before you could stop it.'
      : reason === 'toasted' ? 'Its fire and its junk caught your truck too many times.' : null,
  ].filter(Boolean),
  // A missing or partial record reads as nought, so the result card can never fail on it (release check, 21 November).
  eventRexPoints: ({boxes, fall} = {}) => `The battery boxes earned ${(Number(boxes) || 0).toLocaleString()} points, and the fall earned ${(Number(fall) || 0).toLocaleString()}.`,
  eventRexYard: 'The Scrapasaurus is going to stand in your yard from now on.',
  towBonus: (rival, scrap) => `You dragged ${rival} into the crowd, and Big Mo paid you a bonus of ${scrap} scrap.`,
  towBonusUnsaved: scrap => `Your bonus of ${scrap} scrap is waiting to be saved.`,
  pickTitle: 'SHOW NIGHT',
  pickIntro: 'Big Mo runs three events every night. Choose a night to see what is on.',
  pickTruckOwned: 'You will drive your own Titan tonight.',
  pickTruckLent: 'You have no truck of your own, so the show will lend you its truck for the night. It goes back to the show when you leave.',
  pickNightOpen: night => `Night ${night} is ready to start.`,
  pickNightWon: night => `You have already won night ${night}, so you can play it again for fun.`,
  pickNightLocked: night => `Win night ${night - 1} to open night ${night}.`,
  pickNightLater: 'The later nights need more trucks in the Bowl, so they are not ready yet.',
  pickStart: night => `START NIGHT ${night}`,
  eventWonTitle: 'EVENT WON',
  eventLostTitle: 'TRY AGAIN',
  eventScore: score => `You scored ${score.toLocaleString()} points in this event.`,
  eventJump: ({event, bestGo, roundsWon = 0}) => {
    const best = bestGo?.result ?? 0;
    if (event === 'longJump') return `Best go: ${best} ${best === 1 ? 'bus' : 'buses'} cleared.`;
    if (event === 'highJump') return best ? `Highest bar cleared: ${best} m.` : 'The bar stayed above the truck.';
    return `You won ${roundsWon} of the 3 rounds against Big Kettle.`;
  },
  eventCrush: ({count, total}) => `You crushed ${count} of ${total} pieces.`,
  eventFullHouse: bonus => bonus > 0 ? `A Full House added ${bonus.toLocaleString()} points.`
    : 'Crushing every piece earned a Full House.',
  eventRace: (won, rival = 'the other truck') => won ? `You crossed the line ahead of ${rival}.`
    : `${rival[0].toUpperCase()}${rival.slice(1)} crossed the line before you.`,
  // BOWL-RIVALS: how Last Truck Rolling ended.
  eventKnockouts: ({won, knockouts = 0, timeUp = false, decidedBy}) => timeUp && decidedBy === 'health'
    ? (won ? 'When time ran out, no truck still rolling had more health than yours.'
      : 'When time ran out, another truck still rolling had more health than yours.')
    : won && timeUp
    ? 'The clock ran out, and of the trucks still rolling, yours hit the others hardest, so the win is yours.'
    : won ? 'Every other truck was knocked out, and yours was the last one still rolling.'
      : timeUp ? 'The clock ran out, and another truck still rolling had hit the others harder than yours.'
        : knockouts === 1 ? 'You knocked out one truck before your own truck was knocked out.'
          : knockouts > 1 ? `You knocked out ${['two', 'three'][knockouts - 2] ?? knockouts} trucks before your own truck was knocked out.`
            : 'Your truck was knocked out before it could knock anyone else out.',
  eventNext: name => `Next up is ${name}.`,
  eventRetry: name => `Have another go at ${name}. Your score from that run does not count towards the night.`,
  nextButton: 'NEXT EVENT',
  retryButton: 'TRY AGAIN',
  nightTitle: night => `NIGHT ${night} WON`,
  nightTotal: score => `Your score for the whole night is ${score.toLocaleString()} points.`,
  nightPurse: scrap => `Big Mo paid you a purse of ${scrap.toLocaleString()} scrap, and it is in your wallet now.`,
  nightPurseAlready: 'You already won the purse for this night, so this time you played for the crowd.',
  nightPurseUnsaved: 'The purse could not be saved, so it lasts only until you close the game.',
  nightResultsUnsaved: 'The new results could not be saved.',
  nightBest: name => `That is your best ever score in ${name}.`,
  nightBestInsane: name => `That is your best ever score in ${name} in insane mode.`,
  nightTruckBack: 'The show truck goes back to the show until your next night.',
  yardButton: 'BACK TO THE YARD',
  menuButton: 'MAIN MENU',
  pickButton: 'CHOOSE ANOTHER NIGHT',
  leaveButton: 'LEAVE THE SHOW',
  closeButton: 'CLOSE',
  leaveNote: 'If you leave in the middle of a night, the purse is not paid.',
});

const EVENTS_WON = ['no events', 'one event', 'two events', 'three events'];
const eventsWon = count => EVENTS_WON[count] ?? `${count} events`;

// The Turn Show's screens (BOWL-TURNS). A name is a player's own, as typed.
// Keys that end in Title, Button or Heading are labels; every other line is one sentence.
export const BOWL_TURN_LINES = Object.freeze({
  pickerNote: 'Two or more players can share the keyboard and take turns in a Turn Show.',
  pickerButton: 'TAKE TURNS',
  setupTitle: 'TURN SHOW',
  setupIntro: 'Each player has one go at every event, and only one player drives at a time.',
  setupRules: 'The player who wins the most events wins the night, and points settle a tie.',
  setupPurse: 'A player who wins every event also wins that night in their own save, with its purse in their own wallet.',
  setupPick: 'Pick the players in the order they will drive.',
  setupCount: count => `There are ${count} players in tonight's show.`,
  setupNeedTwo: 'Pick at least two players to start the show.',
  setupFull: 'A Turn Show has room for four players.',
  setupTooFew: 'A Turn Show needs at least two players, so add a player with NEW on the main menu first.',
  setupNightOpen: night => `Night ${night} is open for every player you picked.`,
  setupNightLocked: night => `Night ${night} opens when every player you picked has won night ${night - 1}.`,
  setupStartButton: night => `START NIGHT ${night}`,
  backButton: 'BACK',
  handoffTitle: name => `${name.toUpperCase()} IS UP. PASS THE KEYBOARD.`,
  handoffEvent: (name, event) => `${name}, it is your go at ${event}.`,
  handoffKey: 'Press any key when you are ready, and the countdown will start.',
  readyButton: 'I AM READY',
  hudDriver: name => `${name.toUpperCase()} IS DRIVING`,
  goWonTitle: 'EVENT WON',
  goLostTitle: 'GO OVER',
  goScore: (name, score, event) => `${name} scored ${score.toLocaleString()} points in ${event}.`,
  goWon: 'That go won the event.',
  goLost: 'That go did not win the event, but the points still count.',
  goCrush: (name, {count, total}) => `${name} crushed ${count} of ${total} pieces.`,
  goRace: (name, won, rival = 'the other truck') => won ? `${name} crossed the line ahead of ${rival}.`
    : `${rival[0].toUpperCase()}${rival.slice(1)} crossed the line before ${name}.`,
  // BOWL-RIVALS: how one go at Last Truck Rolling ended.
  goKnockouts: (name, {won, knockouts = 0, timeUp = false, decidedBy}) => timeUp && decidedBy === 'health'
    ? (won ? `When time ran out, no truck still rolling had more health than ${name}'s.`
      : `When time ran out, another truck still rolling had more health than ${name}'s.`)
    : won && timeUp
    ? `The clock ran out, and of the trucks still rolling, ${name}'s hit the others hardest, so the win is ${name}'s.`
    : won ? `Every other truck was knocked out, and ${name}'s was the last one still rolling.`
      : timeUp ? `The clock ran out, and another truck still rolling had hit the others harder than ${name}'s.`
        : knockouts === 1 ? `${name} knocked out one truck before their own truck was knocked out.`
          : knockouts > 1 ? `${name} knocked out ${['two', 'three'][knockouts - 2] ?? knockouts} trucks before their own truck was knocked out.`
            : `${name}'s truck was knocked out before it could knock anyone else out.`,
  goBest: (name, event) => `That is ${name}'s best ever score in ${event}.`,
  goBestInsane: (name, event) => `That is ${name}'s best ever score in ${event} in insane mode.`,
  goNightWon: (name, night) => `${name} won every event, so night ${night} is won in ${name}'s own save.`,
  goPurse: (name, scrap) => `Big Mo paid ${name} a purse of ${scrap.toLocaleString()} scrap, and it is in ${name}'s own wallet now.`,
  goTowBonus: (name, rival, scrap) => `${name} dragged ${rival} into the crowd, and Big Mo paid ${name} a bonus of ${scrap} scrap.`,
  goPurseAlready: name => `${name} already won the purse for this night, so this time the points were for the scoreboard.`,
  goUnsaved: name => `${name}'s save could not be written, so this go lasts only until you close the game.`,
  goNext: (name, event) => `${name} is up next in ${event}.`,
  goLastNext: 'That was the last go of the night, so it is time for the scoreboard.',
  passButton: 'PASS THE KEYBOARD',
  scoreboardButton: 'SEE THE SCOREBOARD',
  leaveButton: 'LEAVE THE SHOW',
  leaveNote: 'If you leave in the middle of the show, the goes already played stay saved and the rest are not played.',
  boardTitle: 'THE SCOREBOARD',
  boardPlayerHeading: 'PLAYER',
  boardTotalHeading: 'TOTAL',
  boardWonHeading: 'WON',
  boardWinner: (name, wins, points) => `${name} wins the night with ${eventsWon(wins)} won and ${points.toLocaleString()} points.`,
  boardTie: list => `${names(list)} tie for the night, with the same events won and the same points.`,
  boardLeading: (name, wins, points) => `${name} is ahead so far, with ${eventsWon(wins)} won and ${points.toLocaleString()} points.`,
  boardLevel: list => `${names(list)} are level so far.`,
  closeButton: 'CLOSE',
});

// BOWL-INSANE-MODE: the switch on the Show Night screen. None of these says what is in the stands or beyond the wall.
export const BOWL_INSANE_LINES = Object.freeze({
  button: on => `INSANE MODE: ${on ? 'ON' : 'OFF'}`,
  note: 'Insane mode adds over-the-top extras to Show Night and keeps its scores apart from the ordinary ones.',
  turnNote: 'Insane mode is on for this show, so every player gets the same extras.',
  unsaved: 'Your insane mode choice could not be saved, so it lasts only until you close the game.',
});

// SHOW-LEADERBOARD: the words of the board everyone on this laptop shares. None of them says how to reach the Bowl.
const ordinal = number => {
  const tens = number % 100, ones = number % 10;
  return number + (tens >= 11 && tens <= 13 ? 'th' : ones === 1 ? 'st' : ones === 2 ? 'nd' : ones === 3 ? 'rd' : 'th');
};
export const BOARD_LINES = Object.freeze({
  eyebrow: 'THE BOWL',
  title: 'THE SHOW NIGHT BOARD',
  intro: 'Everyone who plays on this laptop is on this board, with their best score in each event.',
  allEvents: 'All events',
  allNote: 'Each player\'s best score in every event, added together.',
  scoreHeading: 'SCORE', rankHeading: 'RANK', playerHeading: 'PLAYER', eventsHeading: 'EVENTS',
  eventsCount: (count, of) => `${count} of ${of}`,
  empty: 'Nobody is on this board yet.',
  emptyOrdinary: 'Nobody has an ordinary score on this board yet.',
  notOn: 'Win a night, or take a go in a Turn Show, and your name goes on the board.',
  you: 'YOU',
  gap: 'and more below',
  youAre: (rank, of) => rank === 1 ? 'You are first on this board.' : `You are ${ordinal(rank)} of ${of} on this board.`,
  sessionOnly: 'The board is not being kept in a file right now, so these names last only until the game closes.',
  behind: 'The board could not be reached just now, so the names below may be out of date.',
  loading: 'Reading the board.',
  standing: (event, rank, of) => rank === 1 ? `You are first on the ${event} board.` : `You are ${ordinal(rank)} of ${of} on the ${event} board.`,
  insaneHeading: 'INSANE MODE',
  insaneMark: 'Insane mode score',
  youAreInsane: (rank, of) => rank === 1 ? 'You are first in insane mode on this board.' : `You are ${ordinal(rank)} of ${of} in insane mode on this board.`,
  standingInsane: (event, rank, of) => rank === 1 ? `You are first on the ${event} board in insane mode.`
    : `You are ${ordinal(rank)} of ${of} on the ${event} board in insane mode.`,
  openButton: 'THE BOARD',
  leaderboardButton: 'SHOW NIGHT BOARD',
  closeButton: 'CLOSE',
});
export const BOWL_CHALLENGE_LINES = Object.freeze({
  first: "Here's how a friendly rivalry works. The winner gets my purse, and the loser gets a rematch whenever they want one.",
  slack: 'Slack is sitting on three cushions so he can see over the wheel, so try not to laugh.',
  start: 'Start the bout', again: 'Go again', yard: 'Back to the Scablands', menu: 'Back to the menu',
  purse: amount => `Big Mo's purse: ${amount} scrap.`,
  saving: 'Your bout is waiting to be saved. Go again will try the save again.',
  alreadyPaid: 'You already won my purse for this challenger tonight.',
  walletFull: 'Your scrap wallet is full.',
  title: name => `A bout with ${name}`,
  score: (event, score) => `${event}: ${score}`,
  ledgerWon: (name, event) => `You beat ${name} at the Bowl in ${event}.`,
  ledgerLost: (name, event) => `${name} beat you at the Bowl in ${event}, and offered you a rematch.`,
});

export function challengeBoutLines(name, truck) {
  return Object.freeze({intro: `Tonight is a friendly rivalry. It's ${name} in ${truck}!`,
    won: `That's the bout! You take the win, and ${name} is ready for a rematch.`,
    lost: `${name} takes it! Chin up, because you can have a rematch whenever you want one.`});
}
