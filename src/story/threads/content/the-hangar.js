const ID = 'the-hangar';
const line = (speaker, words, extra) => ({speaker, words, ...extra});
const mark = (id, text) => ({type: 'mark', id: ID + '/' + id, text});
const marked = id => ({fact: 'mark', id: ID + '/' + id});
const eastBay = ['hangar', 'east-bay'];
const gate = ['tin-town', 'gate'];
const atBay = {reach: eastBay, within: 14};
const price = {fact: 'scrap', atLeast: 90};
const bought = marked('bought-them-out');
const ratsRaiding = {fact: 'feud', of: 'road-rats', atLeast: 'Raiding'};
const holds = ['checkpoints', 'signs'];
const yard = ['tin-town', 'yard'];
const spill = ['hangar', 'spill-culvert'];
const recoveryAge = nights => ({nights, since: 'spill-at-the-yard'});
const secondNight = recoveryAge(2);
const lostBeforePickup = {when: recoveryAge(3), to: 'spill-seized'};
const lateRecovery = {all: [secondNight, {any: [{part: 'dusk'}, {part: 'dark'}]}]};
const recoveryLines = [
  line('odessa', "That's the load we paid for. Put it down wherever the truck will stand, and I'll bring the jack."),
];
const recoveryEffects = [
  mark('engines-home', 'You brought a load of Hangar engines to Tin Town.'),
  mark('bought-load-recovered', 'You fetched the bought Hangar engines from the ditch and brought them to Tin Town.'),
];

function chase(cars) {
  return {
    mission: {
      id: ID + '/outrun-' + cars, kind: 'outrun', by: 'car', minutes: 2, outing: true, enemy: 'road-rats', cars, holds,
      cue: 'open.hangar.riders',
      rule: {awayMetres: 1400, riderStarts: ['first', 'second', 'third'].slice(0, cars)
        .map(which => ['hangar', 'rider-' + which])},
      outcomes: {
        away: {
          lines: [line('odessa', "You brought the load through, and I can't hear those buggies anymore.")],
          effects: [mark('outran-the-rats', 'You drew the Road Rats away from the Hangar with a loaded truck.'),
            {type: 'favour', person: 'east-bay-family', by: 1}],
          cue: 'open.hangar.unload', next: 'load-safe',
        },
        caught: {
          lines: [line('maud-bolt', "They came back with the engines you were carrying. They're gone for now, and our beds are still here.")],
          effects: [mark('load-lost', 'The Road Rats got a load of engines from the Hangar.')], next: 'lost-load',
        },
      },
    },
  };
}

function recoverWithRiders(cars) {
  return {
    mission: {
      id: ID + '/recover-with-' + cars, kind: 'outrun', by: 'car', minutes: 2, outing: true,
      enemy: 'road-rats', cars, holds, cue: 'open.hangar.riders',
      rule: {awayMetres: 1400, riderStarts: ['ridge', 'crossing', 'culvert'].slice(0, cars)
        .map(spot => ['hangar', 'spill-watch-' + spot])},
      outcomes: {
        away: {next: 'recover-to-yard'},
        caught: {
          lines: [line('odessa', "The Rats took the engines you were carrying. I hope you got a good look at their buggies, because they'll be back.")],
          effects: [mark('lost-bought-load', 'The Road Rats took the bought Hangar engines from the road.')],
          next: 'lost-load',
        },
      },
    },
  };
}

export default {
  id: ID,
  title: 'The Hangar',
  kind: 'find',
  reads: ['night', 'draw', 'scrap', 'mark', 'feud'],
  writes: ['find', 'mark', 'scrap', 'word', 'favour', 'feud', 'made'],
  cast: {},
  starts: {all: [{fact: 'night', atLeast: 2}, {fact: 'draw', name: 'start', chance: .55}]},
  sign: {kind: 'lights', at: ['hangar', 'east-lamp'], part: 'dark', seenWithin: 1800,
    lastsNights: 3, nightsNeeded: 2, cue: 'open.hangar.lamp'},
  beats: {
    lamp: {
      when: 'sign-seen',
      thoughts: ["There's a lamp moving under that curved roof. Somebody must be in there."],
      next: 'east-bay',
    },
    'east-bay': {
      when: atBay,
      effects: [{type: 'find', site: 'hangar'}],
      thoughts: ["There are engines under every sheet. I nearly stepped on somebody's supper."],
      lines: [
        line('maud-bolt', "I'm Maud Bolt, and that's my son Kit by the lamp. Would you put the sheet back when you've looked?"),
        line('kit-bolt', "We sleep here because it's the one bay where the roof doesn't drip. The engines keep the wind off our beds."),
        line('maud-bolt', "There's enough here to keep Tin Town's cars running for a year. I know which ones still turn, because Kit and I have tried every one."),
        line('maud-bolt', "We've seen the Rats watching the road. A load as heavy as that will leave them tracks they can follow.", {when: ratsRaiding}),
      ],
      choices: [
        {id: 'share', words: "I'll take two engines at a time if you keep the rest here.",
          plain: 'Maud points to two engines she can spare.',
          thought: "They get to keep their beds, but every trip will leave tracks from the Hangar to town.",
          hidden: 'The family keeps the Hangar. The Rats follow a loaded track on a later visit.',
          lines: [line('maud-bolt', 'Take two now and ask me again tomorrow. I want to be here when the next load goes.')],
          effects: [mark('shared-by-the-load', 'You agreed to take engines by the load, with the family keeping the Hangar.'),
            {type: 'word', person: 'east-bay-family', by: 1}], next: 'loading'},
        {id: 'buy', when: price, words: "I'll pay ninety scrap for all the engines and bring the truck round.",
          plain: 'The family starts folding their blankets.',
          thought: "I can get the engines off the floor in one trip, but they'll have to sleep somewhere else.",
          hidden: 'Maud and Kit move on. They are next seen at the Bus Ring.',
          lines: [line('maud-bolt', "Ninety will buy us a room in a bus for a while. Come to the Ring if you want to see where we ended up.")],
          effects: [{type: 'scrap', by: -90},
            mark('bought-them-out', 'You bought the Hangar engines for ninety scrap, and the family moved to the Bus Ring.')],
          next: 'loading'},
        {id: 'ask-auntie', words: "I'll ask Auntie Solder to decide, and I'll stand by what she says.",
          plain: 'Maud pulls the sheet back over the engines.',
          thought: "Auntie will listen to both of us. She might still tell me to come home empty.",
          hidden: 'Auntie rules that the east bay belongs to the family. The engines stay with them.',
          next: 'auntie'},
        {id: 'ask-ring', words: "I'll ask the Bus Ring to put a bench here and keep you on.",
          plain: 'Kit holds the lamp up so you can see the empty west bay.',
          thought: "Tin Town will have to pay for parts, but there'll be somebody here who can fit them.",
          hidden: 'The Bus Ring takes the west bay, and the Bolts keep the east bay as paid keepers.', next: 'gasket'},
        {id: 'leave', by: 'go', when: {reach: ['hangar', 'road'], within: 20}, words: "I'll leave the engines where they are.",
          plain: 'The truck is empty.',
          thought: "That truck could carry a year's worth of engines. Maud and Kit would still have to sleep here after it left.",
          hidden: 'The family stays with the engines and makes its own arrangements.',
          effects: [mark('left-the-family', 'You left the engines with the family at the Hangar.')], next: 'left-alone'},
      ],
    },
    auntie: {
      when: {reach: ['tin-town', 'hearth'], within: 12},
      lines: [
        line('auntie-solder', "If their beds are in the east bay, it's their home. You asked me to decide, and that's my answer."),
        line('auntie-solder', "I'll send them a door that shuts. The engines stay with them, and nobody puts a bench where they sleep."),
      ],
      thoughts: ["I said I'd stand by her answer. Odessa will have to make do with what she has."],
      effects: [mark('family-housed', "You took Auntie Solder's ruling, and the east bay became the Bolt family's home."),
        {type: 'word', person: 'east-bay-family', by: 1}],
      next: 'housed',
    },
    gasket: {
      when: {reach: 'gasket', within: 8},
      lines: [
        line('gasket', "I'll work in the west bay and pay Maud and Kit to keep the place. If somebody wants a part, I'll sell it to them, whoever they are."),
        line('gasket', "I've worked out of a box for years. If you want to see me smile, come back when I've found a drawer for every spanner."),
      ],
      thoughts: ["She'll sell to the Rats as readily as she sells to us. At least the family can keep their beds."],
      effects: [mark('tinkers-moved-in', 'The Bus Ring set a bench in the Hangar and hired the family as keepers.'),
        {type: 'made', id: ID + '/west-bench', text: 'The Bus Ring put a workbench in the west bay of the Hangar.'},
        {type: 'word', person: 'bus-ring', by: 1}, {type: 'word', person: 'east-bay-family', by: 1}],
      next: 'ring-keeps-it',
    },
    loading: {
      when: atBay,
      lines: [
        line('kit-bolt', "They're all strapped down. Take it slowly until you're clear of the door.", {when: bought}),
        line('kit-bolt', "I used the good rope for these two. Keep to the hard road or they'll cut tracks right down to the clay.", {when: {not: bought}}),
      ],
      choices: [
        {id: 'drive-load', by: 'do', words: "I'll drive this load to the yard.",
          plain: 'The bed sits low over the tyres.',
          thought: "If I wreck it, the tow can get me home, but the engines will be left out there.",
          hidden: 'A loaded drive via the Boneyard road records tracks.', next: 'haul', cue: 'open.hangar.load'},
      ],
    },
    haul: {
      mission: {
        id: ID + '/haul', kind: 'drive', by: 'car', minutes: 3, outing: true, holds,
        rule: {moments: ['road', 'yard'], success: 'unloaded', wrecked: 'spilled'},
        outcomes: {
          unloaded: {
            lines: [
              line('odessa', "That's the whole lot, and I can see your tyre marks halfway to the Boneyard.", {when: bought}),
              line('odessa', "That's two we can use. I could follow those tyre marks all the way back myself, and anybody with eyes could do the same.", {when: {not: bought}}),
            ],
            effects: [mark('tracks-home', 'Your loaded drive from the Hangar left tracks that could be followed.'),
              mark('engines-home', 'You brought a load of Hangar engines to Tin Town.')],
            cue: 'open.hangar.unload', next: [{when: bought, to: 'bought-out'}, {to: 'later-load'}],
          },
          spilled: {
            lines: [
              line('odessa', "The tow driver saw the engines slide into the ditch at the culvert. Bring the truck back for them after you've had a night's rest.", {when: bought}),
              line('odessa', "The tow driver saw the two engines go into the ditch. Somebody will find them if they follow your tracks.", {when: {not: bought}}),
            ],
            effects: [mark('tracks-home', 'Your loaded drive from the Hangar left tracks that could be followed.'),
              {...mark('bought-load-spilled', 'The bought Hangar engines spilled into the ditch at the culvert.'), when: bought},
              {...mark('load-lost', 'The load of Hangar engines was left on the road after a wreck.'), when: {not: bought}}],
            next: [{when: bought, to: 'spill-at-the-yard'}, {to: 'later-load'}],
          },
        },
      },
      notes: {routeStops: [
        {id: 'road', at: ['hangar', 'road'], within: 24},
        {id: 'yard', at: ['tin-town', 'yard'], within: 40},
      ]},
    },
    'spill-at-the-yard': {when: {reach: yard, within: 40}, next: [lostBeforePickup, {to: 'spill-pickup'}], notes: {expiry: lostBeforePickup}},
    'spill-pickup': {
      when: {all: [recoveryAge(1), {reach: spill, within: 22}]},
      thoughts: [
        {thought: "The engines are still in the ditch. I can see buggy tracks on the far side of the ridge.",
          when: {not: secondNight}},
        {thought: "The buggy tracks come up to the crossing now. I'll have to get this load moving before the Rats do.",
          when: {all: [secondNight, {not: lateRecovery}]}},
        {thought: "Two sets of tracks come all the way down to the ditch. I can hear another engine behind the ridge.",
          when: lateRecovery},
      ],
      choices: [
        {id: 'reload', by: 'do', words: "I'll winch the engines back onto the truck.",
          plain: 'The strap hooks are still on the bed.',
          thought: "The load is already paid for. All it needs now is a driver who can get it home.",
          hidden: 'The first morning has a clear road. On the second, two Rats come after the truck. A third joins them at dusk.',
          cue: 'open.hangar.load',
          next: [{when: lateRecovery, to: 'recover-with-three'}, {when: secondNight, to: 'recover-with-two'}, {to: 'recover-quiet'}]},
      ],
      notes: {expiry: lostBeforePickup},
    },
    'spill-seized': {
      lines: [line('odessa', "A driver saw the Rats winch the engines out of the ditch this morning. We left them there one night too long.", {radio: true})],
      effects: [mark('lost-bought-load', 'The Road Rats took the bought Hangar engines from the road.')],
      next: 'lost-load',
    },
    'recover-quiet': {
      mission: {
        id: ID + '/recover-quiet', kind: 'drive', by: 'car', minutes: 3, outing: true, holds,
        rule: {moments: ['yard'], success: 'unloaded', wrecked: 'spilled'},
        outcomes: {
          unloaded: {lines: recoveryLines, effects: recoveryEffects, cue: 'open.hangar.unload', next: 'bought-out'},
          spilled: {
            lines: [line('odessa', "The engines are back in the ditch. You can still fetch them, but the tracks won't stay yours for long.")],
            next: 'spill-pickup',
          },
        },
      },
      notes: {routeStops: [{id: 'yard', at: yard, within: 40}]},
    },
    'recover-with-two': recoverWithRiders(2),
    'recover-with-three': recoverWithRiders(3),
    'recover-to-yard': {
      mission: {
        id: ID + '/recover-to-yard', kind: 'drive', by: 'car', minutes: 2, outing: false, holds,
        rule: {moments: ['yard'], success: 'unloaded', wrecked: 'spilled'},
        outcomes: {
          unloaded: {lines: recoveryLines, effects: recoveryEffects, cue: 'open.hangar.unload', next: 'bought-out'},
          spilled: {
            lines: [line('odessa', "The engines are back in the ditch. The Rats know where to look now, so you'll have company if you go back.")],
            next: 'spill-pickup',
          },
        },
      },
      notes: {routeStops: [{id: 'yard', at: yard, within: 40}]},
    },
    'later-load': {
      when: {all: [{nights: 1}, atBay]},
      lines: [
        line('kit-bolt', "I saw the Rats looking down at the tracks you left. They know where we are now."),
        line('maud-bolt', "I can send you off loaded while they're still on the road, or we can stay here and turn them out of the bay. If we give up the engines, they'll leave us our beds."),
        line('maud-bolt', "There are three buggies tonight. They've been getting bolder all week.", {when: ratsRaiding}),
      ],
      choices: [
        {id: 'run', by: 'do', words: "I'll take the load out now and draw them away from the bay.",
          plain: 'The truck is loaded and its nose points at the road.',
          thought: "The Rats want the engines, so they'll follow the truck. If they catch me, they'll have the load.",
          hidden: 'The Road Rats pursue the loaded truck.', next: [{when: ratsRaiding, to: 'three-riders'}, {to: 'two-riders'}]},
        {id: 'hold', by: 'do', words: "I'll stay in the bay and help you turn them out.",
          plain: 'Maud sets a hot brand beside the doorway.',
          thought: "I can keep them away from the engines if I hold the doorway, but they can knock me down if I let them get close.",
          hidden: 'The Road Rats come on foot after the engines.', next: 'defend', cue: 'open.hangar.riders'},
        {id: 'give-load', words: "I'll leave the engines out for them and stay with you.",
          plain: 'Maud has cleared a spot outside the bay.',
          thought: "They'll get what they came for, and the family can keep their home.",
          hidden: 'The load goes to the Rats. Maud and Kit stay.',
          effects: [mark('load-surrendered', 'You gave up the load of engines so the family could stay in the Hangar.')], next: 'gave-load'},
      ],
    },
    'two-riders': chase(2),
    'three-riders': chase(3),
    defend: {
      mission: {
        id: ID + '/defend', kind: 'defend', by: 'foot', minutes: 2, outing: true, enemy: 'road-rats', holds,
        rule: {at: ['hangar', 'road'], entries: [['hangar', 'left-door'], ['hangar', 'right-door']],
          count: 2, drivenOutEndsIt: 2, weapons: ['brand']},
        outcomes: {
          won: {
            lines: [line('maud-bolt', "They've gone back to their buggies. I'll keep a lamp for you in this bay as long as I've a roof.")],
            effects: [mark('held-the-bay', 'You drove the Road Rats away from the Hangar and kept the engines safe.'),
              {type: 'feud', of: 'road-rats', by: 1}, {type: 'favour', person: 'east-bay-family', by: 1}],
            next: 'bay-held',
          },
          lost: {
            lines: [line('kit-bolt', "They rolled the engines out while you were down. Can you sit up if I put this blanket behind you?")],
            effects: [mark('load-lost', 'The Road Rats got a load of engines from the Hangar.')], next: 'lost-load',
          },
        },
      },
    },
  },
  ends: ['bought-out', 'housed', 'ring-keeps-it', 'left-alone', 'gave-load', 'load-safe', 'bay-held', 'lost-load', 'missed'],
  ignored: {afterNights: 3, effects: [mark('missed-lamp', 'You let the lamp at the Hangar go out without visiting.')], next: 'missed'},
  later: [
    {id: 'bus-room', by: 'maud-bolt', at: 'bus-ring', when: bought,
      lines: [line('maud-bolt', "That scrap got us the back seat of a bus to sleep on. We'll miss the space, but it's warm enough if Kit keeps his feet out of the gap.")]},
    {id: 'bench-work', by: 'gasket', at: 'hangar', when: marked('tinkers-moved-in'),
      lines: [line('gasket', "Kit keeps the little parts in jam jars. I've never found a bolt so fast in my life.")]},
    {id: 'engines-stayed', by: 'maud-bolt', at: 'hangar', when: marked('left-the-family'),
      lines: [line('maud-bolt', "You left us the engines, so Kit traded one for a stove. If you come in, you can warm your hands on it.")]},
    {id: 'lost-lamp', by: 'dot', at: 'tin-town', when: marked('missed-lamp'),
      lines: [line('dot', "A traveller said a family was living under the Hangar roof. That lamp's been dark for days now. I hope they found a place out of the wind.")]},
  ],
  notes: {
    load: 'The truck and outcome marks represent the engines as salvage.',
    recovery: "Stage the bought load's spill at the named culvert. Keep the load there until it is fetched or the Rats seize it. Use the same spot for any spill on the way home and the original tow-yard beat to date the tracks.",
  },
};
