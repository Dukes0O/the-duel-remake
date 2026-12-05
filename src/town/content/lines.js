import {captionControlText, controlKey} from '../../control-text.js';

import {registerTownCaptions} from '../../story/story-lines.js';

const caption = (who, where, text) => Object.freeze({who, where, ...captionControlText(text), captionOnly: true});

// The Long Dry section 10. Lines stay data so other town strands can register
// their own captions without changing the radio.
export const TOWN_CAPTIONS = Object.freeze({
  'town.hollis.note.dry': caption('Hollis (note)', 'First open, water road unfinished', 'Driver, people keep turning up at the gate. They heard there is a camp here, and they have walked a long way on the strength of that. I keep a gate. I do not keep a town. There is flat ground all round the Dome. You build it. Hollis'),
  'town.hollis.note.wet': caption('Hollis (note)', 'First open, the Baron beaten', 'Driver, the water is running and the whole Wasteland has heard. People are walking in by the dozen and sitting down in my road. I keep a gate. I do not keep a town. There is flat ground all round the Dome. You build it. Hollis'),
  'town.hollis.name': caption('Hollis', 'Naming the town', "What do we call it? It's your town. Rustwall's what I've been calling it, but I don't like to fuss."),
  'town.1.twelve': caption('Hollis', 'Chapter 1', "Twelve of them so far. They've got a bit of canvas and not much else. They've got names, too. I wrote them down. Somebody should."),
  'town.1.pits': caption('Odessa', 'Chapter 1', "Right. Nobody lives anywhere without water. It's down there somewhere, and not the same depth everywhere. Mark me three places and we'll dig test pits. It'll take a few days. Nothing out here is quick."),
  'town.1.road': caption('Odessa', 'Pits dug', "Next, a road. That's not a line on a map. That's four people and two barrows, so don't make it longer than you need."),
  'town.2.well': caption('Odessa', 'Chapter 2', "That pit's the best of them. Water at six metres. Dig it out and line it. Nobody's going to thank you until it's done."),
  'town.2.brown': caption('Hollis', 'Well done', "It's brown. It's also ours. One thing at a time."),
  'town.3.nothing': caption('Odessa', 'Chapter 3', "We've nothing to build with. There's a whole graveyard of airliners out in the Boneyard, and a flatbed in the truck bay. It'd do you good to get out of that chair."),
  'town.3.load': caption('Odessa', 'Driving back', "Slowly. That's a month's work on the back of that truck."),
  'town.3.won': caption('Odessa', 'Unloaded', 'Now that\'s a pile of scrap I can respect.'),
  // TOWN-HAUL-JOB: the haul's own lines (docs/board/cards/TOWN-HAUL-JOB.md). One plain job each.
  'town.haul.go': caption('Odessa', 'Setting out for the Boneyard', "Take the Boneyard Road past the halfway camp. My gang is cutting up the old airliners out there, and they'll load whatever you have room for."),
  'town.haul.go.camp': caption('Odessa', 'Setting out for the first pile', "My gang has dragged the first pieces off the airliners as far as the halfway camp. Take the East Road out there, and they'll load you."),
  'town.haul.washout': caption('Odessa', 'The washed-out road comes into sight', "Last spring's rain broke up the road over the plates, just ahead. Crawl over it and you'll keep your load, or go round it over the flats, which takes longer."),
  'town.haul.pile': caption('Odessa', 'At the pile', "Stop there and hold still. Every piece they lift on makes the truck heavier and the stack wobblier, so drive off when you think you have enough."),
  'town.haul.back': caption('Odessa', 'Back at the pile', "Back again? Hold still and they'll load you up."),
  'town.haul.full': caption('Odessa', 'The bed is full', "That's all the flatbed will take. Off you go, and take the bends gently."),
  'town.haul.shed': caption('Odessa', 'The first piece falls off', "You've lost a piece off the back. Whatever falls off stays out there, so go easy over the bumps."),
  'town.haul.empty': caption('Odessa', 'Everything has fallen off', "The bed's empty, so there's nothing to bring home. Go back to the pile and they'll load you again."),
  'town.haul.drop': caption('Odessa', 'At the drop', "Stop there and hold still while we take it off."),
  'town.haul.won': caption('Odessa', 'A salvage run unloaded', "That all goes on the pile. This town will find a use for every last kilo of it."),
  'town.steel.go': caption('Odessa', 'Setting out for Tin Town', "A site has stopped because it's short of steel, and Tin Town has a stack of it. Take the flatbed along the East Road and over the Girder Bridge."),
  'town.steel.pile': caption('Odessa', "At Tin Town's steel", "Stop by the steel and hold still. Steel is heavy, so you'll feel every piece they put on."),
  'town.steel.load': caption('Odessa', 'Driving back with steel', "Steel doesn't bounce, it slides. Brake early and you'll keep it."),
  'town.steel.won': caption('Odessa', 'Steel unloaded', "That's the site moving again. Thank you for not dropping any more of it than you did."),
  'town.haul.card.run': caption('Odessa', 'The salvage run, on the mission card', "The gang has cut more off the airliners at the Boneyard. Bring it home whenever the flatbed is free."),
  'town.steel.card': caption('Odessa', 'The steel run, on the mission card', "A building site has stopped because it ran out of steel. Tin Town has a stack of it, and the flatbed can bring it home."),
  'town.radio.report': caption('Hollis', 'Serious news from the town while you drive', "News from town. {report}"),
  'town.4.soup': caption('Odessa', 'Chapter 4', 'They have water, so now they want dinner. People are like that. Build a soup kitchen.'),
  'town.4.homes': caption('Odessa', 'Soup built', "Paint some ground for homes and they'll put up their own. You don't build houses. You build reasons to stay."),
  'town.5.smell': caption('Odessa', 'Chapter 5', "You smell that? That is a lot of people and no plan. Build a latrine, downhill and well away from the well. I'll explain why if you make me."),
  'town.5.sick': caption('Odessa', 'Latrine within 30 metres of a well, or uphill of it', "Everyone's sick. Look at the map: what goes in the ground goes in the water, and it runs downhill. Move the latrine or move the well."),
  'town.5.fact': caption('Odessa', 'After the sickness, or from the Why button', 'True story. In 1854 a doctor in London stopped a deadly sickness by working out which water pump it came from and taking off the handle. Everybody thought he was mad.'),
  'town.6.winter': caption('Hollis', 'Chapter 6', "Nights are turning. Canvas won't do for a winter out here. You've got until the frost to get them under tin."),
  'town.6.short': caption('Odessa', 'Site short of tin', "We're out of tin. The Boneyard's got more, if somebody'd go and get it. I'm looking at you."),
  'town.6.made': caption('Hollis', 'All under tin by the frost', "That's all of them under a roof. They'll remember who did that."),
  'town.6.late': caption('Hollis', 'Not all under tin', "Some of them spent that winter in canvas. They got through it. They'll remember that too."),
  // TOWN-FIRE-JOB: the fire report and the end line say the same as before in whole sentences.
  'town.7.fire': caption('Odessa', 'The fire report', "The soup kitchen is on fire! There's an old fire engine in the truck bay, and she started last Tuesday, so take her and go!"),
  'town.7.spray': caption('Odessa', 'First in the truck', `Drive right up to it. Hold ${controlKey('firetruck', 'spray')} to spray. She holds three minutes of water. When the tank runs dry, stop at any tap to fill up.`),
  'town.7.won': caption('Odessa', 'Fire out', "It's still standing. You smell terrible, and you did well."),
  'town.7.burnt': caption('Odessa', 'Fire out, the soup kitchen burnt down', "We've lost the kitchen, but everyone got out. We'll build it again, and next time we'll be quicker."),
  'town.7.ash': caption('Hollis', 'After the fire', "There's ash on the ground, and it isn't from the fire. Somebody started this. There's a woman named Cinder who knows about ash."),
  // TOWN-FIRE-JOB: the ash line has three versions (Claude, on the card), picked when the job ends.
  'town.7.ash.going': caption('Hollis', 'After the fire, the Everburn started and Old Smoke not beaten', "There's ash on the ground, and it isn't from the fire. That's Ash Men's work. Cinder said they'd come this way."),
  'town.7.ash.done': caption('Cinder', 'After the fire, Old Smoke beaten', "That's Ash Men's work. They're what is left of Old Smoke's gang, with nobody in charge of them now. I'll go and have a word."),
  // TOWN-FIRE-JOB: a fire call, after Chapter 7. One plain job each.
  'town.fire.go': caption('Odessa', 'A fire call starts', "There's a fire at {building}. Take the fire truck and get there before the wind carries it to the next building."),
  'town.fire.card': caption('Odessa', 'A fire call, on the mission card', "There's a fire at {building}. The fire truck is in the truck bay with a full tank."),
  'town.fire.spread': caption('Odessa', 'The fire catches another building', "It's caught the next building. The wind is carrying it, so put out whatever is downwind first."),
  'town.fire.lost': caption('Odessa', 'A building burns down', "We've lost that building. Save what you can of the rest."),
  'town.fire.low': caption('Odessa', 'The tank is nearly empty', "You're nearly out of water. Fill up at the well or a tap before the tank runs dry."),
  'town.fire.empty': caption('Odessa', 'The tank is empty', "The tank's empty. Drive into a blue ring at the well or a tap, and hold still while she fills."),
  'town.fire.dry': caption('Odessa', 'A well runs dry', "That one's run dry, so you'll have to fill up somewhere else."),
  'town.fire.won': caption('Odessa', 'A fire call, all out', "That's the last of it out. Thank you, driver."),
  'town.fire.burnt': caption('Odessa', 'A fire call, the building on fire burnt down', "The fire's out, but we lost {building}. Nobody was hurt, and we can build it again."),
  'town.8.payday': caption('Hollis', 'Chapter 8', "Bills are in. The till is the town's money and your scrap is yours. Bills only ever come out of the till. Have a look at the Ledger."),
  'town.8.books': caption('Hollis', 'Ledger opened, Vultures not at peace', "Money in, money out. What's left is the profit. I have added it up twice and got two answers."),
  'town.8.vultures': caption('The Vultures', 'Ledger opened, at peace', 'Two columns. One of you. Do the math.'),
  'town.8.won': caption('Hollis', 'One good year', "That's a town that pays for itself. Don't let it go to your head."),
  'town.9.pipes': caption('Odessa', 'Chapter 9', 'Half this town spends half its day carrying buckets. Time for pipes. And a tower, because water won\'t climb on its own. Think of the tower as a very tall bucket.'),
  'town.9.fact': caption('Odessa', 'Tower running', "Ten metres of height is about one bar of pressure, no matter how much water's in it. It's why towers are tall and not fat. Ask Brian if you don't believe me."),
  'town.10.hall': caption('Hollis', 'Chapter 10', "A hundred people, and they keep asking me who's in charge. Build a Town Hall. Then they can ask you."),
  'town.10.statue': caption('Hollis', 'Hall built', "They've voted to put up a statue of you. It doesn't look like you. Nobody here has seen you outside a car."),
  'town.book.first': caption('The Book', 'First page', 'These twelve came first. {founders}'),
  'town.bo.16': caption('Bo', 'At about sixteen, on a visit', 'I passed the test. Dot\'s van counts as a test. Can I drive it now?'),
  'town.bo.grown': caption('Bo', 'Grown, with his own truck', "Don't look at me like that. It's a very good truck."),
  'town.quill.last': caption('Miss Quill', 'The convoy, Act 5', 'Bo. Get in the truck.'),
  'dot.flour.dot': caption('Dot', 'Chapter 11', "This is Dot, out on the Boneyard road. I've got a pie oven and no flour. Bring me ten sacks and I'll send you back pies. Don't ask about the coffee."),
  'dot.flour.bump': caption('Dot', 'Sacks spilled', "That's flour on the road, that is! Go back and get more!"),
  'dot.flour.won': caption('Dot', 'Delivered', "Sit down. Have a coffee. No, don't. I like you."),
  'dot.flour.pies': caption('Odessa', 'Pies home', "Everyone's in a better mood. That's what a trade road does. It also means we have to keep it open."),
  'dot.fire.fire': caption('Dot', 'Chapter 12', 'Road Rats threw a lamp through my window! Now my diner\'s on fire and I am VERY cross!'),
  'dot.fire.cinder': caption('Cinder', 'On the way, if she has joined', "That's an amateur fire. Put it out before I get embarrassed for them."),
  'dot.fire.saved': caption('Dot', 'Fire out', "It's still got a roof. Mostly. They'll be back, you know."),
  'dot.fire.offer': caption('Hollis', 'Report: Offer protection', "She's on her own out there. Run a fence round her and put a lookout on it, and she'll pay us a bit a week. It's not a threat. Make sure she knows it's not a threat."),
  'dot.fire.fence': caption('Hollis', 'The fence job', 'Four stops. Drop a fence at each. The Rats will try to stop you.'),
  'dot.fire.won': caption('Dot', 'Fence done', "Best fence I ever saw. Coffee's on me. That's a threat."),
  'quill.quill': caption('Miss Quill', 'Chapter 13', 'This is Miss Quill, at the school in the third airliner. We have one piece of chalk, and forty children have been using it since spring.'),
  'quill.bo': caption('Bo', 'At the school', 'Is that your real car? Can I drive it? Can I drive it now?'),
  'quill.won': caption('Miss Quill', 'Delivered', 'Children, say thank you. Bo, get out of the truck.'),
  'quill.drawing': caption('Miss Quill', 'Later report, with a child\'s picture', 'The children drew your town. Bo has drawn it on fire. He says that\'s how he likes it best.'),
  'tam.tam': caption('Hollis', 'Chapter 14', "There's an old fellow on the Ridge with the last good goats anywhere, and he won't come down. You'll have to go up. Only the Titan or the rally car will get that far."),
  'tam.tam.lent': caption('Hollis', 'Chapter 14, owning neither', "There's an old fellow on the Ridge with the last good goats anywhere, and he won't come down. Nothing you own will get up there, so Big Mo's lending you his show truck. He says he'll know if you dent it. It's all dents."),
  'tam.up': caption('Old Tam', 'You arrive', 'You drove all the way up here? Mad. Salt\'s on the shelf. Goats are in the kitchen. Mind the goats.'),
  'tam.sea': caption('Old Tam', 'Loading', 'I was up here the day the sea went. People say it dried up. Seas don\'t dry up in a fortnight, driver.'),
  'imre.imre': caption('Captain Imre', 'Chapter 15', 'Deck Town, afternoon watch. Nothing to report. Sea\'s late. Our tank is dry, if you have any water going.'),
  'imre.won': caption('Captain Imre', 'Tank filled; {aground} is thirty plus the town\'s year, in words', '{aground} years aground and we\'ve not missed a watch. She\'ll want a crew when the water\'s back.'),
  'imre.salt': caption('Captain Imre', 'Trade', "We've a great deal of salt. It's about all that was left behind."),
  'pim.pim': caption('Pim', 'Chapter 16', 'Rail Halt here. The 2:15 is running on time. I should tell you there is no 2:15. But if there were.'),
  'pim.fix': caption('Pim', 'Job', 'My water crane\'s seized. Bring your wrench. Tuesday will show you where. Tuesday is the dog.'),
  'pim.night': caption('Pim', 'Night', 'Something goes by here most nights with no lights on, leaking water. I set my clock by it. That is rather the trouble.'),
  'pim.hook': caption('Hollis', 'After', 'A train nobody owns, carrying water nobody sold. Somebody\'s got a lot of nerve, or a lot of money.'),
  // TOWN-JOBS-2: the working lines of the jobs that are not fights (docs/board/cards/TOWN-JOBS-2.md). One plain job each.
  'dot.flour.load': caption('Odessa', 'Sacks on, setting off for Dot\'s', "That's her ten sacks. Take the East Road and then the Boneyard Road. Her diner is on the left, with the sign."),
  'dot.flour.back': caption('Dot', 'Pies loaded', "That's ten crates with a dozen pies in each. Drive as if they were eggs, because they're better than eggs."),
  'dot.fire.rats': caption('Dot', 'Fire out, the Rats still there', "They're still out front, laughing! Park by my door where they can see you. Drive at any that come close!"),
  'dot.fire.gone': caption('Dot', 'The Rats gone', "That's seen them off for today, and they'll think twice before they come back."),
  'dot.fence.rats': caption('Hollis', 'Rats at a fence stop', 'Rats at the next stop. Drive at them, or sit tight until they get bored.'),
  'quill.load': caption('Odessa', 'Chalk and books on', "Chalk, slates and every book we could find. Books don't like being dropped, so mind the bumps."),
  'tam.down': caption('Old Tam', 'Goats loaded', "That's the lot. Go down slow. A goat that falls out walks home, and home is up here."),
  'tam.won': caption('Hollis', 'Goats home', "There are goats in my yard. We'll need pens for them, and we'll need them today."),
  'imre.fill': caption('Captain Imre', 'Tanker arrives', 'Back her up to the tank and hold her there, and the pump does the rest. We keep a tidy deck.'),
  'pim.crane': caption('Pim', 'At the crane', 'Three bolts on the swing arm. Tuesday is sitting on the first one. He does that.'),
  'pim.done': caption('Pim', 'Crane fixed', 'She swings again, so the 2:15 can take on water now, if there were a 2:15.'),
  'town.patch.card': caption('Odessa', 'Report: a leak on the main', "A joint on the water main has worked loose and we're losing water by the bucket. Three joints want a wrench. The Rats know we're busy, so watch your back."),
  'town.patch.rats': caption('Odessa', 'Rats at the pipe', "Rats! They won't come closer than they have to. Get them, or wait until they give up."),
  'town.patch.won': caption('Odessa', 'Pipe patched', "Dry as a bone. That's the first time I've said that and been glad of it."),
  'town.clear.card': caption('Hollis', 'Report: wrecks on the trade road', "There are wrecks across the East Road and nothing's getting through. Push them off. If you've a mind to flatten a few, I didn't see it."),
  'town.clear.half': caption('Hollis', 'Half the wrecks cleared', "That's half of them gone, and a cart could get through now."),
  'town.clear.won': caption('Hollis', 'Road clear', "The road's open again, and the carts can get through."),
  'town.rescue.card': caption('Dune', 'Report: people out in the dust', "Three of ours are caught out on the flats in this dust, and they can't see the road to walk home by. Take anything with seats and go and get them."),
  'town.rescue.one': caption('Dune', 'First one aboard', "That's one. Stop right beside the next and they'll climb in."),
  'town.rescue.won': caption('Dune', 'Everyone home', 'All three home, and all three coughing. Out here that counts as fine.'),
  'town.fuel.card': caption('Hollis', 'Report: the fuel truck', "The fuel truck is on its way up from Tin Town, and she's slow. The Rats know it. Meet her on the road and stay with her."),
  'town.fuel.raid': caption('Hollis', 'Rats at the roadside', 'Rats by the road ahead. Get in front of her and drive them off.'),
  'town.fuel.stolen': caption('Hollis', 'The truck is taken', "They've stopped her and taken her. She won't get far on that engine. Go and get her back."),
  'town.fuel.back': caption('Hollis', 'The truck caught', "You got her back. Some of it's on the road, and we'll take what's left."),
  'town.fuel.won': caption('Hollis', 'Fuel home', "The fuel's home and in the tank. That was well driven."),
  'town.raid.card': caption('Hollis', 'Report: the Rats are moving their loot', "The Rats are moving what they took off the trade road, and it's all on one truck. Stop it and the load is ours again. That is their own trick, and I'm not sorry."),
  'town.raid.stopped': caption('Hollis', 'The truck stopped', "She's stopped. Pull up beside her and hold still while it comes across."),
  'town.raid.won': caption('Hollis', 'The load taken', "That's most of what Dot's road lost this year. Bring it home."),
  // HELI-RUSTWALL: written out as whole sentences (Kyle, 19 November 2026); Roger's line matches the helicopter's
  // own copy of it (the Scablands place's lines), and tools/test-heli-scablands.mjs keeps the two the same.
  'town.heli.tam': caption('Old Tam', 'The report', 'The scrub on the Ridge is on fire, and the goats have strong views about it. No truck can get up here, driver, so the help will have to come from the air.'),
  'town.heli.hollis': caption('Hollis', 'The report', "I know a pilot, and I think it's you. Build a Helipad by the town, and I'll make a call over the wall."),
  'town.heli.roger': caption('Roger', 'First flight over', "Kestrel One, this is Tremblant. Please say your position again, because I didn't know that wall had another side."),
  'town.heli.dune': caption('Dune', 'No pilot yet', "I'll take the job. I can't fly, but I know a man who owes me a helicopter, so please don't ask me how."),
});

const RADIO_CAPTIONS = Object.fromEntries(Object.entries(TOWN_CAPTIONS).map(([id, value]) => [`story.town.${id.replace(/^town\./, '')}`, value]));
registerTownCaptions(RADIO_CAPTIONS);

const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function numberWords(value) {
  let number = BigInt(value);
  if (number < 20n) return SMALL[Number(number)];
  if (number < 100n) return `${TENS[Number(number / 10n)]}${number % 10n ? `-${SMALL[Number(number % 10n)]}` : ''}`;
  if (number < 1000n) return `${SMALL[Number(number / 100n)]} hundred${number % 100n ? ` ${numberWords(number % 100n)}` : ''}`;
  for (const [size, name] of [[1000000000000000000n, 'quintillion'], [1000000000000000n, 'quadrillion'], [1000000000000n, 'trillion'], [1000000000n, 'billion'], [1000000n, 'million'], [1000n, 'thousand']]) {
    if (number >= size) return `${numberWords(number / size)} ${name}${number % size ? ` ${numberWords(number % size)}` : ''}`;
  }
  return String(number);
}

function founderNames(town) {
  const names = Array.isArray(town?.founders) ? town.founders.map(founder => typeof founder === 'string' ? founder : founder?.name).filter(name => typeof name === 'string' && name.trim()) : [];
  return names.length ? names.join(', ') : 'the twelve founders';
}

export function townCaptionText(id, town = {}, withControls = false) {
  const record = TOWN_CAPTIONS[id];
  let text = (withControls ? record?.controlText : null) ?? record?.text ?? null;
  if (text === null) return null;
  if (id === 'town.bo.16' || id === 'town.bo.grown') {
    const bo=(town.people||[]).find(person=>person.name==='Bo');
    const age=Number.isFinite(bo?.age)?bo.age:null;
    if (age !== null && age < 16) return null;
    if (age !== null) text=TOWN_CAPTIONS[age<18?'town.bo.16':'town.bo.grown'].text;
  }
  const year = BigInt(town?.calendar?.year ?? 1);
  const filled = text.replaceAll('{founders}', founderNames(town)).replaceAll('{aground}', numberWords(30n + year))
    .replaceAll('{report}', typeof town?.radioReport === 'string' ? town.radioReport : 'Something needs you back home.');
  // A line that begins with a number in words begins with a capital letter, as every sentence does.
  return filled.charAt(0).toUpperCase() + filled.slice(1);
}
