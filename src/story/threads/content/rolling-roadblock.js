// The written scenes are in docs/story/threads/rolling-roadblock.md.
const ID = 'rolling-roadblock';
const marked = name => ({fact: 'mark', id: `${ID}/${name}`});
const mark = (name, text) => ({type: 'mark', id: `${ID}/${name}`, ...(text ? {text} : {})});
const lugRespectsYou = {fact: 'mark', id: 'salt-mile/won-clean'};
const ringRefused = {fact: 'mark', id: 'whose-tools/ring-refused-the-rats'};
const spikes = marked('borrowed-spikes');
const heldShut = mark('road-shut-at-dusk', 'The Road Rats kept the Mall Road shut at dusk.');
const openRoad = mark('road-open-at-dusk', 'You got the Mall Road open at dusk for a week.');
const pushedOff = mark('pushed-off', 'The Road Rats pushed you off the Mall Road when you tried to open it at dusk.');
const quarrel = mark('set-two-enemies-on', 'You led the Road Rats past the burn and started a quarrel with the Ash Men.');
const holds = ['checkpoints', 'signs'];

export default {
  id: ID,
  title: 'The rolling roadblock',
  kind: 'trouble',
  reads: ['night', 'mark'],
  writes: ['mark', 'word', 'feud'],
  cast: {}, // The cart driver is Finch. The other drivers are Road Rats, with Lug in the middle only if he knows you.
  starts: {all: [{fact: 'night', atLeast: 2}, {not: {fact: 'thread', id: ID, at: 'any'}},
    {fact: 'draw', name: 'start', chance: .5}]},
  sign: {kind: 'wreckage', at: 'bean-cart-ditch', seenWithin: 350, lastsNights: 3, cue: 'open.roadblock.cart'},
  beats: {
    sign: {
      when: 'sign-seen',
      thoughts: ["That cart's on its side. Those three tyre tracks run right across the road."],
      next: 'finch',
    },
    finch: {
      when: {reach: 'bean-cart-ditch'},
      lines: [
        {speaker: 'finch', words: "I was bringing the Glasshouse's beans home. That's a week's beans in the dust."},
        {speaker: 'finch', words: "I'm all right. Three Road Rats' trucks came up behind me, all in a row. I went down here because there wasn't enough road left for me."},
        {speaker: 'finch', words: "They do it every dusk. They went by so close that the middle one had a bean stalk stuck in its mirror."},
        {speaker: 'finch', words: "The Crow's Step looks down on this road. You could watch them without having to be on it."},
      ],
      next: 'plan',
    },
    plan: {
      lines: [
        {speaker: 'finch', when: lugRespectsYou, words: "Lug is in the middle truck now. I heard him tell the others he'd leave room for the driver who beat him fair on the salt, but only once."},
        {speaker: 'gasket', radio: true, when: {all: [ringRefused, {not: spikes}]},
          words: "The Ring won't mend for the Rats now. If you come by before dusk, I'll lend you our road spikes. They'll do for the truck that tries to follow you through the gap."},
      ],
      choices: [
        {id: 'watch', by: 'go', when: {not: marked('watched-the-turn')}, words: "I'll watch from the Crow's Step.",
          plain: 'Watching costs one dusk, and the trucks keep the road for that run.',
          thought: "I can see where they turn if I wait up there instead of trying the road tonight.",
          hidden: 'Watching reveals the turn and the pinch between wrecks.', next: 'watch'},
        {id: 'borrow', by: 'go', when: {all: [ringRefused, {not: spikes}]}, words: "I'll go to the Ring for the spikes.",
          plain: 'The detour costs the rest of this afternoon.',
          thought: 'I can use the spikes to stop a truck following me without leaving them in the road for everybody else.',
          hidden: 'One trailing truck falls back when it sees the spikes. The player rolls them up again after the run and takes them home.',
          next: 'ring'},
        {id: 'gap', by: 'go', words: "I'll take the gap between the wrecks.",
          plain: "Only one truck will fit through, but the Rats can come back next week.",
          thought: "If I get there ahead of the middle truck, the others won't have room to run me off.",
          hidden: 'Scouting gives a clean approach to the gap. Lug lifts once if he knows the driver.',
          next: 'gap'},
        {id: 'burn', by: 'go', words: "I'll lead them past the burn.",
          plain: 'The Ash Men watch that edge, and people camp below their lookouts.',
          thought: "The Rats will leave this road if the Ash Men come after them. The camps down there will have to live with what follows.",
          hidden: 'The Ash Men mistake three trucks for a raid. The roadblock ends and the two groups start searching the camps.',
          next: 'chase'},
        {id: 'leave', by: 'go', words: "I'll leave the road to them at dusk.",
          plain: 'The Glasshouse can still take carts out by day.',
          thought: "The growers can travel earlier. It won't give Finch back the beans he lost.",
          hidden: 'The dusk road stays closed. The growers lose the cooler trips.',
          effects: [heldShut], next: 'left'},
      ],
    },
    ring: {
      when: {reach: 'bus-ring'},
      lines: [{speaker: 'gasket', words: "Here are the spikes. Bring them back when you're done, and don't leave them out for a bean cart."}],
      effects: [mark('borrowed-spikes', 'Gasket lent you the Ring’s road spikes.')],
      next: 'plan',
    },
    watch: {
      when: {all: [{reach: 'crows-step'}, {part: 'dusk'}]},
      cue: 'open.roadblock.engines',
      thoughts: ["I can see the whole road from here. If I stay beyond the light of their lamps, I can watch where they turn."],
      mission: {
        id: `${ID}/watch`, kind: 'lookout', by: 'car', minutes: 2, holds,
        rule: {via: 'crows-step', destination: 'roadblock-watch-exit', lookoutSpots: ['roadblock-turn'],
          riderStarts: [], viaWithin: 25, within: 30, seenAfterSeconds: 8, turnsIn: 12, coneDegrees: 40},
        outcomes: {
          'not-seen': {
            lines: [{speaker: 'you', words: "All three turn at the same wreck and go through the gap one at a time. I can get through before they spread across the road again."}],
            effects: [mark('watched-the-turn', 'You watched the Rats turn and saw how they use the gap.')], next: 'plan',
          },
          seen: {
            lines: [{speaker: 'you', words: "Their lamps are coming up the hill. I saw the wreck where they turn, but I didn't see how long they take to line up again."}],
            effects: [mark('watched-the-turn'), mark('lookout-seen')], next: 'plan',
          },
        },
      },
    },
    gap: {
      when: {all: [{reach: 'wreck-gap'}, {part: 'dusk'}]},
      cue: 'open.roadblock.engines',
      thoughts: ["They can take up a whole road, but they can't take up a gap wider than one truck.",
        "I'll stop the car between the wrecks before their lamps get here, and stay there until they give up."],
      mission: {
        // The trucks come back from their turn abreast; the car must be in the opening when they reach the wrecks
        // (ROADBLOCK-PLAN-AND-GAP).
        id: `${ID}/gap`, kind: 'gap', by: 'car', minutes: 2, holds, enemy: 'road-rats', cars: 3,
        rule: {at: 'wreck-gap', scouted: marked('watched-the-turn'), alerted: marked('lookout-seen'),
          liftOnce: lugRespectsYou, spikes, returnSpikes: 'bus-ring', moments: ['wedged']},
        thoughts: [{thought: "They've turned in together and jammed against the wrecks. I'll keep the car right here.",
          moment: 'wedged'}],
        outcomes: {
          held: {cue: 'open.roadblock.through', lines: [
            {speaker: 'finch', radio: true, words: "I saw them try to turn together. Two of them are stuck sideways, and the third is towing them out one at a time."},
            {speaker: 'finch', radio: true, words: "We've got the road for now. They'll have those trucks straight again by next week."},
          ], effects: [openRoad, {type: 'word', person: 'glasshouse', by: 1}], next: 'week-open'},
          broke: {next: 'lost'},
          'shooting-first': {next: 'lost'},
        },
      },
    },
    chase: {
      when: {all: [{reach: 'burn-edge-turn'}, {part: 'dusk'}]},
      cue: 'open.roadblock.engines',
      lines: [{speaker: 'you', words: "I'll keep their lamps in my mirror until the lookouts see them. Then I'm going home by the low road."}],
      mission: {
        id: `${ID}/burn`, kind: 'outrun', by: 'car', minutes: 2, holds, enemy: 'road-rats', cars: 3,
        rule: {riderStarts: ['roadblock-truck-left', 'roadblock-truck-middle', 'roadblock-truck-right'],
          awayMetres: 1000, via: 'roadblock-burn-edge', liftOnce: lugRespectsYou},
        outcomes: {
          away: {cue: 'open.roadblock.alarm', lines: [
            {speaker: 'you', words: "The lookouts are ringing the alarm. The trucks have turned away from me, and the Ash Men are going down after them."},
          ], effects: [quarrel, {type: 'feud', of: 'road-rats', by: 1}, {type: 'feud', of: 'ash-men', by: 1}],
          next: 'quarrel'},
          caught: {next: 'lost'},
        },
      },
    },
    'week-open': {
      when: {reach: 'finch'},
      lines: [{speaker: 'finch', words: "We can bring the next cart up in the cool. If they come back next week, we'll have to get through that gap again."}],
      notes: 'The road is open for seven banked nights from the held outcome. The open mark records that week, without promising a permanent opening.',
      choices: [
        {id: 'take-gap-again', by: 'go', when: {all: [{nights: 7, since: 'week-open'}, {not: marked('ran-the-gap-again')}]},
          words: "I'll run the gap again now that they're back.",
          plain: 'The trucks have returned after a week.',
          thought: "I know the gap, but the trucks have had a week to put themselves back together.",
          hidden: 'A second pass can buy one more week. Lug has already spent his one lift if it happened on the first pass.',
          effects: [mark('ran-the-gap-again')], next: 'gap'},
        {id: 'end-week', words: "I'll leave the next run to the growers.",
          plain: 'The growers have a week of cool trips before the trucks return.',
          thought: 'Finch has time to get a few good loads through.',
          hidden: 'This closes the story at the end of the current run.', next: 'open-for-a-week'},
      ],
    },
    lost: {
      lines: [{speaker: 'finch', words: "I saw you get off the road. Leave the trucks for tonight. We'll bring the next cart up in daylight."}],
      effects: [pushedOff, heldShut], next: 'left',
    },
  },
  ends: ['open-for-a-week', 'quarrel', 'left', 'ignored'],
  ignored: {afterNights: 3, effects: [heldShut], next: 'ignored'},
  later: [
    {id: 'short-rows', by: 'finch', at: 'glasshouse', when: marked('road-shut-at-dusk'),
      lines: [{speaker: 'finch', words: "We're making the bean runs in daylight now. We bring less each time so we can get the cart back before the trucks come out."}]},
    {id: 'who-tried', by: 'finch', at: 'glasshouse', when: marked('pushed-off'),
      lines: [{speaker: 'finch', words: "Marigold heard you went at those trucks for our beans. She says the Glasshouse won't forget who tried, even though the road stayed shut."}]},
    {id: 'camps-pay', by: 'rell', at: 'tin-town', when: marked('set-two-enemies-on'),
      lines: [{speaker: 'rell', words: "The Ash Men stopped our carts and asked where the Rats had gone. Then the Rats stopped us and asked the same about the Ash Men. We took the long way home and had no wood left for supper."}]},
  ],
};
