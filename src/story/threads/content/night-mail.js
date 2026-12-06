// The night mail (docs/story/threads/night-mail.md). OPEN-T-FRIENDS places and loads it.
const ID = 'night-mail';
const line = (speaker, words) => ({speaker, words});
const radio = (speaker, words) => ({speaker, words, radio: true});
const mark = (name, text) => ({type: 'mark', id: ID + '/' + name, text});
const marked = id => ({fact: 'mark', id});
const buoyFound = {fact: 'found', site: 'bell-buoy'};
const heardTwo = marked('radio-hill-voice/heard-two-voices');
const parrotUnavailable = {any: [marked('radio-hill-voice/took-the-set'), marked('radio-hill-voice/two-voices')]};
const toldTheVoice = marked(ID + '/told-the-voice');
const delivered = marked(ID + '/valve-delivered');
const missed = mark('dawn-missed', "Wick used up Radio Hill's spare battery to answer the dawn call when he had no sound valve.");
const hetty = words => radio('hetty', words);
const bern = words => line('bern', words);
const imre = words => line('captain-imre', words);
const holds = ['checkpoints', 'signs'];
const ships = 'ships-in-sand';

export default {
  id: ID,
  title: 'The night mail',
  kind: 'need',
  reads: ['night', 'found', 'mark', 'feud'],
  writes: ['find', 'word', 'mark'],
  cast: {},
  starts: {all: [{fact: 'night', atLeast: 3}, {not: {fact: 'thread', id: ID, at: 'any'}},
    {fact: 'draw', name: 'start', chance: .5}]},
  sign: {kind: 'call', at: 'radio-hill', part: 'dark', lastsNights: 1, cue: 'open.night-mail.call'},

  beats: {
    call: {
      when: 'sign-seen',
      lines: [
        hetty("This is Hetty on Radio Hill. The ships' radio has lost a valve, and Bern has one spare. Can you carry it for us?"),
        hetty("The crews on the other Deck Folk ships call the Patience at dawn. If nobody answers, they'll think the Patience has gone quiet for good."),
        hetty("Come to our red lamp if you can help. Don't tell me which road you'll take, because anybody with a set can hear us."),
      ],
      thoughts: ["Hetty hasn't said which way to go, and she hasn't asked where I am."],
      next: 'the-spare',
    },

    'the-spare': {
      when: {reach: 'radio-hill'},
      lines: [
        line('hetty', "Bern has wrapped the valve in a sock for you. It's still glass, so try to keep it from bouncing around."),
        line('hetty', "The road is quickest with your lamps lit. I heard the Rats on the same channel, so they'll be looking for a car on the road to the ships."),
        {...line('hetty', "You know the Bell Buoy. If you cross the Whites without lamps, you can use the bell when you lose the ships in the haze."), when: buoyFound},
        {...line('hetty', "You can cross the Whites in the dark, but the ships are hard to pick out in the haze. If you can't see them, stop before you turn."), when: {not: buoyFound}},
        line('rell', "My people can walk the valve in with you. We'll stop at first light and walk on tomorrow night, so we won't make their call."),
        bern("Wick's aboard the Patience with our spare battery, and he'll use it to heat the old valve until it works long enough for one call. That'll drain the battery, so we'll have no set up here if our generator stops."),
      ],
      effects: [{type: 'find', site: 'radio-hill'}],
      choices: [
        {id: 'road', by: 'go', words: "I'll take the road with my lamps on.",
          plain: "The road is easy to see from the ramp.",
          thought: "I'll be early if I get through. The Rats will see me coming.",
          hidden: "The Rats chase the car on the road. They block the road if they know the route or if their feud is Raiding or worse.",
          next: 'on-the-air'},
        {id: 'whites', by: 'go', words: "I'll turn my lamps off and go across the salt.",
          plain: "The ships' lamps are small and the salt is white.",
          thought: "The Rats won't see my lamps. I might lose the way too.",
          hidden: "The driver crosses the salt slowly by the ships' lights or the bell. If the driver tells the voice, Hetty hears which route the car took and warns about the lamps.",
          next: 'on-the-air'},
        {id: 'walk', by: 'go', words: "I'll leave the car here and go with the Walkers.",
          plain: "Rell has a blanket and a place for the sock in her bag.",
          thought: "The valve will get there in one piece, but it won't get there for the call.",
          hidden: "The Walkers take two nights to reach the ships on foot, and they rest between walks. The car stays at Radio Hill.",
          next: 'walkers'},
      ],
    },

    'on-the-air': {
      cue: 'open.night-mail.second-voice',
      lines: [
        {...radio('parrot', "This is Bern. Which road are you on? The ships need to know where to send a hand to meet you."),
          as: 'A voice on the radio', when: {not: parrotUnavailable}},
        {...radio('sumps-rider', "It's Bern from the hill. Tell me which road you're on, so Wick can come out to meet you."),
          as: 'A voice on the radio', when: parrotUnavailable},
      ],
      thoughts: [
        {thought: "There's a buggy idling behind that voice. It's the same sound I heard the night there were two voices on the same set.", when: heardTwo},
        "Bern said Wick would be on the ship. She never said she'd send anybody to meet me.",
      ],
      choices: [
        {id: 'answer', words: "I'll tell you where I am.",
          plain: "The radio is open and the voice is waiting.",
          thought: "If it is Bern, I could use the help. If it isn't, I'm telling a stranger where to find me.",
          hidden: "The caller hears the route. The Rats close the road if the driver is on it, and Hetty warns about the lamps if the car is on the salt.",
          lines: [
            {...radio('you', "I'm on the road with my lamps lit."), when: {chose: 'road'}},
            {...radio('you', "I'm crossing the Whites with my lamps out."), when: {chose: 'whites'}},
          ],
          effects: [mark('told-the-voice', "You told the voice that sounded like Bern which way you were taking the valve.")],
          next: 'chosen-route',
        },
        {id: 'stay-quiet', by: 'do', words: "I'll leave the microphone alone.",
          plain: "The voice waits, then cuts out.",
          thought: "If Wick sent a deckhand, I hope the poor fellow isn't waiting out there in the cold.",
          hidden: "The caller learns nothing. The ordinary riders on the road are already waiting.",
          next: 'chosen-route'},
      ],
    },

    'chosen-route': {
      next: [
        {when: {chose: 'whites'}, to: 'salt-drive'},
        {when: {any: [toldTheVoice, {fact: 'feud', of: 'road-rats', atLeast: 'Raiding'}]}, to: 'road-blocked'},
        {to: 'road-chase'},
      ],
    },

    'road-chase': {
      lines: [hetty("Those lights behind you are the Road Rats. They've heard there's a valve in a car, and they'll have it if they can catch you.")],
      mission: {
        id: ID + '/stay-ahead', kind: 'outrun', by: 'car', enemy: 'road-rats', cars: 2, minutes: 2, holds,
        rule: {destination: ships, limitSeconds: 120},
        outcomes: {
          away: {next: 'before-dawn'},
          late: {next: 'late-with-valve'},
          caught: {next: 'broken-valve'},
        },
      },
    },

    'road-blocked': {
      lines: [hetty("Those are the Road Rats across the road. They mean to stop you and take what the ships need. Wait until you can get past them.")],
      mission: {
        id: ID + '/clear-the-road', kind: 'rider-fight', by: 'car', enemy: 'road-rats', cars: 3, minutes: 2, holds,
        rule: {destination: ships, limitSeconds: 120},
        outcomes: {
          won: {next: 'before-dawn'},
          late: {next: 'late-with-valve'},
          lost: {next: 'broken-valve'},
        },
      },
    },

    'salt-drive': {
      lines: [
        {...hetty("Once you lose the ships' lights, listen for the Bell Buoy. Find it first, and turn towards the ships from there."), when: buoyFound},
        {...hetty("If you lose the ships' lights, wait for the haze to thin. You need to see them again before you turn the car."), when: {not: buoyFound}},
        {...hetty("I heard you say you were on the salt. Keep your lamps out, because anybody listening could have heard you too."), when: toldTheVoice},
      ],
      thoughts: ["I could go twice as fast if I could see. I'd still be going twice as fast in the wrong direction if I guessed."],
      mission: {
        id: ID + '/over-the-whites', kind: 'drive', by: 'car', minutes: 3, holds,
        rule: {moments: ['last-post', 'bearing', 'ships'], limitSeconds: 150, lamps: false},
        outcomes: {
          arrived: {next: 'before-dawn'},
          lost: {next: 'late-with-valve'},
          wrecked: {next: 'broken-valve'},
        },
      },
      notes: {
        momentLocations: ['The last roadside post', 'The Bell Buoy if known, otherwise a gap in the haze', 'The foot of the Patience'],
        delay: 'A wrong bearing or a wait for the haze to thin can cost the dawn. Wick guides the driver in at first light if the valve is intact.',
      },
    },

    walkers: {
      when: {nights: 1},
      lines: [line('rell', "There's shelter here until evening. We'll sit all day if we have to, because your glass is safer in the bag than in the car.")],
      next: 'walk-in-at-dawn',
      notes: {walk: 'Take the valve to the Walkers’ overnight shelter on foot before banking the night.'},
    },

    'walk-in-at-dawn': {
      when: {all: [{part: 'dark'}, {reach: ships}]},

      lines: [line('rell', "Here's the sock back. We missed their dawn call, but there's nothing broken inside it.")],
      next: 'late-with-valve',
    },

    'before-dawn': {
      when: {reach: ships},
      cue: 'open.night-mail.answer',
      lines: [
        line('wick', "Give me the sock, please. Sprat, you can hold my lamp, but you can't hold the glass."),
        line('sprat', "That's the Good Hope calling. May I tell the others we answered, Captain?"),
        imre("You may, Sprat. I'll put it in the log that the other ships heard us, thanks to this driver."),
      ],
      effects: [
        mark('valve-delivered', "You brought a sound valve to the ships, and their radio works again."),
        {type: 'word', person: 'deck-folk', by: 1},
      ],
      next: 'the-channel',
    },

    'late-with-valve': {
      when: {reach: ships},
      lines: [
        imre("The Good Hope heard us at dawn. Wick got one answer out of the old valve while they were still listening."),
        line('wick', "I used the last of the hill's spare battery. We'll have to get it back up there and hope their generator keeps going until they can charge it."),
        line('wick', "You got the glass here in one piece. I'll fit it now so we can answer on our own power tomorrow."),
      ],
      effects: [missed, mark('valve-delivered', "You brought a sound valve to the ships, and their radio works again.")],
      next: 'the-channel',
    },

    'broken-valve': {
      when: {reach: ships},
      lines: [
        line('wick', "The glass has broken in the sock. I'll leave it wrapped so nobody puts a hand in and cuts themselves."),
        line('wick', "Bern's trick got us one answer at dawn. The hill's battery is flat now, and I've got nothing left that will make our set work."),
        imre("The other ships know we're here. I told them to look for the lamp on our mast until we can answer again."),
      ],
      effects: [missed, mark('valve-broken', "The spare valve broke on the way to the ships.")],
      next: 'the-channel',
    },

    'the-channel': {
      lines: [
        {...imre("Now that the set works, who should be told where to listen for us?"), when: delivered},
        {...imre("When we find another valve, who should be told where to listen for us?"), when: {not: delivered}},
        imre("If everybody knows where to listen, everybody can hear where our boats are, even people we never told."),
      ],
      choices: [
        {id: 'tin-town', words: "Tell Tin Town alone, so one place can hear you when you need help.",
          plain: "Imre leaves one line free in the log.",
          thought: "Our town will have to listen even on nights when we've troubles of our own.",
          hidden: "The Deck Folk tell Tin Town alone where to listen. Other friends cannot answer the ships directly.",
          lines: [imre("I'll ask your town to keep a listening watch. The other crews will have to call Tin Town if they want us.")],
          effects: [mark('channel-shared', "You told Captain Imre to share the ships' channel."),
            mark('town-alone', "Captain Imre agreed to tell Tin Town alone where to listen.")],
          next: 'town-listens'},
        {id: 'friends', words: "Tell every friend, so the nearest one can come when you call.",
          plain: "Imre opens a fresh page in the log.",
          thought: "The more people who know, the harder it'll be to tell where the news went.",
          hidden: "The Deck Folk tell their friends in person how to listen. More people can help, and more people can pass on news of the boats.",
          lines: [imre("We'll tell our friends when we see them. I'll ask them to listen, and I'll ask them to think before they speak.")],
          effects: [mark('channel-shared', "You told Captain Imre to share the ships' channel."),
            mark('all-friends-listen', "Captain Imre agreed to tell every friend where to listen.")],
          next: 'friends-listen'},
        {id: 'ships-only', words: "Keep it to your ships, so the people on your boats can speak freely.",
          plain: "Imre puts his hand on the log.",
          thought: "Nobody outside the ships will hear if they need help on that channel.",
          hidden: "The ship channel stays private. The ships can still call Radio Hill on its own channel to leave a message.",
          lines: [imre("It will stay in the ships' book. If I want the hill to hear something, I'll call the hill myself.")],
          effects: [mark('channel-kept', "You told Captain Imre to keep the ships' channel for the Deck Folk.")],
          next: 'ships-listen'},
      ],
    },
  },

  ends: ['town-listens', 'friends-listen', 'ships-listen', 'unanswered'],
  ignored: {afterNights: 1, next: 'unanswered',
    effects: [mark('left-the-mail', "You left Radio Hill's spare valve on the hill."), missed]},
  later: [
    {id: 'one-answer', by: 'hetty', at: 'radio-hill', when: marked(ID + '/left-the-mail'),
      lines: [hetty("Wick got word to the other ships with our spare battery. It's flat now, and there's still a sock with a good valve in it on the shelf here.")]},
    {id: 'tin-town-watch', by: 'hetty', at: 'tin-town', when: {all: [delivered, marked(ID + '/town-alone')]},
      lines: [hetty("Imre says Tin Town has the listening watch. He wanted me to tell you there's no one to take over if your town forgets.")],
    },
    {id: 'news-travels', by: 'captain-imre', at: ships, when: {all: [delivered, marked(ID + '/all-friends-listen')]},
      lines: [imre("We called to ask if anybody had seen our boat. A friend answered from the salt road, and by supper a trader knew where the crew had been.")]},
    {id: 'private-watch', by: 'captain-imre', at: ships, when: {all: [delivered, marked(ID + '/channel-kept')]},
      lines: [imre("Our boat was late again last night. We kept the watch ourselves, and we were still listening when the lookout called them home.")]},
    {id: 'report-valve-broken', by: 'wick', at: 'ships-in-sand', when: marked(ID + '/valve-broken'),
      lines: [line('wick', "The sock is still beside the set with the glass inside. We watch the other ships' lamps until I can fit another valve.")]},
    {id: 'report-channel-shared', by: 'hetty', at: 'radio-hill', when: {all: [delivered, marked(ID + '/channel-shared')]},
      lines: [line('hetty', "Imre has started telling people where to listen. He asked me to remind you that anyone who knows can hear him.")]},
    {id: 'report-dawn-missed', by: 'hetty', at: 'radio-hill', when: marked(ID + '/dawn-missed'),
      lines: [line('hetty', "Wick is sending the flat battery back to us. If Bern can't charge it today, you'll hear nothing from us when the generator stops.")]},
  ],

  notes: {
    routeChoice: 'Choose the lit road or the Whites by driving onto it at the fork. Take the safe option by joining Rell on foot and leaving the car behind.',
    deadline: 'Start at the handoff at Radio Hill on the night of the call. Resuming the outing on the handoff night starts a full window. Banking that night or passing the route deadline with a sound valve gives the late outcome.',
    walkers: 'Walk behind Rell on the first night and rest by day. Follow her to the ships on the second night. Give the driver a ride back to the parked car after the meeting.',
    fallback: "Before the sign, Wick takes Radio Hill's spare battery aboard the Patience. Bern tells him to use the battery to heat the old valve for one more call. Wick uses it at dawn if the spare was ignored, late or broken. The radio stays quiet after that call until a good valve is fitted.",
  },
};
