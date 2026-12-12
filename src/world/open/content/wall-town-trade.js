// Under the wall, sections 13–15. Prices are scrap, before word, lamps and want.
export const TOWN_SHOPS = Object.freeze([
  {id: 'flat-tyre', person: 'ma-clutch', at: [164, -18], group: 'ratchet-market',
    sells: {fizz: 1, pie: 2, song: 2}, buys: {eggs: 3, darkEggs: 4, spinach: 2, carrots: 2, beans: 2}},
  {id: 'magpie', person: 'magpie', at: [72, -4], group: 'ratchet-market',
    sells: {jacket: 8, apron: 5, tag: 3, armband: 20, firecrackers: 4, padlock: 6, ownEggs: 1, panels: 2}, buys: 'anything'},
  {id: 'parts', person: 'ratchet-stallholder-1', at: [83, -10], group: 'ratchet-market',
    sells: {fanBelt: 2, buggyPart: 6}, buys: {metal: 1}},
  {id: 'dough', person: 'ratchet-stallholder-6', at: [123, -10], group: 'ratchet-market', sells: {dough: 1}, buys: {}},
  {id: 'outside', person: 'ratchet-trader-1', at: [38, -7], group: 'ratchet-market', sells: {salt: 1, seed: 1, timber: 12}, buys: {tyres: 1}},
  {id: 'tappet', person: 'tappet', at: [113, -36], group: 'ratchet-works', friendly: true,
    sells: {bike: 30, buggy: 60}, buys: {timber: 8}},
  {id: 'family', person: 'ratchet-mother-1', at: [46, -61], group: 'ratchet-rows', friendly: true,
    sells: {hens: 6}, buys: {}},
]);
export const TOWN_TRADE_CUES = Object.freeze({pack: 'home.load.on', returned: 'home.load.off',
  sale: 'home.order.filled', purchase: 'home.order.filled', heard: 'story.talk.line',
  offered: 'open.talk.hail', done: 'home.order.filled', refused: 'open.encounter.leave',
  firecrackers: 'raider.fireworks', whistle: 'night.whistle', loft: 'open.routine.home', kite: 'home.load.off'});
export const TOWN_ASK_LINES = Object.freeze({
  'ma-clutch': "Bring me a dozen of those every time you come, and you can use my yard door like family. I don't want to know where you keep your hens. I honestly don't, so please don't tell me.",
  jinx: "You aren't from here. I can tell, because you look at everything. Nobody here looks at anything. I won't tell anyone. My kite is on the roof of the place with the sleepy man. Can you jump?",
  chain: "It's you again, with the eggs. You've never once made me count twice, and I've noticed it. Some people need a second tag, for a cousin. A second tag is five scrap, and I don't ask about the cousin.",
});
export const TOWN_HEARD = Object.freeze([
  {id: 'fence', at: [160, -18], person: 'lug', needs: 'won', words: "That place with the tin tower sent us home again. I'm not going back there until Sump comes with us himself."},
  {id: 'stacks', at: [160, -18], person: 'spanner', words: "Spanner counts the stacks in that box every single morning. She doesn't count what's in a stack, she only counts the stacks."},
  {id: 'dunk', at: [160, -18], person: 'ma-clutch', words: 'Dunk could sleep through a buggy race. He did sleep through one, and he was sitting in the buggy.'},
  {id: 'pie', at: [123, -9], person: 'ratchet-stallholder-6', words: "The lad on the Stores' gate goes for his pie as soon as the band starts, every night, and he takes his time over it."},
  {id: 'porch', at: [83, -9], person: 'ratchet-stallholder-1', words: 'Sump goes out on his porch at moonrise, and again before it gets light. He likes to look at the sky.'},
  {id: 'ride', at: [-13, -6], person: 'sump', needs: 'day', words: 'We ride at the next dusk, to the tin tower.'},
  {id: 'box', at: [-13, -6], person: 'sump', needs: 'day', words: "Nobody is to light anything near that box. I mean it. I've seen what one of those things does."},
  {id: 'pin', at: [135, -58], person: 'ratchet-worker-1', words: "Tappet says there's a pin in every buggy that holds the whole front end on, and he won't tell anybody which one it is."},
]);
