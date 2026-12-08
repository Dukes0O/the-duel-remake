# The radio: trade and trouble in the open Scablands

Claude, 8 December 2026, card RADIO-DESIGN. A design for Kyle to read before anything is built. Nothing on this page
is built yet. Section 10 cuts it into build cards. Kyle and Gratian can overrule anything here.

## For Kyle: the whole design on one page

**What a half hour looks like.** Gratian packs a crate of eggs at Home Ground and drives it down to Dot's Diner. Dot
has run out, so she pays well and puts a pie on the seat. On the road home the car's radio crackles: "This is Dot at
the diner. Three buggies have just pulled into my yard." He can turn round, or say he can't come. If he goes, it is a
hold-out: riders come at the diner in waves, each wave bigger than the last, and every wreck drops something that
makes him stronger until the fight ends. Afterwards he drives up to the cliff at the land's edge and hammers up a
lookout, and the big map fills in for kilometres around it.

**Trade.** Four goods: eggs from his hens, water from his well, fuel bought from Moss, and parts from wrecks. Each
travels as one load: a crate, four cans, a drum or a box. The car carries one load and the flatbed ten. Each place
wants some goods badly and has plenty of others, and that changes with what has happened: a raid, a dry week, a
market, a delivery. He finds out by going there, by hearing it on the radio, or from a small picture beside the place
on the big map. Nobody shows him a price list. A person names one price in one sentence, and he sells or keeps the
load. Eggs crack on a hard landing. Land a big jump with a crate aboard and the windscreen gets an omelette.

**Trouble.** Friends with a radio set call when riders, a breakdown or a shortage hits them. A call comes only while
he is roaming free, never during a storyline's mission or a talk, and about once in a quarter of an hour. Saying no
costs him nothing. Promising to come and then never coming costs a friend's good word. A call he does not answer
still changes the land: the place is knocked about, it wants more, and the riders grow bolder there.

**The hold-out** is our own fight, built from the fights on foot, the hand weapons, the rider cars and Home Ground's
raids. He guards one thing, such as Dot's door or his own coop, against four waves on Easy (about four minutes) and up
to six on Hard (about eight). He fights from the car, on foot or both. Wrecks drop armour plates, spikes, rocket
crates and pies, and three of one kind does something ridiculous: three rocket crates turn every rocket into
fireworks. Easy is tuned so a child wins it about six times in ten, and a lost hold-out costs a little, never his
progress.

**Marks on the land.** He builds four things by hand where he chooses: a lookout that draws the land around it on the
big map, a beacon seen at night for kilometres, an outpost to save at, and a radio mast on high ground that brings
farther places into reach. The first site is the cliff at the land's edge, which we call the Rim.

**The order.** Ten build cards in two lanes, trade and the fight side by side. The first slice for Kyle and Gratian to
try is the eggs-to-Dot's half hour, after five cards.

**Three things to settle with you.**

1. Where on the edge did you stand? If you don't remember, we take the nearest place to Tin Town where a car can get
   to the top.
2. Calls start once Five Cold Nights is over (or at once, for a player who plays without the story), so the nights
   keep the balance they were tuned for. Say if you want calls during the nights.
3. Home Ground's raids stay as they are, and about one raid in three becomes a big night in waves. Say if every raid
   should come in waves.

---

## 1. What Kyle asked

Kyle, 8 December 2026: a player can follow a storyline straight through, or spend half an hour exploring, building and
fighting. His example was a box of eggs taken down to Dot's diner, a radio message on the way home that the diner is
being harassed, and a skirmish to chase the raiders off: action mixed with ordinary community building. He drove to
the very edge of the Scablands, up to the top of the steep cliff, and said it would be good to do something permanent
there. Gratian loves intense battles: the Scrap Dome, Show Night, and the waves that never stop in Vampire Survivors.

Claude kept the design to four rules of the game that already stand. **No new parallel systems:** every part reads and
writes the one ledger and the open record (`docs/story/open-scablands.md` sections 10 to 12), and asks its questions
in the one vocabulary of facts (`src/world/open/facts.js`). **A storyline's file never names the radio, and the
radio's tables never name a storyline's file;** they meet through facts (section 9). **Nothing happens while the game
is closed,** and nothing counts but play. **For a pre-teen:** losing is fine, Easy is won about six times in ten, no
paperwork and no menus of numbers.

## 2. A half hour in the open, drawn

Kyle's example, as the player meets it. Every arrow is driving, and each box is a place the land already has.

```
   HOME GROUND                                    DOT'S DINER (Boneyard road)
   pack a crate of eggs ---------------------->   "I've had no eggs since Tuesday."
   at the shed (one F tap)      car: one load     sold for 36 scrap, a pie on the seat
                                                         |
                                                         |  on the road home
                                                         v
   TIN TOWN  <-------------------------------    the radio: "This is Dot at the diner.
   bank the hearth                                Three buggies have just pulled in."
                                                         |
                                     "I'm on my way."    |    "I can't come now."
                                                         v
                                                  HOLD-OUT at the diner
                                                  four waves, about four minutes
                                                         |
                                       won: Dot's word up, scrap from the wrecks,
                                       the Road Rats leave the diner alone for a while
```

Nothing in it is a menu. Packing is a tap at the shed, selling is a talk with Dot, answering is one of two spoken
lines, and the fight is a fight.

## 3. Trade

### 3.1 Four goods, each a load

| Load | What it is | Where it comes from | Its manners on the road |
| --- | --- | --- | --- |
| **A crate of eggs** | 12 eggs, 80 kg packed, as Home Ground's Timber Road crate already is | Home Ground's store, packed at the finished shed with one short F tap (`home-timber-rule.js` packs it today) | Eggs crack. A landing from more than about a metre, or a knock above 25 km/h, cracks a quarter of the crate |
| **Four cans of water** | Four 20-litre cans in a crate, 80 litres | Home Ground's tank, filled at its pump (the tank's litres are already kept) | Heavy. The car is slower off the line with it aboard |
| **A drum of fuel** | One 200-litre drum, as Moss already sells to Radio Hill in "The voice on Radio Hill" | Bought from Moss at Tin Town for 25 scrap | A drum hit by fire or a rocket goes up with a bang. The load is lost and the car is shoved sideways; nobody is hurt |
| **A box of parts** | Bolts, bearings, a pump valve, a coil of wire | A wrecked buggy after a won fight leaves one; each visit to the Hangar's salvage gives one; the Bus Ring sells one for 15 | Robust. The Road Rats can tell a car carrying parts, so a checkpoint they hold is likelier to bring them |

Water, fuel and parts already exist in the game as things people ask for: the Glasshouse fills its water cart at the
Sweet Seep, Radio Hill's generator drinks a can of fuel a night, and the dry pump needs a part. Here they become loads
a player can carry, and nothing else is added to trade.

**How loads are carried.** The car has room for one load, as Home Ground's raid already lets it carry one crate. The
borrowed flatbed carries ten, as for the Timber Road. Dace's old pickup, once "Dace goes looking" has put it on the
road, carries four. A load is drawn in the vehicle where it rides, so a player sees what the car is carrying. Loading
and unloading is one short F tap beside the load, as Home Ground's one-press pickup is.

**A load is never lost to the game being left.** When an outing ends with a load unsold, eggs and water go back to
Home Ground's store and tank, Moss buys back a drum at the price he sold it, and a box of parts goes into Home
Ground's store as its scrap worth. Nothing about a load is saved, which keeps trade's first card off the save.

**The over-the-top moment.** A car that lands a big jump with a crate of eggs aboard gets a yellow splash across the
windscreen, and the wipers smear it about. Dot, if the crate reaches her: "Did you bring me eggs, or an omelette?"

### 3.2 The places, and what they want

Every place below exists in the land already, with its people. A place wants each good at one of four levels, and the
person says which in a whole sentence. The table gives where each place starts.

| Place | Who trades | Wants badly | Would use | Has plenty of |
| --- | --- | --- | --- | --- |
| **Dot's Diner** | Dot | Eggs, for pies | Fuel, for the van; water | Parts |
| **Tin Town** | Odessa at the forge; Moss in Bess's shed | Parts, for the forge | Eggs, for Auntie Solder's kitchen | Fuel (Moss sells it) |
| **The Glasshouse** | Marigold | Water, when the wind drops | Parts, for the wind pump | Eggs (the Marans) |
| **Radio Hill** | Bern | Fuel, for the generator | Parts; eggs | Water (the sisters catch rain) |
| **The Bus Ring** | Gasket | Eggs, because tinkers can't grow anything | Fuel; water | Parts |
| **The ships** | Wick, at the Patience's ladder | Eggs, for the galley | Fuel | Water (they still it from the salt) |
| **Old Tam on the Ridge** | Old Tam | Water, for his goats | Eggs | Fuel |

A site the player has not found trades with nobody, and a burned or empty camp wants nothing until it is rebuilt.
More places are rows in the same table (`src/world/open/content/trade-places.js`).

**What a load fetches.** The scrap for one load, at each level. Claude took the numbers from what the game already pays:
Home Ground's order board gives 2 scrap an egg, so a crate handed over there would bring 24, and Moss sells a drum for
25.

| Load | Wants badly | Would use | Has plenty of | Won't take |
| --- | --- | --- | --- | --- |
| A crate of eggs | 36 | 24 | 12 | nothing |
| Four cans of water | 24 | 16 | 8 | nothing |
| A drum of fuel | 40 | 30 | 20 | nothing |
| A box of parts | 30 | 20 | 10 | nothing |

So carrying a load where it is wanted badly pays half again what the board pays, and carrying it where it is not
wanted pays half. With these prices, Kyle's rule of 16 November holds: doing the job by hand is always the better bargain.

**A price follows the word,** as services already do (`open-scablands.md` section 13), turned round for selling.
Friendly people pay the price and add a gift: a pie from Dot, a bag of beans from Marigold, a rumour from Hetty. Sworn
people add the gift and owe a favour after every third load. Wary people pay a quarter less. Cold people will not
trade: "I'm not buying from you today."

**What a sale looks like.** The player carries or drives the load to the person and presses F. The person names what
the load is worth in one sentence, and the player answers by saying one of two lines.

> **Dot:** I've had no eggs since Tuesday, and I've a queue of people asking for pie. I'll give you thirty-six scrap
> for the crate, and you can take a pie for the road.
>
> **You:** "It's yours." / "I'll keep them for now."

### 3.3 What moves a want

A want is worked out from facts and from what the player has delivered, each time it is asked, so two looks at the
same moment always agree.

- **A delivery** of a good to a place drops that good one level there for two banked nights.
- **Each banked night** a named draw moves one good at each place one level toward where that place starts, or one
  level away from it, so the land changes from night to night and Kyle's land differs from Gratian's.
- **Trouble** raises everything at a place one level for two banked nights, after a call there that was lost or not
  answered (section 4).
- **Storylines write facts that the wants read.** Each is a row with a `when` condition in the trade table:

| When this is true | This happens to the wants |
| --- | --- |
| The water men keep the Sweet Seep (`somebody-elses-flag`, the storyline ended with them as neighbours) | Water is wanted badly at every place west of Tin Town |
| A hand pump stands on the Sweet Seep (`somebody-elses-flag/hand-pump`) | Water is plentiful in the west |
| The Glasshouse's wind pump is seized (its need is open) | Parts are wanted badly at the Glasshouse |
| Hetty talks over Parrot on the player's fuel (`radio-hill-voice/talks-over`) | Fuel is wanted badly at Radio Hill, and a drum brought there also keeps the promise |
| A market has been held at Tin Town (`market-day/market`) | Tin Town's gate buys all four goods at "would use", every day |
| The Bus Ring's parts came home (`long-haul`) | Parts are plentiful at Tin Town for three banked nights |
| The Mall Road is shut at dusk (`rolling-roadblock`) | Places on the Mall Road want everything one level more at dusk |

**How a player finds out what a place wants.** Three ways, and none is a list.

1. **Go there.** The person says it, and the place shows it: Dot's chalkboard reads "NO EGGS TODAY", the Glasshouse's
   water cart stands empty by the gate, Radio Hill's generator coughs.
2. **Hear it on the radio.** At Tin Town's set (walk up to it and press F), Moss reads what he has heard: up to three
   places, one sentence each. With the sisters on Radio Hill Friendly, Hetty reads the same at dusk on the car's
   radio, under the evening news cue the game already has. If Parrot reads the news with Hetty, she adds one line of
   her own, because Sump likes to know who is short of what.
3. **See it on the big map.** Once the player has heard or seen that a place wants something badly, a small picture
   stands beside the place's name: an egg, a drop of water, a drum or a cog. It goes when the want changes or two
   nights have passed.

### 3.4 Errands

A person who wants a good badly may ask the player to bring one, face to face or on the radio. This is Kyle's eggs.

> **Dot:** If you're passing Home Ground, could you bring me a crate of eggs? I'll pay what they're worth today, and
> I'll owe you one.

The player says "I'll bring them" or "Not today". Saying yes puts a promise on the page **What people remember**, as
promises already go: "You told Dot you would bring her a crate of eggs within two nights." Keeping it pays the "wants
badly" price and the gift, and counts as a kept promise, so a Friendly people become Sworn as section 17 of the open
land says. Breaking it costs a word, said to the player's face, as every broken promise does. Saying "Not today" costs
nothing. A person asks for at most one errand at a time.

**Home Ground's order board stays as it is.** Handing eggs over at the board still pays its own price. Carrying a
crate to the person pays more, because a whole crate where it is wanted is worth more than a few eggs at the gate.
Both ways stay open, and the player chooses.

### 3.5 What trade never does

No place is ever short for good, because a delivery or a banked night moves every want. No load is lost to a closed
game. No price is shown before the person says it. No good spoils while the game is off (Home Ground's rule). The
Sawpit's food-for-timber trade and Ratchet's own trade are not touched.

## 4. Trouble: the radio

### 4.1 Who can call, and where a call is heard

A call needs a radio set at both ends. These sets exist or come from storylines.

| Set | Who speaks on it | Calls from places within | Heard by the player within |
| --- | --- | --- | --- |
| Tin Town's set (Cinder, Moss, Auntie Solder already speak on it in "The voice on Radio Hill") | Anybody at Tin Town | Tin Town only | 4 km of Tin Town |
| Dot's set, under the diner counter | Dot | Dot's Diner only | 4 km of the diner |
| Radio Hill, once the sisters are Friendly | Hetty, relaying | 6 km of the hill; 9 km with the second set | The whole land (the storyline's own crossing) |
| The ships' set, once the valve reached them ("The night mail") | Captain Imre | The ships | 4 km of the ships |
| Home Ground's mast, once Hetty has moved in (built) or the player builds one | Whoever lives at Home Ground | Home Ground | 4 km of Home Ground |
| A mast the player builds (section 6) | Relays | 4 km of the mast; 8 km on the Rim | 4 km of the mast; 8 km on the Rim |
| An outpost the player builds (section 6) | Relays | 3 km of the outpost | 3 km of the outpost |

A call is heard in the car, or on foot within ten metres of it. A player on foot farther from the car meets the call
on getting back in, if it is still standing.

```
          reach before any mast                         with a mast on the Rim
   +--------------------------------+          +--------------------------------+
   |                                |          |  .  .  .                       |
   |        (Dot 4km)               |          | .  RIM  .   (Dot 4km)          |
   |            (Tin Town 4km)      |          | . mast  .       (Tin Town 4km) |
   |   Glasshouse: no set,          |          |  . 8km .  Glasshouse: inside   |
   |   cannot call                  |          |   .  .     the mast's reach,  |
   |                                |          |            so it can call     |
   +--------------------------------+          +--------------------------------+
```

So a mast is what lets farther friends call, and it brings more errands, more trouble and more people to stand with.

### 4.2 Why a call comes, and what kind

A call is cast as a storyline's roles are cast (`src/world/open/roles.js`): a **caller** and a **trouble**, from facts.

- **The caller** is a found place whose people are Friendly or better and which a set can reach (4.1). Dot calls from
  Strangers, because Dot calls anybody who might come.
- **The trouble** is a group with a feud at Watching or worse whose ground is near the caller, weighted by its feud:
  the Road Rats near the wreck fields and the Mall Road, the Ash Men near the burn, Mrs Vane's water men in the west,
  and, after "Shared fire" ends Five Cold Nights, Clinker's riders wherever the Ash Men's were.

| Kind of call | Who calls | What the player meets | Built from |
| --- | --- | --- | --- |
| **Riders at the door** | A place, about a group at Watching or worse | A hold-out at that place (section 5) | The hold-out |
| **Broken down** | A friend's cart or a traveller on a road | A car with its bonnet up, mended with the wrench, which may be bait | The checkpoints' "in trouble" encounter, as it is |
| **Chased** | A friend's cart with riders behind it | Catch up, and fight the riders off before the cart is caught | The checkpoints' fight encounter and the escort's cart |
| **Short of something** | A place that wants a good badly | An errand to finish before dusk, with the load the player may already carry | Trade (3.4) |

Section 6.5 adds two more once marks exist: riders at the player's own mark, and Rats at Home Ground's fence while the
player is out.

The first call a player ever hears is "Riders at the door" from Dot, when Dot has been met and the Road Rats are
Watching or worse, so that Kyle's example is what a player meets first.

### 4.3 How often, and leaving a busy player alone

The radio's director (`src/world/open/radio-rule.js`) draws a call only when all of these are true.

- **The player is roaming free.** The open land's one step `roam` is running, and the same test that lets a player
  save at a save point says nothing is busy: no storyline mission, no talk, no checkpoint encounter, no raid, no
  Timber Road run, no hammer held (`canSaveOpenArrival` in `src/world/open/save-point-places.js`, which lists them all
  already).
- **Nobody holds the radio.** The radio is a new system on the list of holds, `calls`. Every job holds it unless its
  definition says otherwise, exactly as checkpoints and signs are held today, so a storyline's writer cannot forget it.
- **No act with a clock is running.** While Five Cold Nights runs, the radio carries only the story's own calls, such
  as Dace in trouble at the tunnel. Its trouble calls begin when the act has ended, or at once for a player who never
  started it. The nights were tuned around one outing a day, and a call that takes the afternoon would unbalance
  them.
- **It has been long enough.** No call in the first five minutes of roaming in a sitting, and at least six minutes
  after the last call ended. After that, once a minute, a named draw at one in eight. So a call comes on average about
  thirteen minutes into a sitting and then every quarter of an hour or so.
- **Not too many.** One call alive at a time. Three calls at most in one sitting. A place that has called rests for
  two banked nights.

A call never interrupts a storyline, because every storyline's mission holds the radio, and a storyline's sign can
stand in the land beside a call without either waiting for the other.

### 4.4 Answering

The call is spoken on the radio, in the salvaged radio set's plate that radio talk already uses. The caller says what
is wrong, where, and how long the place can hold out.

> **Dot:** *(on the radio)* This is Dot at the diner. Three buggies have just pulled into my yard, and one of them is
> doing circles round my oven. I can hold the door a while, but not all afternoon.

The player answers with one of two lines, or by doing nothing.

| Answer | What follows |
| --- | --- |
| **"I'm on my way."** | The place gets a marker on both maps and the arrow on the screen, as a storyline's marker does. It is a promise, and the caller holds out for the time a car needs at a steady 70 km/h, plus a minute and a half |
| **"I can't come now."** | The caller says one kind line ("Then I'll lock the door and hope they get bored"). The trouble plays out without the player (4.5). No word is lost |
| **Nothing** | After twenty seconds the caller says, "If anybody's hearing this, please come." Then the same as "I can't come now" |

Arriving in time begins the hold-out, the mend or the chase. Arriving late, the player finds the riders gone and the
place knocked about. The caller says, "You came, and that's more than most would." No word is lost, because the
player came.

### 4.5 What happens, answered or not

| How it went | What follows |
| --- | --- |
| **Answered, and won** | The people's word rises one step, once in a banked night (the goodwill rule's `helped`). They owe a favour. The wrecks pay scrap as every won fight does. A gift: Dot's pies, a crate of Marigold's beans, a box of Bern's parts. The trouble group leaves that place alone for five banked nights. A ledger mark in plain words: "You drove the Road Rats out of Dot's yard." The group's feud rises to Raiding if it was below, and no higher |
| **Answered, and lost** | The riders take what they came for, which is the place's goods and never the player's. The place wants everything one level more for two nights. The car is towed home by the open land's own rule. No word is lost. The riders come back to the same place within three banked nights, so there is a second chance |
| **"I can't come," or no answer** | The trouble plays out by itself. If something the player built or arranged stands there (a lookout in sight with a keeper, a favour owed by a people within a kilometre and a half, Finch's crossbow at Home Ground), a named draw weighted by it may hold the place without the player. Otherwise the place is knocked about for two banked nights (boarded windows, a dented water tank), wants everything one level more, and somebody mentions it later in a plain line. No word is lost |
| **"I'm on my way," and never came** | A broken promise, said to the player's face, and one word down, as every broken promise costs. Banking the hearth or ending the outing without going is not coming |

**What ignoring does to the land.** Each call not answered at a place makes the trouble there bolder: the next call
from that place comes one banked night sooner and brings one more rider. After three unanswered calls at one place,
the place changes until a hold-out is won there: Dot boards her windows and serves from the van only by day; the
Glasshouse moves its water cart inside; Bern turns the mast's lamp off at night. Nothing is taken from the player,
and the change mends the moment the player wins there.

**Later lines.** Each place has two or three lines that its people say later, by what happened, written as `later`
rows exactly as a storyline's are, so that a player hears about a call afterwards from somebody who knows.

> **Dot:** You didn't come on Thursday, and I don't blame you. They took every egg I had, and they left the oven door
> on the roof.

## 5. The hold-out

### 5.1 Our own form

Kyle's note that Gratian loves the waves that never stop in Vampire Survivors gives one idea: more and more of them
keep coming, and the player grows stronger while it lasts. The hold-out takes that idea and nothing else. It has no
experience points, no choice of upgrades from a menu, no timer that runs for half an hour, and no weapon that fires by
itself. It is fought for a place and its people, from the car and on foot with the weapons the game has, and its
strength comes from things lying on the ground that the player chooses to go and fetch in the middle of a fight. It
ends when the last wave breaks.

**The pieces it is built from, all in the game today:**

| Piece | Where it is |
| --- | --- |
| Waves that come one after another, with a refill between | The job engine's `defend` step (`src/world/jobs/steps/defend.js`) |
| Bikes that go for goods, a buggy that rams fences, retreat after losing a fifth of their health on Easy, wrecks that pay | Home Ground's raid (`src/world/open/home-raid-rule.js`) |
| Rider cars that ram, shoot and box the player in | The riders (`src/world/jobs/rider-rule.js`, `src/arena/modes/road-riders.js`) |
| Men on foot who strike, throw ash sacks and smother lamps | The shared foot fight (`src/world/jobs/foot-fight-rule.js`) |
| The brand, the bop gun, the taser, the Hand Flamer, the wrench, the shoulder rocket launcher | The hand weapons (`src/onfoot-weapons.js`, the foot fight's table) |
| A tower to fight from, with rockets reaching a quarter farther | Home Ground's tower |
| Power foods that make the player strong, fast or tough | Home Ground's greenhouse and lunch tin |
| Being knocked out, and waking with the fight settled at that moment | Home Ground's sneaks rule |
| A car towed home after a wreck | The open land, section 14 |

### 5.2 How one goes

**The heart.** Every hold-out guards one thing: Dot's door and oven, the Glasshouse's frames, Radio Hill's mast hut,
Home Ground's coop and store, or one of the player's own marks. The heart is drawn as itself and shows its damage
(cracked glass, a door hanging, smoke from a window). One bar beside the player's health shows how much it can take.
The player can mend the heart in the middle of the fight by holding the wrench or the hammer on it, as a fallen fence
panel is mended today, so every lull is a choice between mending and chasing.

**The approaches.** Two or three ways in, drawn from the place's layout: a road from each side, a gap in a fence, a
dry wash. Each wave's riders come by one or two of them. A horn sounds from its side before a wave, and the caller or
a friend says which way ("They're coming up from the wash this time!").

**The waves grow.** Each wave has about half as many riders again as the one before, and its own mix.

```
 riders in the wave (Easy, the Road Rats)
   7 |                                   ###  the last push:
   6 |                                   ###  3 bikes, a buggy,
   5 |                         ###       ###  a ram truck, 2 on foot
   4 |                         ###       ###
   3 |               ###       ###       ###
   2 |     ###       ###       ###       ###
   1 |     ###       ###       ###       ###
     +-----wave 1----wave 2----wave 3----wave 4-----> about four minutes
           2 bikes   2 bikes   2 bikes   (above)
                     1 buggy   1 buggy
                               2 on foot
     pick-ups dropped:  *       **        ***       ****
```

| Difficulty | Waves | Riders in each | About how long |
| --- | --- | --- | --- |
| Easy | 4 | 2, 3, 5, 7 | 4 minutes |
| Medium | 5 | 2, 3, 5, 6, 8 | 5½ minutes |
| Hard | 6 | 3, 4, 5, 7, 8, 10 | 7½ minutes |

A wave lasts 40 to 75 seconds and there are ten seconds of breath between waves, with a line from somebody. The last
wave is always the last push: the biggest, with the group's heaviest machine and one named rider. Every hold-out lies
between three and eight minutes.

**Who comes.** The group decides the mix, and every rider is one the game already draws.

| Group | Riders | How they go about it |
| --- | --- | --- |
| The Road Rats | Bikes, buggies, a ram truck, Rats on foot with crowbars | Bikes grab goods and ride off with them, so a crate on a bike's back is marked and can be chased down. Buggies ram the heart. Rats on foot pry at the door |
| The Ash Men | Riders, smotherers, throwers | They put out the place's lamps first, as on the fourth night, and only when the last is dark go for the heart |
| Mrs Vane's water men | White pickups that shove and never shoot | Miss Pell reads a printed card before each wave ("The company regrets any damage that may shortly occur"). They box the player in against the heart |

One new figure kind is added to the foot fight's table, the Rat on foot with a crowbar (`wrecker`): walk 3.2 m/s,
health 60, a strike of 20 at 1.2 m, and he goes for the heart rather than the player. Every other rider is a row the
game has.

**From the car, on foot, or both.** The player arrives by car and can get out at any moment. The car is the answer to
bikes and buggies; on foot is the answer to men at the door, because a car cannot reach a doorway. If the car is
wrecked, the fight goes on on foot. If the player is knocked out on foot, the fight is settled at that moment, as
Home Ground's sneaks rule settles a raid, and the player wakes beside the heart to one line from the place's people.

### 5.3 Pick-ups

Wrecks and fallen riders drop things, and a friend inside throws a crate over the fence when the heart drops below
half at the end of a wave. Each pick-up lies on the ground with a soft glow and is taken by running or driving over
it. **Each one makes the player stronger until the fight ends, and then they are all gone.** Three of one kind is the
most, and the third always does something ridiculous, as Kyle asked of every new mechanic (decisions, 29 November).

| Pick-up | Dropped by | Taken | What each one does, for this fight | Seen | Three of them |
| --- | --- | --- | --- | --- | --- |
| **Armour plate** | Every wrecked buggy | By car | The car takes a quarter less from each knock | A plate bolted on, crooked | **The tin can.** Riders bounce off the car with a clang and fly comically far |
| **Spikes** | One wrecked bike in three | By car | A ram hits half as hard again | Spikes on the bumper | **The hedgehog.** A rammed bike sails over the roof of the place |
| **Rocket crate** | The friends' crate; the ram truck | Either | The launcher is filled and carries one rocket more | A crate strapped on | **Fireworks.** Every rocket bursts in colour and knocks the riders off their bikes in a ring |
| **Pie** | The friends' crate (Dot throws hers from the window) | On foot | Health comes back to full | A pie in the hand, eaten | **Full of pie.** The fastest of the three speeds on foot lasts until the fight ends |
| **Lamp oil** | Ash Men who fall | On foot | The brand and the Hand Flamer burn a third hotter | The brand's flame grows | **The torch.** The brand sets the ground alight in a short line where it swings |
| **A friend's whistle** | At most once in a fight, when a people within 1.5 km owes a favour | Either | That friend rides in for the rest of the fight: Rell's Walkers with poles, Finch with his crossbow, Gasket's tinkers who mend the heart. It spends the favour | The friend arrives | (only one) |

A power food from Home Ground's lunch tin, eaten in a hold-out, lasts until the fight ends in place of its usual
minute or two. That is the one change the hold-out makes to the power foods, and the pick-ups and the foods stack.

### 5.4 How it ends, and what it costs

**Won** when the last wave's riders are wrecked or have fled more than 60 m, with the heart still standing. **Lost**
when the heart breaks, or when the player is knocked out on foot with riders still at the heart. A lost hold-out
costs what section 4.5 says for a call, and at Home Ground what a lost raid already costs: at most a tenth of the eggs
in the store. Nothing the player owns elsewhere is touched, and no screen says the game is over.

**Easy is won about six times in ten.** The rule is measured as Night 1's lamp and Home Ground's raids were measured:
a scripted player with a child's aim errors and no leading of targets plays the same hold-out on seeds 1 to 100, and
Easy must win between 55 and 70 of them. Medium and Hard are measured and reported, so Claude can see they are harder,
and only Easy holds a target. The handles for tuning are the number of waves, how soon riders retreat, the heart's
bar, how often pick-ups drop, and the friends' crate. Then Claude plays it by hand, because a scripted player shows
the rules and only a hand shows what a child meets.

**Repeatable.** Every draw is a named draw from the save's seed, so the same seed and the same inputs give the same
hold-out, as the game's rules require.

### 5.5 Where hold-outs happen

- **Radio calls** of the kind "riders at the door", at a friend's place (section 4).
- **Home Ground's raids.** A raid as built today is one wave of two bikes and a buggy, and that stays. About one real
  raid in three becomes a **big night**: a hold-out of the Road Rats in waves at Home Ground, with the coop and the
  store as its heart, and with everything Home Ground's defences already do (towers, Finch, fences, the ditch, the
  water cannon, the pumpkin thrower, the dog once it comes home). A loud raid-out on the Rats' Nest makes the next real
  raid a big night. Which raid is big is a named draw on the raid's own number, so nothing new is saved. The lesson
  with one bike stays harmless. A won big night leaves more wrecks and crates outside than a plain raid, one more of
  each for every wave after the first.
- **The player's own marks,** once they can be attacked (section 6.5).
- **Storylines, later.** The beacon's watch against the Road Rats, and the riders who come for the Bell Buoy's light,
  are already a hold-out in all but name. A later card can move that scene onto this form; this design changes no
  storyline.

## 6. Marks on the land

### 6.1 Four things to build

In the code these are `built`, so that nobody confuses them with the ledger's marks, which are sentences. The
player's outpost is also not one of the town's outposts, such as Dot's Diner, which are rows of `OUTPOSTS_WORLD`: in
the code it is a `built` mark of kind `outpost`.

| Kind | What it is | What it does | What it takes |
| --- | --- | --- | --- |
| **Lookout** | A tin tower on high ground, with a ladder, a platform and a flag, as Home Ground's tower is | **Draws the land around it on the big map.** Every square of ground it can see, within 3 km (6 km from the Rim), is drawn in full, as if driven. Checkpoints it can see bring cars less often, as a tower already makes them. With a keeper from the ledger, it warns of riders on the roads below it | 3 loads of tin and a box of parts |
| **Beacon** | A fire basket on a tall pole | **A light seen at night** from 5 km on the land, and drawn as a light on the big map. A player lost at night steers for it. Two beacons within 4 km of each other on one road make a **lit road**: at night, traders use it, so wants at its two ends move toward each other, and a checkpoint on it brings travellers more often than riders. Riders can steer for a light too | A load of tin and a drum of fuel, which lights it for good |
| **Outpost** | A tin shed with a bunk, a bench and a small set | **A place to save at,** as the save points are, in the place the player chose. The car is mended there with the wrench to six tenths for nothing. It keeps one load until the player comes back for it. Its set relays calls (4.1) | 4 loads of tin and a box of parts |
| **Mast** | A radio mast with guy wires, on high ground only | **Brings farther places into reach** (4.1): places within its reach can call the player, and the player can walk up to its foot and hear what they want | 2 loads of tin and 2 boxes of parts |

**Built by hand.** Every mark is built the way Home Ground builds, and with the same keys: deliver the loads on the
flatbed, then hold the hammer on each stage (legs, platform, ladder, rail, roof for a lookout). The first of each kind
is the player's own work, a few minutes. After that, the builders can raise the next of that kind while the player is
away, in the times Home Ground's builders keep (half an hour to two hours), because Kyle's rule is do it, teach it,
hand it over. Nothing is bought with a button.

**Named.** At a finished mark, F at its board lets the player name it, with the same naming boxes Home Ground's gate
board uses. The name is drawn on the board and on the big map. That is what makes a mark the player's own.

### 6.2 Where marks stand

A mark stands only at a **building spot**, a row in `src/world/open/content/building-spots.js`, each checked by Claude
for flat ground and a way up for the flatbed. A spot says which kinds it allows.

| Spots | Kinds | Why |
| --- | --- | --- |
| **The Rim** (6.3) | Lookout, beacon, mast | The highest ground a car can reach |
| **The Crow's Step** | Lookout, beacon | A view of two roads. A lookout there is the tower that storylines already read (`tower/crows-step`) |
| **The Lookout**, the highest hill inside the land | Lookout, mast | About 79 m, in the middle of the land |
| Mesa tops with a ramp (the ramps exist) | Lookout, mast | High ground with a way up |
| Road crossings and road ends | Beacon, outpost | Where travellers pass |
| Found camps and well sites, outside their fences | Outpost, beacon | Where friends are. An outpost or a beacon on the Sweet Seep, built before anybody else's tower goes up, is something made there, so "Somebody else's flag" does not begin |

The first spots are a dozen rows. More are added by Claude after a drive, never by guessing.

### 6.3 The Rim, the first site

Kyle drove to the top of the steep cliff at the very edge of the Scablands. The land rises at its edge in a ridge about
a hundred metres above the plain, with a last wall beyond it, so the top of that ridge is the highest ground in the
land that a car can stand on. We call it **the Rim.** It is the first building spot, and the card that builds it
(RADIO-RIM) starts by finding Kyle's spot: Kyle says where, or else the card takes the place on the Rim nearest Tin
Town where a car can reach the top. If no such place is flat enough to build on without cutting the ground, the card
stops and asks, because changing the land's height changes the world's signatures.

**What the Rim gives.** A lookout there sees farther than anywhere else, so its 6 km of sight fills in a great part of
the big map. A mast there reaches 8 km, far enough to bring the land's far side into reach. A beacon there is seen at
night from nearly anywhere on the plain.

**The over-the-top moment.** When the player raises the flag on the Rim's lookout, the big map opens by itself, and
the land is drawn in full in a sweep outward from the Rim, square by square, with the sound of a map unrolling. If
the sisters on Radio Hill are Friendly, Hetty says it on the radio: "Driver, is that you up on the edge of the world?
I can see your flag from here."

### 6.4 What storylines read from marks

A finished mark is written to the ledger's `made` list as `built/<kind>/<spot>`, which any storyline can ask with
`{fact: 'made', id: ...}`. A lookout on the Crow's Step also writes `tower/crows-step`, which "Smoke over a friend",
"The voice on Radio Hill", "The stranded hauler", "Dace goes looking" and the checkpoints already read. So building it
brings every one of their tower lines to life without touching their files. A keeper for that tower comes from the
ledger as in Five Cold Nights section 8 (a Walker, a Deck Folk lookout, or somebody from Tin Town).

### 6.5 Marks in trouble, and Home Ground calling

What stands in the open is a target (MACHINES section 7). Once marks exist, two more kinds of call come.

- **Riders at your mark.** A keeper, or a mast that can see it, calls: "There are riders round your lookout on the
  Rim." It is a hold-out with the mark as its heart. A lit beacon is the likeliest to draw riders, because riders
  steer for a light. A mark is attacked at most once in five banked nights. Lost or not answered, the mark is knocked
  down (drawn burned and leaning) and stops working until the player mends it: the hammer on each stage, and a load of
  tin. A mark is never removed and never taken out of the save.
- **Rats at your fence.** With a mast at Home Ground, a raid that is due can come as a call while the player is out
  within the mast's reach, instead of waiting for the player to be home at dusk as it does today. "I'm on my way":
  Home Ground's defences hold by themselves, by the raid's own rule, until the player arrives and joins. "I can't come":
  the raid is settled by the defences alone, and a lost raid costs what it costs today. This is where everything
  built at Home Ground pays: towers, Finch, fences and the ditch fight for the player while the player is away.

### 6.6 Kept in the save

The marks are kept in a new part of the open record, `world.open.built`: for each mark its spot, kind, name, stage
(being built, standing, knocked down) and keeper, the load an outpost keeps, plus the ledger's `made` ids above.
Nothing is ever removed from it. RADIO-LOOKOUT and RADIO-OUTPOST-MAST touch the save, so each gets the lane tier and
one independent review.

## 7. How it meets Five Cold Nights, Home Ground and Tin Town

**Five Cold Nights.** While the act runs, the radio draws no trouble calls (4.3), and trade works as it does at any
time: a player who has hens can sell eggs. No written night changes. What the act leaves, the radio reads: the
ending's mark sets who the trouble is (the Ash Men at War party after "The hearth holds, alone"; Clinker's riders
after "Shared fire"), the Walkers' word decides whether Rell's people are callers and friends with a whistle, Dot's
word decides how Dot greets the player, and a tower built on the fourth day is a lookout with its keeper. The act's
lamps, brand, Hand Flamer, smotherers and throwers are the Ash Men's hold-out on foot, so a player who learnt the
fourth night knows how to fight one.

**Home Ground.** It is the land's farm and its fort. Eggs and water come from it. Its order board stays as it is.
Its builders raise a player's second and later marks. About one raid in three is a big night in waves, and a mast at
home turns a due raid into a call (6.5). The goods the player sells pay into the wallet the outing already settles,
and nothing new is added to Home Ground's own record.

**Tin Town.** Moss sells fuel drums and buys back a drum that comes home unsold. Odessa buys parts. Tin Town's set is
where the player hears who wants what. Tin Town is never the place of a radio hold-out: its fights belong to Five
Cold Nights and to Auntie Solder's fence, which are written and tuned. After a market has been held there, its gate
buys all four goods (3.3). The arcade and the mission board are untouched.

## 8. What is saved, and what never is

| Kept | Where | Card |
| --- | --- | --- |
| What each place has been brought, by good and night, and which wants the player has heard | `world.open.trade` (new, optional) | RADIO-WANTS |
| The marks: spot, kind, name, stage, keeper | `world.open.built` (new, optional), and the ledger's `made` | RADIO-LOOKOUT |
| The one load an outpost keeps | Its row in `world.open.built` | RADIO-OUTPOST-MAST |
| Words, favours, feuds, promises, marks in plain words, scrap | The ledger and the open record, through the effects that exist | Each card |

**Never saved:** a load in a vehicle (3.1), a call in progress, a hold-out in progress, pick-ups, which raid is a big
night (a named draw), the radio's timing within a sitting. A load left at the player's outpost is the one load that is
kept. A save from before these cards loads unchanged, because both new parts are optional and start empty. The cards
that add to the save get one independent review, as Kyle's rule asks of anything that touches saves, money or pay.

## 9. The storylines, through facts

The radio's tables name places, people and facts. They never name a storyline's file, and no storyline's file names
the radio. Each line below is a fact a storyline writes and the radio reads, or the other way round, and each has an
answer when the fact was never written: the radio plays as section 3 to 6 say.

| Storyline | What it gives the radio | What the radio gives it |
| --- | --- | --- |
| **The voice on Radio Hill** | The sisters Friendly: Radio Hill relays calls from 6 km round the hill (9 km with the second set), calls are heard anywhere, and Hetty reads the wants at dusk. Two voices on one station: Parrot adds a want, and the Road Rats come to fewer doors, because Sump would rather hear the news. Hetty talking over Parrot: fuel wanted badly at the hill | A drum of fuel is a load, so the promise of fuel is kept by trade |
| **Market day** | A market held: Tin Town's gate buys all four goods. A quarrel mended: the Glasshouse and the Bus Ring both send a whistle to each other's hold-outs | Wants make the market's stalls matter |
| **Somebody else's flag** | The water men keep the Seep: water wanted badly in the west, and the water men are a trouble group. A hand pump: water plentiful in the west | An outpost or beacon on the Seep, built first, keeps the storyline from beginning |
| **The beacon** | The Bell Buoy's lamp is the first light of its kind in the land, and a lit-every-night lamp draws riders | A later card may move its watch onto the hold-out form |
| **The night mail** | The valve at the ships: the ships can call | |
| **Lights on the Whites** | The Deck Folk's word: the ships trade at Wick's ladder | |
| **Smoke over a friend** | A burned camp makes no calls and wants nothing until it is rebuilt; then it wants everything badly. Only this storyline ever burns a camp: a call never does | A lookout on the Crow's Step lets it see the smoke a day sooner (its own crossing, through `tower/crows-step`) |
| **The stranded hauler** | Tally helped: Tally's cart is a caller of the kinds "broken down" and "chased", and she trades at Tin Town's gate | |
| **The long haul** | The Bus Ring's parts home: parts plentiful at Tin Town for three nights | A box of parts is the same load the haul carries |
| **The dry pump** | A camp's open need for a part: parts wanted badly there | |
| **The Hangar** | A visit gives a box of parts | |
| **A toll on the Mall Road** | Toll broken: the Road Rats at Raiding, so more doors called about. Refused together: the Mall Road's camps trade between themselves, and their wants move toward each other | |
| **The rolling roadblock** | The road shut at dusk: the Mall Road's places want more at dusk, and a call on the Mall Road at dusk is harder to answer | |
| **The Salt Mile** | Lug's respect: in a Road Rats' hold-out, Lug's buggy in the last push breaks off once | |
| **The ash wagon** | The tithe ended: the Walkers' wants ease. The Ash Men's feud chooses the Ash trouble | |
| **Whose tools** | The Glasshouse and the Bus Ring at odds (`hostileTo`): standing with one in a hold-out makes the other Wary, said aloud by somebody, as the open land's rule already says | |
| **The runaway** | The boy at Tin Town: in an Ash Men's hold-out, he says which approach they will use first | |
| **The dog that came back** | The dog at Home Ground barks twenty seconds before each wave of a big night | |
| **Dace goes looking** | Dace's pickup carries four loads. A site Dace finds can hold a building spot after Claude's drive | |

## 10. The build cards, in order

Ten cards, each one lane round, in two lanes that run side by side and then join. Every card is behind a new switch,
`scablands-radio` (`dev`), as well as `story-choices`; the Home Ground cards are also behind `home-ground`. Each card
registers the sounds it names as aliases of sounds the game has, as Home Ground's cards do, and holds the
`sound-bank` lock while it does. The three cards that add to the save hold `save-shape`. Two cards that hold the same
lock take turns, so the lanes overlap where their locks allow.

```
 trade lane:  RADIO-GOODS --> RADIO-WANTS ---------------------+
                   |                                           v
 fight lane:  RADIO-HOLDOUT-RULE --> RADIO-HOLDOUT-HOME --> RADIO-CALLS --> RADIO-CALLS-PLACES --+
                   |                                       (first slice:                        |
                   |                                        Kyle's eggs)                        v
 marks lane:  (after RADIO-GOODS) RADIO-LOOKOUT --> RADIO-RIM                       RADIO-MARKS-TROUBLE
                                        |                                                  ^
                                        +--> RADIO-OUTPOST-MAST ---------------------------+
```

The marks cards are built by the trade lane's session once its first two cards are done, so two sessions build all
ten.

| | Card | What a player can do when it merges | Needs | Saves or pay |
| --- | --- | --- | --- | --- |
| 1 | **RADIO-GOODS** | Pack eggs and fill water cans at Home Ground, take parts from wrecks, carry one load in the car and ten on the flatbed, crack eggs on a jump | Nothing | No (off-switch rules) |
| 2 | **RADIO-WANTS** | Sell a load at seven places, each wanting different goods that change with what happens; take and keep an errand; buy a drum from Moss; hear the wants at Tin Town's set; see them on the big map | 1 | Yes: `open.trade`, scrap. Review |
| 3 | **RADIO-HOLDOUT-RULE** | Nothing yet: the hold-out's rule, its tables and its pick-ups, measured on Easy | Nothing | Design numbers. Review |
| 4 | **RADIO-HOLDOUT-HOME** | Fight a big night at Home Ground in waves, with pick-ups, from the car, the tower or on foot | 3 | Pay (loot). Review |
| 5 | **RADIO-CALLS** | Hear a call on the radio, answer it or not, and fight a hold-out at Dot's diner; mend a broken-down cart; chase off riders. **First slice for Kyle** | 2 and 4 | Pay (scrap from wrecks). Review |
| 6 | **RADIO-CALLS-PLACES** | Be called to the Glasshouse, Radio Hill, the Bus Ring, the ships and Old Tam, each with its own layout for a hold-out | 5 | No |
| 7 | **RADIO-LOOKOUT** | Build a lookout and a beacon by hand at a building spot, name it, and see the big map filled in round it and the beacon's light at night | 1 | Yes: `open.built`. Review |
| 8 | **RADIO-RIM** | Drive up to the Rim, build there, and watch the big map unroll from it | 7 | No |
| 9 | **RADIO-OUTPOST-MAST** | Build an outpost to save at and a mast that brings farther places into reach | 7 | Save points read `open.built`, which keeps the load left at an outpost. Review |
| 10 | **RADIO-MARKS-TROUBLE** | Defend a mark against riders and mend it after; be called home to a raid at Home Ground's fence | 6 and 9 | Home raid settled while away. Review |

**The first slice is cards 1 to 5,** which make Kyle's half hour. Claude plays it by hand on the laptop as soon as
card 5 has merged, and Kyle and Gratian can try it then. Cards 6 to 10 follow while they play.

**Each card's checks** are on its own page in `docs/board/cards/`. Four new suites carry the line:
`tools/test-radio-trade.mjs`, `tools/test-radio-holdout.mjs`, `tools/test-radio-calls.mjs` and
`tools/test-radio-marks.mjs`, each written by the first card that needs it and added to by the cards after.

## 11. Left for later

- A hold-out at Tin Town itself, and moving the beacon's watch onto the hold-out form: each is a card of its own when
  a storyline needs it.
- Timber as a fifth good, which waits for the forest (Kyle's order of 8 December: the forest comes later).
- Level 2 marks braced with timber, as Home Ground's buildings get them.
- Marks that friends keep and grow, the way a camp grows into an outpost (`open-scablands.md` section 20), which waits
  for the join with the town.

## 12. New names

| Name | What it is |
| --- | --- |
| **The Rim** | The top of the ridge at the land's edge; the first building spot |
| **A load** | One crate of eggs, four cans of water, one drum of fuel or one box of parts |
| **A want** | How badly a place wants a good: badly, would use, has plenty, won't take |
| **An errand** | A load a person asked for, promised by the player |
| **A call** | A message on the radio from somebody in trouble |
| **The hold-out** | The fight of growing waves for a place's heart |
| **The heart** | The one thing a hold-out guards |
| **A big night** | A Home Ground raid fought as a hold-out |
| **A pick-up** | A thing dropped in a hold-out that makes the player stronger until it ends |
| **A building spot** | A place where a mark can stand |
| **Lookout, beacon, outpost, mast** | The four marks on the land |
| `wrecker` | A Road Rat on foot with a crowbar, a row of the foot fight's table |
| `calls` | The radio, as a system on the list of holds |
| `scablands-radio` | The switch for the whole line |
| `trade/`, `radio/`, `holdout/`, `built/` | The beginnings of the marks and ids the line writes, so a reader knows who wrote them |

**Sound cues**, named by the cards that add them, in `src/world/open/open-cues.js`: `open.trade.load` (a crate set
down), `open.trade.crack` (eggs cracking), `open.trade.splat` (the windscreen), `open.trade.drum.burst`,
`open.trade.sold` (scrap counted onto a counter), `open.radio.call` (the set crackling into a voice),
`open.radio.answer`, `open.holdout.horn` (a wave coming, from its side), `open.holdout.wave.broken`,
`open.holdout.pickup`, `open.holdout.third` (the over-the-top moment), `open.holdout.won`, `open.holdout.lost`,
`open.built.stage`, `open.built.flag`, `open.built.beacon.lit`, `open.map.unroll`.
