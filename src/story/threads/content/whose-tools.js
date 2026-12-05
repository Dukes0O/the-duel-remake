// Whose tools (docs/story/threads/whose-tools.md). OPEN-T-TOOLS places and loads it.
const ID = 'whose-tools';
const line = (speaker, words) => ({speaker, words});
const mark = (name, text) => ({type: 'mark', id: ID + '/' + name, text});
const marked = id => ({fact: 'mark', id});
const ringFriend = {fact: 'word', of: 'bus-ring', atLeast: 'Friendly'};
const glassCold = {fact: 'word', of: 'glasshouse', is: 'Cold'};
const glassWary = {fact: 'word', of: 'glasshouse', is: 'Wary'};
const marketPeace = marked('market-day/quarrel-mended');
const occupiedBay = marked('the-hangar/family-housed');
const refused = marked(ID + '/ring-refused-the-rats');
const gasket = words => line('gasket', words);
const marigold = words => line('marigold', words);
const holds = ['checkpoints', 'signs'];

export default {
  id: ID,
  title: 'Whose tools',
  kind: 'feud',
  reads: ['night', 'word', 'mark'],
  writes: ['find', 'word', 'mark', 'feud'],
  cast: {},
  starts: {all: [{fact: 'night', atLeast: 2}, {not: {fact: 'thread', id: ID, at: 'any'}},
    {fact: 'draw', name: 'start', chance: .5}]},
  sign: {kind: 'thing', at: 'bus-ring', seenWithin: 35, part: 'day', lastsNights: 3, cue: 'open.ring.ratchet'},

  beats: {
    blocks: {
      when: 'sign-seen',
      lines: [
        gasket("Your part is on the bench. I would have brought it out, but Sump wants this buggy by dark."),
        gasket("I mend anything with a wheel on it for anybody. I mended the buggy that went through the Glasshouse, and I've been sorry every day since."),
        {...gasket("Marigold took the frames I made her. I don't know if she'll take my word about another buggy."), when: marketPeace},
      ],
      thoughts: ["I only came for a part. I can see the Rats' paint under the mud."],
      effects: [{type: 'find', site: 'bus-ring'}],
      choices: [
        {id: 'refuse', words: "Will you turn the Rats away if I stay when they come?",
          plain: "Gasket sets the spanner down. The buggy is still on blocks.",
          thought: "If they can't get their buggy, they'll try to put her shop out of work.",
          hidden: "Gasket turns down the job provisionally. Sump's riders come at dusk.",
          lines: [gasket("I can tell them no once. If Sump's riders can take our tools away for saying it, there won't be a Ring by morning.")],
          next: 'hold-the-ring'},
        {id: 'carry', words: "I'll go to Marigold and tell her what you told me.",
          plain: "Gasket looks across at the buggy.",
          thought: "I can tell her what Gasket regrets, but I can't promise she'll ever stop taking their work.",
          hidden: "Marigold hears the message. Her welcome depends on the Glasshouse's word for the player.",
          lines: [gasket("Tell her I knew whose buggy it was and I'm sorry I took that job. Tell her exactly that, please.")],
          next: 'at-the-glass'},
        {id: 'buy-and-go', by: 'go', words: "I'll take my part and leave you to your work.",
          plain: "The part is ready on the bench.",
          thought: "They'll still be angry with each other tomorrow.",
          hidden: "The usual work goes on. Marigold hears who was at the Ring.",
          next: 'passed'},
      ],
    },

    'hold-the-ring': {
      when: {all: [{reach: 'bus-ring'}, {part: 'dusk'}]},
      lines: [gasket("Those are Sump's riders. They want their buggy, and if they can't have it, they're taking the tools they paid us to use. Come out here with the Brand and help me hold the yard.")],
      thoughts: ["I told Gasket I'd stay. If they get past me to the bench, I can't keep that promise."],
      mission: {
        id: ID + '/hold-the-ring', kind: 'defend', by: 'foot', enemy: 'road-rats', minutes: 2, holds,
        rule: {
          at: ['bus-ring', 'workbench'], entries: [['bus-ring', 'outer-gap'], ['bus-ring', 'tyre-stack'], ['bus-ring', 'road-gap']],
          count: 3, drivenOutEndsIt: 2, weapons: ['brand'],
        },
        outcomes: {
          won: {
            lines: [gasket("They've gone. We haven't got their pay, but we still have our tools, and I'm telling them no next time too.")],
            effects: [mark('ring-refused-the-rats', "You stood with Gasket when the Bus Ring refused the Road Rats' work."),
              {type: 'word', person: 'bus-ring', by: 1}, {type: 'feud', of: 'road-rats', by: 1}],
            next: 'at-the-glass',
          },
          lost: {
            lines: [gasket("They've taken the tool chest as surety. I'll finish their buggy to get it back, because I've got people to feed.")],
            effects: [mark('ring-overrun', "Sump's riders took the Ring's tool chest until their buggy was finished.")],
            next: 'at-the-glass',
          },
        },
      },
    },

    'at-the-glass': {
      when: {reach: 'glasshouse'},
      lines: [
        {...marigold("I heard you were at the Ring. A friend of theirs can leave the car outside my glass until I know where we stand."), when: ringFriend},
        {...marigold("What have you come to tell me about the tinkers?"), when: {not: ringFriend}},
      ],
      effects: [{type: 'find', site: 'glasshouse'},
        {type: 'word', person: 'glasshouse', set: 'Wary', when: {all: [ringFriend, {not: glassCold}]}}],
      next: 'say-it',
    },

    'say-it': {
      lines: [
        {...marigold("The last buggy took eleven frames. If the Rats stop trusting her work, they won't bring her another one."), when: {not: refused}},
        {...marigold("If Gasket has really turned them away, I'll take my cart there myself. I need it mended, and I won't ask her to do it for nothing."), when: refused},
        {...marigold("I want you to go in after dark and undo what she tightened. They'll blame her work, and there won't be any more trade between them."), when: {not: refused}},
      ],
      choices: [
        {id: 'give-her-words', words: "Gasket knew whose buggy it was, and she's sorry she took the job.",
          plain: "Marigold waits by the gate.",
          thought: "I can give her Gasket's words. I can't ask her to forget the glass.",
          hidden: "Cold stays Cold. A Wary Glasshouse hears her out but wants to see Gasket unless the market truce or the refusal stands. Others agree to trade with the Ring.",
          effects: [mark('spoke-for-gasket', "You carried Gasket's own words to Marigold.")],
          next: [{when: glassCold, to: 'cold-answer'},
            {when: {all: [glassWary, {not: {any: [refused, marketPeace]}}]}, to: 'wary-answer'}, {to: 'trade'}]},
        {id: 'undo', by: 'go', when: {not: refused}, words: "I'll go back to the Ring after dark.",
          plain: "Marigold looks towards the Ring. Nobody there knows what she has asked.",
          thought: "The Rats will walk away, and Gasket will lose the work that feeds her people.",
          hidden: "The player can spoil the job only if nobody sees. A witness stops the work and tells Gasket.",
          next: 'night-at-the-ring'},
        {id: 'both', words: "The Ring is my friend as well, and I'm still coming here if you'll have me.",
          plain: "Marigold moves aside but leaves the gate shut.",
          thought: "I can keep both friendships, but I can't make them like each other.",
          hidden: "The Glasshouse stays Wary if already cooled, or cools to Wary if it was warmer. The Ring's word stays as it was.",
          lines: [marigold("I'll speak to you at the gate. If you bring Gasket with you, I'll speak to her too, but I won't lay two more places at my table.")],
          effects: [mark('kept-both-and-said-so', "You told Marigold that the Bus Ring was your friend as well."),
            {type: 'word', person: 'glasshouse', set: 'Wary', when: {not: glassCold}}],
          next: 'both-said',
        },
      ],
    },

    'cold-answer': {
      lines: [marigold("I heard what you said. If Gasket wants to say it to me herself, she knows the way. I'll leave you at the gate.")],
      next: 'words-left',
    },

    'wary-answer': {
      lines: [marigold("I believe you heard her say it. I want her here when I ask what she'll do the next time they bring her a buggy.")],
      choices: [
        {id: 'bring-gasket', by: 'go', words: "I'll ask Gasket to come to your gate herself.",
          plain: "Marigold pulls a second stool up to the gate.",
          thought: "I'll have to go back for her. She might say something Marigold doesn't want to hear.",
          hidden: "Walk with Gasket from the Ring to the gate. Both agree to trade even though Gasket won't bar the Rats.",
          next: 'ask-gasket'},
        {id: 'leave-words', words: "I'll leave you with what she said.",
          plain: "The second stool is empty.",
          thought: "I can leave her words here without making promises for her.",
          hidden: "The Glasshouse stays Wary and trade stays cold.",
          next: 'words-left'},
      ],
    },

    'ask-gasket': {
      when: {reach: 'bus-ring'},
      lines: [
        gasket("I'll walk up with you. I can mend her cart, but I won't tell her I've shut my doors to anybody when I haven't."),
        {...gasket("I can't even move a bench into the Hangar these days. There's a family in the east bay, and they need the room."), when: occupiedBay},
      ],
      next: 'trade',
    },

    trade: {
      when: {reach: 'glasshouse'},
      lines: [
        {...gasket("I can't make that day come right. I can come over here and do a day's work on your cart."), when: {chose: 'bring-gasket'}},
        marigold("I'll bring my cart to the Ring when it needs work. I can do that and still wish the Rats would stay away from it."),
      ],
      effects: [{type: 'word', person: 'glasshouse', by: 1},
        mark('trade-again', "Marigold agreed to take the Glasshouse cart to the Bus Ring again.")],
      next: 'trading',
    },

    'night-at-the-ring': {
      when: {all: [{reach: 'bus-ring'}, {part: 'dark'}]},
      thoughts: ["That's the Rats' buggy. If anyone sees me by it, Gasket will know who did it."],
      mission: {
        id: ID + '/undo-the-work', kind: 'onfoot', by: 'foot', minutes: 3, holds, cue: 'open.ring.spotted',
        rule: {destination: ['bus-ring', 'rat-buggy'], wrenchSeconds: 5, unseenOnly: true},
        outcomes: {
          unseen: {
            cue: 'open.ring.tool-down',
            effects: [mark('spoiled-the-buggy', "You spoiled Gasket's work unseen, and the Rats took their trade away from the Ring.")],
            next: 'no-more-work',
          },
          seen: {
            lines: [gasket("That's my work you're undoing. Leave it where it is, and please go.")],
            effects: [{type: 'word', person: 'bus-ring', by: -1},
              mark('caught-at-the-buggy', "Gasket caught you trying to spoil her work on the buggy.")],
            next: 'caught',
          },
        },
      },
    },

    'no-more-work': {
      when: {all: [{reach: 'bus-ring'}, {part: 'day'}]},
      lines: [
        gasket("The buggy wouldn't move out of the yard. They took it away on a rope and said they'd take all their work somewhere else."),
        gasket("I haven't got enough other jobs to keep the benches open. We've put one away already."),
        {...gasket("There isn't room to move a bench into the Hangar either. There's a family living in the east bay."), when: occupiedBay},
        {...gasket("I can try taking a bench to the Hangar and mending the haulers' wheels there. It won't pay enough to keep this yard open all week."), when: {not: occupiedBay}},
      ],
      thoughts: ["Marigold got what she wanted. I don't think she knows whose bench went away."],
      effects: [{type: 'word', person: 'glasshouse', by: 1}],
      next: 'spoiled',
    },
  },

  ends: ['trading', 'words-left', 'both-said', 'spoiled', 'caught', 'passed'],
  ignored: {afterNights: 3, next: 'passed',
    effects: [mark('left-the-buggy', "You left the Ring to finish the Road Rats' buggy.")]},
  later: [
    {id: 'the-same-bench', by: 'gasket', at: 'bus-ring', when: {ended: 'passed'},
      lines: [gasket("The Rats collected their buggy. The growers are still fixing their own cart.")],
    },
    {id: 'the-empty-bench', by: 'gasket', at: 'bus-ring', when: marked(ID + '/spoiled-the-buggy'),
      lines: [gasket("We don't take walk-in work every day now. There aren't enough jobs to pay someone to wait by the bench.")],
    },
  ],
  notes: {
    sign: 'The buggy is on blocks beside the workbench when the player comes for a part.',
    goodwill: 'Use the existing Bus Ring hostility towards the Glasshouse. Apply the cool word at the greeting, before the choices.',
    defending: 'The riders try to get a hand to the tool chest. They leave with it if the player is knocked down, gets back into the car or fails to drive two away in time.',
    sabotage: 'Walk through the gaps between the lamps and use the wrench at the buggy. Any sighting ends it before work is spoiled.',
    livelihood: 'After the Rats take their trade away, walk-in work becomes less frequent. If the east bay is occupied, a bench cannot be moved to the Hangar.',
    trade: 'When asked, Gasket walks with the player back to the Glasshouse gate.',
  },
};
