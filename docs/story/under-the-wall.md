# Under the wall

Claude, 29 November 2026, on card STORY-TUNNEL-RAID. Kyle's words are in `docs/board/decisions.md`, "A mission board in
Tin Town, and a tunnel under an enemy's wall": bore under an adversary's wall with the boring machine, make a secret way
in, walk about inside, talk, buy, sneak, be caught, steal fireworks, ammunition and weapons, set charges, and run back
through the tunnel to a chase and a fight in the Scablands. This page is that mission written in full, for later in the
story. It follows the rules of `docs/story/five-cold-nights.md` section 2 (talk in bubbles, thoughts in clouds, nothing
shown that a person standing there would not know) and `docs/HOME_GROUND.md` (built by hand, a real clock, nothing he
has is lost for good). Kyle and Gratian can overrule anything in it.

## Questions for Kyle, each with the answer this page is built on

1. **Whose wall first?** Three places were weighed (section 2). Recommended, and written here: the Rats' Nest first
   and in full, because it stands in the land already, Finch knows its inside, and it holds exactly what Kyle named:
   fireworks, ammunition and weapons. Mrs Vane's White Yard is the second place, also written in full (section 15).
   The Ash Men's yard is kept for after the fifth of the Five Cold Nights is built (section 16).
2. **Does the tunnel stay?** Recommended, and written here: yes. The tunnel is a secret way he can use on visit after
   visit, taking a little each time, for as long as its door is not found. The charges are his own choice of when, and
   they end the secret. A player may never light them.
3. **Is this the boring machine's first job in the story?** `docs/MACHINES.md` gives her the Ridge and the land beyond
   it. Recommended, and written here: Under the wall comes first. Its tunnel is 55 to 140 m, it needs no new land, and
   it gives Gratian a reason to own her. The Ridge stays her great work.
4. **May Sump be dealt with?** If he is caught, he can offer Sump the tunnel as a door for trade, and the Rats stop
   coming to his fence. Recommended, and written here: yes, as one ending among several, because Home Ground section
   10 already says a people he spares may become neighbours. Gratian likes the raids at his wall, so the deal is his
   to refuse.
5. **Who pays the Rats?** One hidden find (section 9) is Sump's own account book, which shows that the water company
   has been paying him by the raid. It would tie the Rats at his fence to Mrs Vane. That is the story's direction, so
   it waits for Kyle's word. Recommended: yes. Until Kyle says so, the book shows only who pays Sump's road toll.
6. **What do the stolen fireworks do on Show Night?** Recommended: every crate he hands to the Bowl lights one finale
   over the arena, with his name read out. Whether it also pays is for the Show Night card and its pay review.
   Gratian may have a better idea.

## 1. The story in one breath

The Road Rats come to his fence about one evening in three. One night Wren, who has helped him hold that fence, says
there is another way to settle it: go and look at their wall from underneath. She scouts the wreck fields and brings
back three lines for a tunnel. He picks one, builds a barn at its start to hide the boring machine, dresses the barn up
as something nobody would look inside, hauls a hundred tonnes of machine there in the dark, and bores under the Rats'
own wall while they sing. He stops her short of daylight, digs the last metre with a shovel, and hangs a door behind a
stack of tyres. Then the Rats' Nest is his to walk in: by day in a Rat's jacket to listen, buy and talk, and by night
to lift crates out of the fireworks store two at a time. When he is ready, and only if he wants to, he lays Nell's
charges on long fuses, walks away without running, and is back in his truck when the whole of Show Night's stolen
fireworks goes up behind him. The Rats who can still find a buggy chase him home through a sky full of falling stars.

## 2. Three places, and which were chosen

Kyle: "we'd need to have a scout find a few places to choose from, and destinations to get to."

| | The Rats' Nest | Mrs Vane's White Yard | The Ash Men's yard |
| --- | --- | --- | --- |
| **In the land today** | Yes: a yard in a cutting with a pen, six bays, lean-tos, Sump's shack and a drain (`rats-nest-look.js`) | No. A new walled yard beside the Iron Line | The Grey Camp is a site; its yard is drawn only for a rescue |
| **Who knows the inside** | Finch, who was kept in its pen | Mr Pell, from Accounts, and Jax, who sat nine days in her wagon | Slack, who stoked there |
| **Worth stealing** | Show Night's fireworks, rockets, a firework mortar | The deeds she bought, a pump, her white paint, her visitors' book | Embers, gas, hand flamers |
| **People to meet** | Sump, Lug, the storekeeper, a guard who sleeps | Mr Crisp, clerks who apologise, a tea lady | Stokers, and boys who want to leave |
| **How he passes** | A Rat's jacket, and the day's word | A white coat, a clipboard and a visitor's badge | He does not. The Ash Men know every face |
| **What a charge is for** | The fireworks store, the rocket store, the fuel drums | Her white wall, which falls flat | The ash tip, which buries the chase in a cloud |
| **The chase** | Many, fast and weak: bikes and buggies | Few and heavy: tow trucks that hook and shove, very politely | One huge thing: the furnace truck |
| **The mood** | A heist at a fairground | A heist in an office where everybody says sorry | A creep through a place that shares nothing |

**Chosen.** The Rats' Nest is the first place, in full (sections 5 to 13). It is the nearest to Kyle's own words and
the cheapest to build, since its yard, its people's figures and its raid rules exist. The White Yard is the second
(section 15): it uses every rule of the first with a different way of passing and a prize that matters to another
story, the deeds. The Ash Men's yard is the third, and waits (section 16), because whether Old Smoke is at peace with
Tin Town is decided on the fifth night, which is not built.

**Not chosen: one place only.** One place would be quicker to build. Kyle asked for places to choose from, and the
three play differently enough to be worth it. The rules are written once and each place is a table of content, so a
second place costs words and drawings and no new rules.

## 3. What is reused

| Thing | Where it is today | Its use here |
| --- | --- | --- |
| The boring machine, her cut, her stall and her survey | `src/machines/borer.js` (`stepBorer`, `borerSurvey`, `borerCutLesson`) | The bore, by hand, with her real numbers |
| A tunnel a person and a car can go through | `src/world/ground-tunnels.js`, proved by TUNNEL-TRIAL | The way in and out |
| Building by hand, the flatbed's one press, the builders on the real clock | `src/world/open/home-rule.js` | The barn that hides her, and the door |
| Lookouts who see a car held in view for eight seconds | `lookoutSees` in `content/mission-kinds.js` | Hauling her unseen |
| A lamp that takes a person held in its light for two seconds | The pen's drain (`burned-rescue-rule.js`), the `heist` step | Being seen inside |
| Being taken, a ransom, a break-out with Finch | `ransom-rule.js`, the burned camp's pen | Being caught |
| The raid plan, friends, crates, the chase home | `home-raidout-rule.js` | The party, the loot and the run home |
| People with routines, talk tables, a price that follows the word | `routine-rule.js`, `service-rule.js` | The Nest by day, and its stall |
| The power foods | `home-rule.js` | Every one has a use inside (section 9) |
| Raiders who fly and burst | RACE-RAIDERS-FLY | The chase under the fireworks |
| Nell's charge and her rules for a fuse | `docs/story/iron-mule.md`, `docs/story/the-notice-board.md` | The charges |
| The Longhaul and the `tow` and `long-load` steps | `src/world/jobs/steps/` | The haul |

New things it needs: the low trailer, the barn and its three disguises, the stores inside the Nest, a Rat's jacket,
the fireworks going up, and the words.

## 4. When it is offered, and its note on the board

**All of these must be true** (each is a question the mission board can ask, `docs/MISSION_BOARD.md` section 6):

| What | Read from |
| --- | --- |
| The boring machine is his, and he has bored the practice heading with Odessa | The home record, written by the card that brings her to his ground (section 18, card 1) |
| He has led two raids of his own and come home | `home.raidsOut.done >= 2` |
| The Rats have come to his fence at least four times | `home.raids.won + home.raids.lost >= 4` |
| Wren is taught and at home | The builders came (`crew`), and not `apprenticeAway(home)` |
| For the Rats' Nest: it is on his map | `{fact: 'found', site: 'rats-nest'}` |

Nothing is counted on a clock. Wren raises it herself at his gate board on the first sitting they are all true
(Scene 1). A player who says no is asked once more after the next raid at his fence, and after that the note stays on
the board without anybody asking.

**The note** (kind: Raid, a bent black nail):

| Part | Words |
| --- | --- |
| Title | UNDER THE WALL |
| Who asks | **Wren:** We could go on fighting the Rats at our fence every third evening for the rest of our lives, or we could go and look at their wall from underneath, which is the one side of it they never watch. |
| Where | The wreck fields past the Boneyard, about 3 km from Tin Town |
| How long | Six or seven sittings: a barn to build, a machine to haul, a tunnel to bore, and as many visits as you like |
| Worth | Show Night's own fireworks, which the Rats stole years ago. Rockets. Whatever else they keep in there |
| Might lead to | A door into the Rats' Nest that only you know about |
| Danger | **Dangerous.** If you are caught, they keep you until Tin Town pays. Nothing in your store can be taken |

While it runs, the note's "where it stands" is one sentence for the stage he is at (section 14), and it is stamped
WAITING whenever the builders or Nell are working on the real clock.

## 5. Scene 1. The scout's report

His gate board, at dusk, after a raid at his fence. Wren is sitting on the top rail with a rolled sheet of tin under
her arm. Rook is holding a lamp, badly.

> **Wren:** That's four times now that they've come to this fence, and four times we've sent them home again. They'll
> be back for a fifth, because coming here costs them nothing.
>
> **Wren:** I went out to the wreck fields while you were away, and I walked right round the Rats' Nest with a ball of
> string and a spirit level. Nobody stopped me, because nobody ever expects to be measured.
>
> **Rook:** I held the other end of the string for her. I'm told that I held it very well.
>
> **Wren:** Their yard sits in a cutting with a wall of earth all round it, and they watch the top of that wall all
> day. Nobody in there has ever thought about what is underneath it, so I think we should take Mabel.

*(If he named the machine himself, every line uses his name for her.)*

### You may ask before you choose. Asking costs nothing

| You ask | The answer | What it shows you |
| --- | --- | --- |
| "What's in there that's worth a tunnel?" | **Finch** *(if he lives on the ground; otherwise Wren says she has only seen the roofs)*: There's a steel box at the south end with SHOW NIGHT painted on its side. They took it from the Bowl years ago, with forty crates of fireworks in it, and they've never dared to light one. There's a rocket store beside it as well, and that one they do use. | What is inside, and where |
| "Why not just drive in through the gate?" | **Wren:** You've done that twice, and both times they counted their crates and came back here angrier. A gate has two sides, but a tunnel only has the one end that we know about. | A raid by the gate brings them back. This might not |
| "How long is a tunnel like that?" | **Wren:** It's somewhere between fifty-five metres and a hundred and forty, depending on where you start. Mabel cuts a hole six metres across, so every metre she goes is twenty-eight cubic metres of dirt that we have to put somewhere. | The real numbers begin here |
| "Won't they hear her?" | **Finch:** They sing round the fire every night and one of them beats on a car bonnet, so while that's going on you could drive a train through the wall. When the singing stops, you'll have to stop pushing. *(Without Finch, Wren says: "I don't know. We'd need somebody who has been inside.")* | The music is the cover |
| "Where do we hide a machine that size?" | **Wren:** We'll build a barn over the place where she starts, before she ever gets there. Then we'll make that barn look like something no Rat would want to look inside. | A barn first, then a disguise |
| "What if they catch me?" | **Auntie Solder** *(from the gate, without turning round)*: Then I shall have to buy you back, and I'll complain about the price for a year. They've never hurt anybody they could sell. | Being caught costs scrap, and is not the end |

### The decision: which line

Wren unrolls the tin on the ground. She has scratched the Nest on it, and three lines. Two thought clouds come first.

> *The short line is in rock, and the long one is soft all the way.*
>
> *I wonder which end of their yard I want to come up in.*

The map of the wreck fields opens with the lines drawn on it. The numbers beside each are plain to see, because Wren
measured them. What each door is like inside is not shown.

| | The line | Plain to see | Your thought, if any | Kept out of sight |
| --- | --- | --- | --- | --- |
| 1 | **The East Heaps.** From the back of a heap of wrecks | 90 m. Clay, with one seam of gravel. Falls 4 m, which is 1 in 22. The new dirt would lie among old heaps | *There's a lookout on the east road by day. I'd have to do all of it at night.* | Comes up in the tyre store at the north end, beside the pen and far from the fireworks |
| 2 | **The North Gully.** From the side of a dry gully | 140 m. Soft soil all the way. Falls 3 m, which is 1 in 47. Nobody can see into the gully | *It's the longest. There's no road to it, only sand.* | The same tyre store. The haul needs a way laid over 60 m of soft sand |
| 3 | **Beside the drain.** *(Only if Finch or Dace is at home.)* From the bank where the old drain comes out | 55 m. Twenty of them are rock. Level | *The shortest. But rock is slow, and rock rings.* | Comes up behind the fireworks store itself, at the busy end. In rock she can be felt twice as far away |

> **Wren:** *(1)* The East Heaps are a good choice. We'll have to work in the dark, but I can see well enough at night
> for both of us.
>
> **Wren:** *(2)* The gully is the long way round, but it's soft ground and nobody will be watching us. I'd have picked
> that one myself, and I wasn't going to say so.
>
> **Finch:** *(3)* That's my drain. I got out of there along it once, so I know you can get in along it.
>
> **Dace:** *(3, if Finch is not there)* I found that bank myself. It's the shortest of the three by a long way,
> although you can never get Wren to admit that shorter is better.

**To say no.** "Not yet. I like fighting them at the fence."

> **Wren:** That's fair enough, because so do I. I'll keep the tin, and you can ask me again after the next raid.

**Take your own bearings (he may, and it pays).** Before the barn is marked, Wren offers to drive out with him to the
rim. From two places on the rim he lines up a stake with the roof he wants to come up behind, and where the two lines
cross is the mark, as in Wren's own story of the seven flags. If he does this himself, the mark on his screen during
the bore is true. If he leaves it to Wren's string, the mark is out by up to three metres, in a direction drawn from
his save, and he finds that out at the far end.

> **Wren:** Two lines from two places cross at one point, and that point is where your door will be. If you take the
> lines yourself you'll trust them, but if I do it you'll only be trusting me.

**The ledger.** Marks: "Wren measured the Rats' Nest." "You chose the East Heaps." (or the gully, or the drain) and,
if he did, "You took your own bearings."

## 6. Scene 2. The barn

A sitting or two. He builds it as he builds everything on his ground, at the start of the line he chose.

**The barn.** Ten metres wide, eighteen long and eight high, because the machine is six metres across. It stands
against the bank she will cut into, so that its back wall is the face. Four stages, each a load and a hammering: the
ground frame, eight posts raised with the winch, the roof trusses, the sheets. The tin comes from Tin Town, six loads
on the flatbed or three on the Longhaul.

- He raises the first stage himself. After that Rook and Wren can raise the rest in eight real hours, or he can
  hammer every stage and have it up in one sitting. Helping always makes it faster.
- On the East Heaps line the lookout on the east road sees anybody who works there by day. The rule is the scouting's
  rule: held in the lookout's view for eight seconds, he has been seen. He works after dark, or Rook and Wren do,
  and the board says so: "Rook and Wren are working nights at the East Heaps. The barn will be up in about 16 hours."
- **If the building is seen:** the mark is "The Rats saw somebody building at the East Heaps", and the visit below
  comes one sitting sooner and with one more Rat.

**The decision: what the barn pretends to be.** He paints the sign over its doors himself (the naming box).

> *A barn that size, in the middle of nowhere. Somebody is going to come and look at it.*
>
> *What would a Rat never bother to look inside?*

| | The disguise | Plain to see | Your thought, if any | Kept out of sight |
| --- | --- | --- | --- | --- |
| a | **A hen barn.** Lend it six of his own hens, a few nest boxes and a sign | Six hens are away from his ground while it stands. They cannot be lost | *Nobody steals from a hen house in daylight. They only buy eggs there.* | The Rats come to buy eggs, and one of them comes back every few days. The hens lay on the machine |
| b | **A scrap dealer's yard.** Twenty scrap of junk stacked outside | Twenty scrap of his store becomes stock | *Rats like junk. They'll look at the junk, and they won't look at the barn.* | They take the junk, all of it, and never open the doors |
| c | **A water company store.** White paint, six scrap, and a notice: VANE WATER. KEEP OUT. KIND REGARDS | Six scrap | *Everybody out here is frightened of her invoices.* | No Rat comes near it. Mr Crisp does |

**The visit.** Once, on a sitting drawn from his save while the barn stands and before the tunnel is through,
somebody comes to look. He is told at his gate board, or sees them from the barn if he is there. He can drive out and
meet them, or leave it to the disguise.

*The hen barn.* Three Rats on bikes. Lug is one of them.

> **Lug:** My name's Lug. I can hear hens in there, and I have scrap to pay for a dozen eggs. I'm not here for
> anything else.

| | You say | What happens | Later |
| --- | --- | --- | --- |
| 1 | "A dozen is three scrap. Wait here." | He fetches twelve eggs from the nest boxes inside, past the tarpaulin, and hands them through the door. Three scrap | Lug comes back every third sitting for eggs. Lug is a face he knows inside the Nest (section 9) |
| 2 | "We're closed. Fowl pest." | The Rats back away from the door. One wipes his hands on his jacket | Nobody comes back. Nobody inside knows his face |
| 3 | "Take them. No charge." | Twelve eggs go | **Lug:** Nobody has ever given me anything for nothing before, so I'm going to be thinking about this all the way home. *(Mark: "Lug had eggs from you for nothing.")* |

If he is not there, a hen walks out under the door, the Rats chase her for a minute, and they leave with nothing. The
hen walks back in.

*The scrap yard.* If he is there, Lug asks the price of a fan belt and he may sell one for two scrap. If he is not,
the junk is gone at his next visit, with a line scratched on the door: "FOUND IT LIKE THIS."

*The water company store.* No Rat comes. Mr Crisp arrives in a white pickup with a clipboard.

> **Mr Crisp:** I'm so sorry to trouble you. This store isn't on my list, and I do have rather a long list. Might I
> ask which office it belongs to?

| | You say | What happens |
| --- | --- | --- |
| 1 | "The Office." | **Mr Crisp:** Oh, the Office. I'm so sorry, I should have known that. I'll put it down as one of theirs, and nobody ever checks those. *(He leaves. The barn is on Mrs Vane's own list from now on, and no Rat will touch it.)* |
| 2 | "It's mine." | **Mr Crisp:** Then I'm terribly sorry, but that is our paint and our name on it, and I shall have to write this up. *(Next sitting, a letter: "Dear Neighbour, I enclose my invoice for the use of my name. Kind regards." Six scrap, or the notice comes down and the barn has no disguise.)* |

**The ledger.** Marks: "The barn stands at the East Heaps." "It is a hen barn." and whatever the visit left.

## 7. Scene 3. The haul

One night. A hundred tonnes of machine goes from Tin Town's machine yard to the barn without being seen.

> **Odessa:** She weighs a hundred tonnes, the trailer weighs eight and the Longhaul weighs twelve, so you'll be
> moving a hundred and twenty tonnes with one engine. She'll pull away slowly and she'll take a long time to stop,
> and she won't go up anything steeper than one in fifteen.
>
> **Odessa:** Keep off the Girder Bridge, because it was built for forty tonnes. And keep off soft sand, unless you
> want to dig her out with a spoon.
>
> **Moss:** I've put a tarpaulin over her. It's the biggest one we have, and it covers about half of her.

**The real numbers,** which every line and step keeps to.

| Thing | Number |
| --- | --- |
| The machine | 100 tonnes, 6 m across. On her own tracks she does 4 km/h |
| The Longhaul with the low trailer, loaded | 120 tonnes. Pulling force 90 kN in low gear, brakes 150 kN |
| Pulling away | Force divided by weight: she gains 0.75 m/s every second on the level |
| Top speed loaded | 20 km/h |
| Stopping from 20 km/h | About 12 m on the level, and about 26 m down a slope of 1 in 15, because the slope pushes with 78 kN against the brakes |
| A slope of 1 in 15 | Holding 120 tonnes on it takes 78 kN of the 90, so she climbs it at a crawl. On 1 in 12 she stops and begins to roll back |
| Soft sand | Drags like a slope of 1 in 10. She sinks to the axles unless tin is laid first: one fence panel covers 2 m |
| The Girder Bridge | A sign: 40 TONNES |
| The South Ford | Firm gravel under 30 cm of water. Passable at walking pace |

**The decision: the way.** The map opens with three ways. Slopes are drawn on it as numbers, because Wren measured
them.

| | The way | Plain to see | Your thought, if any | Kept out of sight |
| --- | --- | --- | --- | --- |
| 1 | **The Boneyard road, by night, with no lights** | 3.4 km of good road. One slope of 1 in 16. Two Rat lookouts on heaps beside it | *They watch the road. But they watch for headlights.* | With no lights the road is hard to see. Night carrots make it plain. Each lookout turns away for ten seconds in every forty |
| 2 | **The salt track, the long way round** | 5.1 km. Flat. Nobody on it. Sixty metres of soft sand at the far end | *Nobody is out there. And I've got eighty tin panels at home.* | Thirty panels laid by hand make the way. Rook and Wren lay them if asked, and are then not with him if it comes to a fight |
| 3 | **Through Sump's gate, by day, as a load for the fair** *(only if Sump's toll stands on the Mall Road and he has paid it at least once)* | 2.9 km, the shortest. Sump himself at the pole | *He'd wave a paying customer through. If he believes me.* | A talk, below. Fooling Sump is the best way of all, and the funniest |

*The first way,* about eight minutes. He drives without lights. A lookout who holds the load in view for eight seconds
has seen it; a wreck or a cutting breaks the view. Rook walks ahead with a shielded lamp at the two bends.

> **Wren:** *(on the radio)* The one on the left heap is looking at the hills. You can go now, but go slowly, because
> he can hear much better than he can see.

- *Not seen:* the machine is in the barn by first light.
- *Seen:* a flare goes up and two buggies come. The Longhaul cannot run, so Rook and Wren fight from the trailer, and
  he may unhitch and fight with the truck. Win, and the mark is "The Rats saw something big go by in the night": the
  visit to the barn comes sooner, with a Rat who wants to see inside. Lose, and the Rats cannot move a hundred tonnes:
  they take the tarpaulin and the Longhaul's wheels on one side, and the haul is finished the next night.

*The second way,* about ten minutes, most of it flat and empty, and the last of it on foot with a hammer: each
panel is set down from the flatbed with one press and walked flat. If the trailer leaves the tin she sinks, and he
winches her back onto it, which costs two minutes and nothing else.

*The third way.* The tarpaulin has a face painted on it. Sump is at his pole.

> **Sump:** Good morning to you! That's a very large load, and my price is two scrap a wheel, so I make it twenty-two
> wheels and forty-four scrap. What is it that I'm letting through?

| | You say | What happens |
| --- | --- | --- |
| a | "A pumpkin. For the fair." | **Sump:** A pumpkin? *(He walks all the way round it. It takes a while.)* That's the largest pumpkin I've ever seen, and I've seen two. A vegetable isn't a vehicle, so I'll charge you for the truck alone, and that comes to twelve scrap. I'd like a slice of it when it's cut. *(Twelve scrap. He lifts the pole himself. Mark: "Sump let the pumpkin through.")* |
| b | "Scrap. A ship's shaft." | **Sump:** That's honest scrap, and it's heavy. Forty-four, then, and I'll throw in a wave. *(Forty-four scrap. No harm done.)* |
| c | Say nothing and drive at the pole | The pole breaks, two buggies follow, and it is the first way's fight in daylight |

Tied back, much later, if he is caught inside the Nest and Sump comes to the pen:

> **Sump:** Wait a moment, because I know you. You're the pumpkin, aren't you? I've been telling people about that
> pumpkin for weeks, and it turns out that I waved it through my own gate.

**Into the barn.** The trailer stops at the doors. She comes off on her own tracks at walking pace, and the doors shut
behind her. If the barn is a hen barn, the hens are on her by morning.

**The ledger.** Marks: "The machine is in the barn." and how she got there.

## 8. Scene 4. The bore

One sitting, about ten minutes. He drives her himself. Nobody can do this for him: an apprentice learns a cut only
after he has made one (`borerCutLesson`), and this one is not for teaching.

> **Odessa:** *(on the radio)* The stick is your push. If you push her harder than the ground can take, she'll stall
> on you in two seconds, and then you have to take your hand right off for a full second before she'll turn again.
>
> **Odessa:** She can only bend her path a third of a degree in every metre she cuts, so point her properly at the
> start. You won't be able to change your mind in the middle.

**The real numbers,** which are the machine's own (`src/machines/borer.js`).

| Thing | Number |
| --- | --- |
| Her bore | 6 m across. Every metre forward is 28 cubic metres of ground, about three dump-truck loads |
| Her pace at full push | Soft soil 1.5 m/s, clay 1.2, gravel 0.8, rock 0.5 |
| Stalling | Pushing harder than the ground allows for 2 seconds stalls the head. A full second with no push frees it |
| Steering | The head turns at most 0.3 of a degree in each metre driven |
| The East Heaps line | 90 m, falling 4 m: 1 in 22. About 2,500 cubic metres of spoil |
| The North Gully line | 140 m, falling 3 m: 1 in 47. About 4,000 cubic metres |
| The drain line | 55 m, level. About 1,550 cubic metres, and 20 m of it rock |
| A slope as "1 in something" | The length divided by the fall. 90 divided by 4 is about 22 |

**The music.** Sound from the Nest reaches the heading through the ground: a bonnet being beaten, and singing. While
it plays he can push as hard as the ground allows. When it stops, anybody inside can feel a hard push through their
boots within 40 m of the head (80 m in rock). So he pushes when they sing and eases right off when they stop.

- Finch, if he came, lies in the drain's mouth with a radio and calls it.
  > **Finch:** *(on the radio, whispering)* They've started the one about the buggy with three wheels, and it has nine
  > verses, so you can push now.
  >
  > **Finch:** *(on the radio)* They've stopped, because somebody wants a drink. Take your hand off the stick.
- Without Finch he listens for it himself, and the sound is fainter.
- **A creep is always safe.** Below a third of full push nobody feels her, music or no music. A patient player can
  creep the whole line; it takes about five minutes on the East Heaps.
- **If she is felt** for three seconds together: a thought, *"Somebody in there has stopped walking."*, and the mark
  "Somebody in the Nest felt the ground shake." One such mark changes nothing he can see. A second, and on his first
  visit a Rat is found sitting in the tyre store with a lamp, waiting to see what the noise was.

**The dirt.** The conveyor throws the spoil out to the side of the barn, and a heap of 2,500 cubic metres is the size
of a hill. Among the East Heaps it is one heap more. In the gully nobody sees it. At the drain it stands in plain
view of the south rim.

> **Rook:** That's a lot of dirt. I've been looking at it for a while now, and it hasn't got any smaller.

- If Captain Imre has given his word (The Deeds) or owes a favour: the Deck Folk want it.
  > **Captain Imre:** *(on the radio)* Deck Town, night watch. I have gardens on three decks and nothing to put in
  > them. Send me your clay and I'll send carts after dark. Nothing further to report.

  Their carts take it over the next two real days. Deck Town thinks one word better of him.
- Otherwise he spreads it himself with the digger (about four minutes, flattening the heap into the old ones), or
  leaves it. A heap left at the drain line is seen: the mark is "The Rats have noticed a new hill by their drain",
  and Sump sends two to look at it during the first visit, which leaves two fewer inside.

**Stopping short.** The mark on his screen counts down the metres to the face. She must stop with between one and
three metres of earth left.

> **Wren:** *(on the radio)* You've ten metres to go. Slow her down now, and stop her on two. If you stop her on
> nothing, you'll be saying good evening to Sump with a six-metre drill.

| Where she stops | What happens |
| --- | --- |
| One to three metres short | As planned. The last of it is his, with a shovel |
| More than three metres short | He creeps forward again. Nothing lost but time |
| Through the face | Section 13, "Six metres of drill". The raid begins at once, loud, and that is a way to play it too |
| True to the mark, or within a metre and a half of it | She is behind the roof he chose |
| Up to four metres off the mark | She is behind the next roof along: the cook's lean-to, where people come and go. A worse door, and it still works |
| More than four metres off | She is behind nothing. The last metre comes out in the open yard, behind the water cart. It can be used only at night |

**The last metre.** He climbs down, walks to the face with a shovel and digs a hole the size of a door (hold B, three
stages). Earth falls away and there is tin: the back of a lean-to. He cuts three sides of a panel with snips, slowly,
during the music.

**The door.** He hangs the cut panel on two hinges he brought and stacks the Rats' own tyres against it from the
inside. From the yard it is a wall of tyres at the back of a store nobody uses. It must be shut behind him every time:
a door left open is found by the next lamp that passes (section 10).

> *It's dark, and it smells of rubber. I can hear somebody singing, very badly.*
>
> *I'm inside the Rats' Nest, and nobody knows that there's a door here.*

**The ledger.** Marks: "The tunnel is through." "The door is behind the tyres." (or where it is) and anything felt or
seen.

## 9. Scene 5. Inside, on foot

The heart of it. The tunnel is a door he can use as often as he likes, one visit to an outing, about ten to fifteen
minutes each. A visit has no list of steps. He decides what he came for.

**Who and what he brings.** The raid plan at his gate board, as for any raid of his own: up to three friends, a
vehicle to wait in the barn, and three power foods in the lunch tin.

| Friend | What that friend does here, said in the friend's own words at the plan |
| --- | --- |
| Finch | **Finch:** I know which of them walk about with lamps and which of them sleep. I'll go ahead of you, and I'll lift my hand when it's time to stand still. *(Shows each lamp walker's round on the screen. Opens the pen.)* |
| Wren | **Wren:** I'll carry a crate and keep the other hand free. If it all goes wrong, I'm the one you'll want standing by the door. *(Carries one crate a trip. Holds the door against anybody who follows.)* |
| Rook | **Rook:** I'm not built for creeping. I'll stay in the tunnel with the truck and catch whatever you pass me. *(Stays at the door. Takes each crate from there to the truck, which halves every trip.)* |
| Dace | **Dace:** I'm faster than any of them, and I'm thinner as well. I'll run the crates, and you can do the thinking. *(Carries one crate a trip at a run, and is looked at twice less often, being a boy.)* |
| Slack | **Slack:** If they take you, they won't take me. I'll be home before they've shut the gate on you, and I won't leave you there. *(If he is caught, Tin Town knows at once, and help comes that night.)* |

**The truck in the tunnel.** The tunnel is six metres across, so the flatbed fits. Where the tunnel falls towards the
Nest he can roll in with the engine off and stop forty metres from the door. Any closer, and an engine started when
the music has stopped is heard.

**Two ways of being there.**

| | By day | By night |
| --- | --- | --- |
| How he passes | In a Rat's jacket and goggles, he is one more Rat at a distance | He is not seen at all, or he is caught |
| Who is about | All fourteen, awake. The stall is open | Four at the fire, two walking with lamps, one at the gate, the guard at the rocket store, five asleep, Sump in his shack |
| What it is for | Listening, talking, buying, looking | Lifting crates, pulling leads, laying charges |
| What catches him | Somebody close who looks twice | A lamp's light on him for two seconds; a noise; an open door |

A Rat's jacket and goggles lie in the crate of any wrecked bike left by a raid he has won at his fence, and the stall
sells them. Without them, by day, every Rat who sees him looks twice.

**The yard.** It is the yard that stands in the land today, about fifty metres by ninety.

| Place | What is there | By day | By night |
| --- | --- | --- | --- |
| The tyre store (north, against the east wall) | His door, on the first two lines | Nobody comes in | Nobody comes in |
| The pen (north) | A ring of wrecks with a chained gate, and a lamp on a pole | Empty, unless a storyline has put somebody there (section 17) | The same, and the lamp is lit |
| The cook's lean-to and the fire | Benches, a pot, a car bonnet that is beaten like a drum | People eating and talking | The singing. Four Rats |
| The water cart (middle) | The Glasshouse's own cart | A place to stand and watch | Shadow on its far side |
| Spanner's stall | A plank on two drums, under a tin roof | Open | Shut, with a tarpaulin over it |
| The rocket store | Tin walls, a padlocked door, a chair outside it | Dunk on the chair, awake | Dunk on the chair, asleep. The key is on his belt. A spare key hangs on a nail on Sump's porch |
| The Show Night box (south) | A steel shipping box, stencilled SHOW NIGHT · PROPERTY OF THE BOWL. Forty crates. His door is behind it on the drain line | Shut, not locked | The same. A hatch in its roof |
| The six bays (south end) | Six buggies, noses out. Fuel drums at the back. A lamp on a leaning pole | Rats mending things | Nobody. A lamp walker passes every ninety seconds |
| Four bikes, by the lean-tos | Leaning on their stands | | |
| Sump's shack | A porch with a lamp, a car bonnet on trestles for a desk, and a brake drum hung from the roof, which is the bell | Sump at his desk | Sump inside. He comes out to the porch twice a night and looks at the sky |
| The gate (west) | A chain, a post, one Rat with a whistle | | |

### How a Rat comes to know him

No bar on the screen fills up. Each person in the yard is in one of three states, and he reads them from what the
person does, as he would in life.

| State | What the Rat does | What moves the Rat there |
| --- | --- | --- |
| **Has not noticed** | Goes on with the routine | |
| **Looking twice** | Stops, turns the head to follow him, and may walk over | By day: he comes within three metres, or runs, or carries a crate, or wears no jacket, or smells of stink garlic. By night: a noise near them |
| **Sure** | Shouts "Oi!", and runs for the bell | A Rat who looked twice and was then answered wrongly; his face in a lamp for two seconds; seeing him lift something or use the door |

- **Walk, do not run.** Anybody who sees him running looks twice. Nell says the same of fuses, for the same reason.
- A Rat who is looking twice and is left alone for ten seconds loses interest.
- A Rat who walks over **challenges** him.

### The challenge

> **A Rat:** Wheels up!

The Rats have three answers and use one of them each day. Which one it is today comes from his save and the visit.

| | You answer | |
| --- | --- | --- |
| 1 | "Rubber down." | Right on one day in three |
| 2 | "Sump's rules." | Right on one day in three |
| 3 | "Never walking." | Right on one day in three |
| 4 | "Sump sent me for tyres." | A bluff. It works while Sump is in his shack and cannot be asked. By day he is on his porch, and it fails |
| 5 | Hold out five scrap | It works on any Rat but Spanner, once in a visit |
| 6 | Shove | Section 10 |

- **He can know the word before he is asked.** At the fire, by day or by night, somebody is always saying it; standing
  within eight metres for a few seconds, he hears it. Finch knows all three and not which is today's.
  > *"Never walking." That's the one they're using today.*
- The right answer: the Rat nods and goes back to the routine, and will not challenge him again this visit.
- The wrong answer: the Rat is sure.

### Things to hear

By the fire and at the stall, people talk. Each line is heard once, on the first visit it applies. None of them needs
him to speak.

| Heard | Who says it | What it tells him |
| --- | --- | --- |
| "Wheels up." "Never walking." | Two Rats passing | Today's word |
| "That place with the tin tower sent us home again. I'm not going back there until Sump comes with us himself." | A Rat at the fire | What they think of his fence. *(Only after a raid he won.)* |
| "Spanner counts the stacks every single morning. She doesn't count what's in a stack, she only counts the stacks." | A Rat at the fire | How much can go missing (below) |
| "Dunk could sleep through a buggy race. He did sleep through one, and he was sitting in the buggy." | A Rat at the fire | The guard at the rocket store |
| "Sump goes out on his porch at moonrise, and again before it gets light. He likes to look at the sky." | A Rat at the stall | When the spare key can be taken |
| "We ride at the next dusk, to the tin tower." *(or the Glasshouse, or the Mall Road)* | Sump, from his porch, by day | Where the Rats ride next. If it is his fence, the raid is called a full day early. If it is the Glasshouse, he can carry the warning there, and the growers think one word better of him |
| "Nobody is to light anything near that box. I mean it. I've seen what one of those things does." | Sump | That the fireworks have never been used, and that Sump is afraid of them |

### People to talk to

**Spanner,** who keeps the stores and the stall. About thirteen, with a pencil behind each ear.

> **Spanner:** I don't know you. I know everybody in this yard, because I write them all down in a book. Wheels up!

*(The challenge, always, on his first visit by day. On the right answer:)*

> **Spanner:** You must be new, then. Sump takes on anybody who has wheels, and he leaves it to me to feed them. What
> do you want?

| You ask | The answer | What it shows you |
| --- | --- | --- |
| "What's in the big steel box?" | **Spanner:** That's forty crates of Show Night fireworks, and I've counted every one of them. Sump says we're saving them for a special day. We've had a few special days since then, and he still won't open the box. | Forty crates, never used |
| "Do you like it here?" | **Spanner:** I like the counting, but I don't like the raiding much. I've got a list of everything we ever took from anybody, and it's a very long list. *(A pause.)* I'm not supposed to have that list. | A tell. She keeps a list of what was taken, and from whom |
| "Have you ever seen a hen?" *(only if his barn is a hen barn)* | **Spanner:** Lug brought eggs back from a hen barn out by the heaps. I've never seen a real hen, only pictures of them. Do they honestly sit on the eggs? | She would like to see one |

**What it changes.** If he asked her whether she likes it: on a later night, if he is caught, it is Spanner who brings
the water to the pen, and she leaves the list. Auntie Solder reads it out at the hearth: every camp the Rats took from,
by name. The mark is "Spanner gave you the list", and each camp on it that hears what he did thinks one word better
of him. If he showed her a hen (she can be brought through the tunnel to the barn, and it takes two minutes): she never
rings the bell on him, on any visit.

**Lug.**

> **Lug:** *(if Lug bought eggs at the barn)* I know you. You're the eggs. *(Lug looks at the jacket for a long time.)*
> I'm not going to say anything about it, because I'm only here for my dinner.
>
> **Lug:** *(if he sold Lug a fan belt at Market Day)* You're the gate that sold me a fan belt. Sump didn't believe a
> word of it. Whatever you're doing in here, I haven't seen you do it.
>
> **Lug:** *(if Lug had eggs for nothing)* Take that jacket off before you get to Dunk, because that's Dunk's
> brother's jacket. Go round by the water cart.

A Lug who knows him will stand in front of one Rat who is sure, once, and say: "That one's with me." Otherwise Lug is
one more Rat.

**Dunk,** by day.

> **Dunk:** I'm guarding this. I don't know what's in it, and nobody tells me. I'm awake, by the way, in case you
> were wondering.

**Sump,** by day, on his porch. He does not know every face he has taken on.

> **Sump:** Good morning! You're one of mine, are you? I have so many these days that I've stopped counting them. Is
> there something you wanted?

| You say | The answer |
| --- | --- |
| "Why do we raid the tin tower?" | **Sump:** Because it's there, and because it keeps getting bigger. A place that grows without paying anybody for the privilege sets a very bad example to the rest of the road. |
| "Why don't we use the fireworks?" | **Sump:** I once saw one of those go off in a shed. Afterwards the shed was in three counties, and we don't even have counties out here. That box stays shut. |
| "Nothing, Sump." | **Sump:** That's what I like to hear. A lad who wants nothing is very cheap to keep. |

### Things to buy

Spanner's stall, by day, in a jacket. Prices are in scrap from his store.

| Thing | Price | What it is for |
| --- | --- | --- |
| A Rat's jacket and goggles | 8 | For a friend who has none |
| A string of firecrackers | 4 | Thrown, it draws every Rat within thirty metres to the noise for twenty seconds |
| His own eggs | 1 each | If the Rats ever took eggs from his store (`home.rats.eggs`), they are here in a basket, and he may buy them back |
| Tomorrow's ride | 10 | Spanner tells him where the Rats ride next, without his having to wait for Sump to say it |
| A fan belt | 2 | Lug wants one. Given to Lug, it does what the eggs did |
| A padlock, with its key | 6 | The same make as the rocket store's. With it he can swap the locks, and afterwards his key opens the store and Dunk's does not |

> **Spanner:** That's eight for the jacket. You'd better write your name in it, because they all look the same and
> people keep going home in the wrong one.

### Things to find

A thing found is a mark, and some open something elsewhere.

| Where | What | What it does |
| --- | --- | --- |
| The wall of Sump's porch | A map of the roads with rings drawn on it | The Rats' two other places go on his map: Sump's Gate and the Pocket |
| Sump's desk, when Sump is on the porch at night | An account book | Mr Pell can read it, if he has a desk. *(Question 5: who pays Sump.)* |
| Under the cook's bench | A crate of his own tin panels, from a fence they flattened | Six panels, to carry home |
| The roof of the Show Night box | A hatch, rusted but not locked | A way in from above, with jumping beans, out of every lamp's light |
| The back of the rocket store | One sheet of tin held by four nails | With super spinach it lifts, and nobody needs a key |
| The drain's mouth | The wire Finch lifted, still hooked up on its nail | A second way out, on foot, that is not his door |

### Things to take

- **A crate is carried in his arms,** one at a time, at a walk. With super spinach he carries two. He cannot run with a
  crate. Anybody who sees him carrying one by day looks twice.
- **The fireworks.** Forty crates in stacks of four. Spanner counts stacks each morning. Two crates a visit, taken from
  the back of different stacks, are not missed. Take more, or empty a stack, and the theft is noticed in the morning.
- **The rockets.** Eight crates. Every one of them is counted, and one missing is noticed.
- **The Whistler.** In the rocket store, under a sheet: a tube as long as a man on a turntable, taken from the Bowl
  with the box. It fires firework shells. It weighs ninety kilograms, so it needs two people, or one on spinach.
- **A noticed theft** changes the next visit: the day's word is a fourth one that Finch does not know ("Count your
  crates"), and a third lamp walks at night. After three noticed thefts the Rats search the yard and find the door.
- So a patient thief takes two crates a visit for as long as he likes, and a greedy one has one good night.

## 10. Being seen, and what he can do about it

**What rings the bell.**

1. A Rat who is sure reaches the brake drum on Sump's porch, or the gate's Rat blows the whistle.
2. A lamp's light is on him for two seconds inside the rocket store, the Show Night box or Sump's shack.
3. A loud noise with no music to cover it: a dropped crate, a shot, a charge going early.
4. The door is found open by a lamp walker.
5. The machine comes through the face (section 13).

**Before it rings.** A Rat who is sure takes between six and ten seconds to reach the bell, depending on where the
Rat started.

| He can | With | What happens |
| --- | --- | --- |
| Get between the Rat and the bell | Stink garlic | Nobody will come within five metres of him. The Rat stops, holds his nose and goes round, which costs the Rat ten seconds |
| Shove the Rat | His hands | The Rat sits down hard and is up again in four seconds |
| Shove the Rat | Super spinach | The Rat goes over the wall of the cutting (section 13) and is out of the yard for the rest of the visit. If nobody saw it, nobody is sure |
| Throw firecrackers | From the stall | Every other Rat runs to the noise. The one who is sure still runs for the bell |
| Be vouched for | Lug, once | "That one's with me." The Rat is back to looking twice |
| Outrun the Rat to the bell and stand on the porch | Fire peppers | Sump opens his door. That is a talk (below), and he had better have an answer |
| Hide | A drum, the far side of the water cart, the roof with jumping beans | A Rat who has lost sight of him for fifteen seconds is no longer sure, only looking twice, and tells nobody |
| Take a knock | Iron beets | A Rat who grabs him cannot hold him, once |
| See it coming | Night carrots | The lamp walkers and the sleepers show through the walls |

> **Sump:** *(on his porch, if he reaches it first)* Why are you standing on my porch, and why is that lad running at
> my bell?

| You say | What happens |
| --- | --- |
| "He's been at the fireworks, Sump." | Sump turns on the Rat who was running. The yard watches the two of them for a minute, and nobody watches him. It works once, ever |
| "Wheels up." | **Sump:** I invented that. Try another one. *(The bell rings.)* |

**After it rings.** Every Rat is awake. The gate is chained, the lamps are turned up, and they search by twos. Every
way out below leads somewhere worth going.

## 11. The charges

Nell makes them at Odessa's forge in Tin Town. He asks once the tunnel is through.

> **Nell:** I can make you three, and no more than three. Each one is the size of a loaf of bread and it needs five
> scrap of steel and a night in the forge, so come back for them tomorrow.
>
> **Nell:** I'll give you the fuse as well. It burns one centimetre every second, the same as it always has, so
> thirty centimetres is half a minute. You cut it yourself, because you're the one who knows how far you have to walk.
>
> **Nell:** When you've lit it, walk away. Don't run, because people who run fall over, and they get looked at.
>
> **Nell:** And put them on things, not on people. I blow up boxes and sheds, and I've never blown up anybody. If
> there's somebody asleep within six metres of where you want to put one, the answer is no.

**The rules, which are Nell's own.**

- Three charges at most, five scrap each, ready the next sitting.
- A charge is laid on foot: hold B for six seconds at the thing.
- **The fuse is cut to a length** in steps of thirty centimetres, up to three metres: thirty seconds to five minutes.
  The screen shows, for each charge, how many seconds his last walk from that spot to the door took, so he can pace
  it first and then cut. The sum is his.
- A lit fuse smokes. A Rat who comes within four metres of one looks twice, and then finds it, stamps it out and
  runs for the bell. So a fuse is laid where no lamp walks, or it is cut short.
- Fuses of different lengths end together if the longest is lit first. Each lit fuse is drawn on the screen as a
  shortening line with its seconds.
- The game refuses a place within six metres of a sleeper, in Nell's words: "Somebody is asleep in there. Find it a
  box, not a bed." Sump's shack is always refused.

**Where a charge can go, and what each does.**

| On | The bang | Afterwards |
| --- | --- | --- |
| **The Show Night box** | Section 13: all of it, for a full minute | Every firework he has not carried out is gone. So he steals first |
| **The rocket store** | A hard crack, and rockets go off sideways along the ground | The Rats bring no rocket launchers to their next four raids, at his fence or anywhere |
| **The fuel drums behind the bays** | A wall of fire along the bays | No buggy can follow him tonight, and no buggy comes on the Rats' next two raids |
| **The gate's chain post** | The gate falls flat | The yard is open. He can leave by the front, and so can anybody in the pen |
| **The wall of the cutting over his door** | Ten metres of earth come down | Nobody can follow him into the tunnel, and nobody ever finds the door. The last ten metres must be bored again before another visit |

Three charges and five places: that choice is the plan of the night.

**Without charges.** Each buggy's lead can be pulled by hand (ten seconds a buggy, at the bays, between lamp walks),
and each bike's tyres let down (five seconds a bike). A buggy with no lead does not join the chase. This costs time
in place of scrap.

## 12. Scene 6. Out

**If nobody knows he was there,** he shuts the door, walks back up the tunnel, loads the truck and drives home by the
way he came. There is no chase. That is a whole visit, and it is allowed to be dull on the road and thrilling in the
yard.

**The three ways out once the bell has rung, or the first charge has gone.**

| | The way | Plain to see | What it wins | What it costs |
| --- | --- | --- | --- | --- |
| 1 | **Back through the door** | The tyre store, and whoever is between him and it | Everything already passed to Rook or on the truck comes home | If a Rat sees him go through, the door is known, and they come down the tunnel after him on foot |
| 2 | **Out through the gate, on one of theirs** | Four bikes by the lean-tos, and a chained gate | A Rat's bike, his to keep for errands on his ground. The door is never suspected: they think he came by the gate | The gate must be open (a charge, or the Rat with the whistle shoved aside). He carries one crate at most. He comes out on the west side, far from his truck and his friends |
| 3 | **Give himself up** | Hands in the air | A talk with Sump that he could get no other way (below) | Whatever he was carrying. A night in the pen |

**The run, by the first way.** The door, then the tunnel on foot: ninety metres on the East Heaps line. At a sprint it
takes about fifteen seconds. On a fire pepper it takes six. Wren, if she came, shuts the door behind him and holds it.
Rook has the engine running.

> **Rook:** Is that all of you? I've counted, but I wasn't sure what number I was counting up to.

Out through the barn. If it is a hen barn, the truck goes out through the false front, and six hens go up in the air
and come down running. They are home by morning.

**The chase.** The Rats take about a minute to understand which way he went. Then the two lookout buggies, which sit
outside the yard and cannot be touched beforehand, fire their flares and come, and behind them every bike with air in
its tyres and every buggy with a lead.

| Who chases | How many |
| --- | --- |
| The lookouts' buggies | 2, always |
| Buggies from the bays | 6, less each lead pulled, or none if the fuel drums went |
| Bikes | 4, less each with its tyres down |

So a careful night is chased by two, and a careless one by twelve. The road home is 3.4 km. It is fought with the
rules of his own raids (`home-raidout-rule.js`): his rockets, his friends' crossbows from the truck, real hits and
real armour.

- **The Whistler.** If it is on the truck, Wren stands it up on the bed and uses it. Each shell bursts over the road
  behind, and any chaser within six metres of a burst is thrown (RACE-RAIDERS-FLY's launch, and its mix of endings).
  > **Wren:** I've never fired one of these before, and I don't know which end is the front. I'm going to find out
  > now.
- **The box, if it was charged,** is still going off behind them. Every five seconds for a minute a stray shell
  comes down somewhere along the chase, drawn from his save: sometimes on a buggy, and now and then just ahead of
  his own bonnet, so that he has to steer round a fountain of sparks.
- **Deck Town's watch,** if Captain Imre has given his word:
  > **Captain Imre:** *(on the radio)* Deck Town, night watch. Seven lights are behind you on the Boneyard road, and
  > the sky to your west is on fire in four colours. Nothing further to report.
- **Hetty's mast,** if it stands on his ground, calls each group of chasers as it leaves the yard.
- **The end of it.** Within three hundred metres of Tin Town's gate the chasers break off, because Tin Town's wall
  has crossbows on it. Or every chaser is wrecked or has turned back. Wrecks left on the road are his to fetch with
  the flatbed afterwards, one press each, as after any raid he has won.

> **Auntie Solder:** *(at the gate, watching the sky)* I can see that from here. Half the Scablands can see it from
> here. I take it that it went well, or else it went very badly indeed.
>
> **Moss:** Was that the Bowl's old fireworks? I was at the Show Night when they went missing, and we had to make do
> with a man banging two bin lids together.

**If he loses the fight.** The truck is wrecked on the road. The Rats take back what is on its bed. Each friend who
was with him runs for home with one crate, and those crates are kept. He walks in at dawn. The truck is mended by the
next sitting (Dace's bay mends it at once, if Dace lives on his ground). Nothing is taken from his store, and if no Rat
saw the door, it is still his.

### If he is caught

The gate of the pen shuts (`open.taken`). His friends are put in with him, except Slack. A lamp, and Sump, with a
chair he has brought for himself.

> **Sump:** Well, now. I've had a look in my tyre store, and it has a new door in the back of it and a hole behind
> the door. I walked into the hole for a little way, and it's a very large hole.
>
> **Sump:** I've wanted a door of my own for years, and it seems that you've made me one without asking. I can't
> decide whether I ought to be angry about that or grateful for it.

*(If the door was not found, he says instead: "I don't know how you got into my yard, and I notice that you aren't
going to tell me.")*

| You may ask | The answer | What it shows you |
| --- | --- | --- |
| "What happens to me now?" | **Sump:** You'll sit here until your town buys you back, the same as everybody else does. I'm a businessman, and I've never broken anything that I could sell. | A ransom, and nothing worse |
| "Why do you keep coming to my fence?" | **Sump:** Because a fence is a way of saying that there's something behind it worth having. You'd do better to build a smaller one. | A tell: he comes for what looks rich |
| "What would you do with a tunnel?" | **Sump:** *(He takes a long time over this.)* A tunnel is only a door that's lying down. If it had Tin Town at one end and me at the other, nobody would have to get shot at in the middle. I could sell tyres through it. | He would trade, if he had a way to |

| | You say | Plain to see | Kept out of sight |
| --- | --- | --- | --- |
| a | "Send to Tin Town. They'll pay." | A ransom: a tenth of the scrap in his store, and never more than thirty | He is home by morning. Auntie Solder complains for a year, as promised. The door, if they found it, is filled with wrecks |
| b | "Keep the tunnel. Put a gate on it and trade through it." *(only if the door was found, and he asked the third question)* | Sump holds out his hand | Peace with the Rats (the mark the land already keeps for it). They do not come to his fence again. The barn becomes Sump's Other Gate: a stall of Rat goods, three kilometres from Tin Town, open by day. He goes home free, with nothing he came for |
| c | Say nothing | Sump shrugs and takes his chair away | That night Finch lifts the drain's wire, as he did once before, or Slack comes back with Wren. A creep past one lamp. Caught again, and the ransom is the only way |
| d | "I'll buy the fireworks. Fair price." *(only if he has been in the yard by day and has never taken a counted crate)* | Six scrap a crate, as many as he wants | Sump is glad to be rid of them. No bang, no chase, no feud. The dullest ending and the cheapest, and it is there for a player who thinks of it |

> **Sump:** *(b)* I'll shake hands on that, then. I never thought I'd be going into business with a hole in the
> ground. Tell your people that the gate has prices on it now, and that nobody will be hitting them over the head.
>
> **Sump:** *(d)* You want to buy them? I've been frightened of that box for six years, and nobody has ever once
> offered me money for it. Take the lot. I'll even have the lads help you carry them, at arm's length.

## 13. Over the top on purpose

Each of these happens in the land, by the rules, and is seen again the same way in a replay.

- **Show Night goes up** (Kyle's moment). A charge on the Show Night box does not make one bang. The box cooks. For a
  full minute it throws shells in every direction: up, along the ground, through the lean-tos, over the wall. The
  sky over the wreck fields turns four colours. Rats run in circles with their jackets over their heads. The
  chasers ride out through it, and any of them struck by a shell goes up in the air and bursts into a second, smaller
  firework. He sees all of it in his mirrors as he drives away.
- **Six metres of drill.** If he does not stop her short, she comes through the cutting wall into the yard: a turning
  steel face six metres across, with the tyre store on it like a hat and a line of Rat washing going round and round.
  Every Rat in the yard stands still for three whole seconds. Then the bell rings. He can back her out and run, or
  climb down and fight in the yard with the machine as his wall.
- **Over the wall.** A Rat shoved on super spinach leaves the ground, clears the wall of the cutting and comes down in
  the wreck fields a long way off. Nobody is hurt. The Rat walks back in by the gate about four minutes later, sore
  and cross, and is not believed by anybody.
- **Six bikes and a machine** (section 14). If the Rats find the door, they come up the tunnel and try to tow the
  machine away. Six bikes are roped to a hundred tonnes with their back wheels smoking. She does not notice.
- **The hens.** In a hen barn the hens roost on the machine. When she starts, they ride the first three metres on
  top of her before they think better of it.

## 14. Afterwards

**What the stolen things do.**

| Thing | On his ground | Elsewhere |
| --- | --- | --- |
| **Fireworks,** counted in crates in his shed | Six shells to a crate for the Whistler | One crate to the Bowl lights a Show Night finale with his name read out (question 6). One crate to Moss makes the board's flare a real rocket for good. One crate to Dot lights the next Market Day. A crate carried on any raid of his own is a signal his friends can see from anywhere |
| **The Whistler** | Stands on his watchtower beside the launcher. Its shells do no harm to a fence. A raider within six metres of a burst is thrown, and flies as RACE-RAIDERS-FLY has it; the bikes behind turn for home one step sooner | Rides on the flatbed on raids of his own and on the Timber Road |
| **Rockets** | Each crate is six more in the tower's rack | |
| **A Rat's bike** (the second way out) | A fast errand bike: half the time to Tin Town and back | The Rats know it. Riding it by day near the Nest, he is taken for one of them from a distance |
| **Six tin panels** | Back in his stack | |
| **His own eggs** | Back in his store | |

**What the Rats do next.**

| What he did | What they do |
| --- | --- |
| Came and went, and took nothing that was counted | Nothing. They do not know |
| A theft was noticed | A fourth word, a third lamp. After three, they search and find the door |
| The bang, and the door not found | Their feud with Tin Town rises one step. Their next two raids on his fence bring two more bikes. What he blew up is missing from those raids: no rockets, or no buggies |
| The door found, and no deal | They fill their end of the tunnel with wrecks. Then, on a sitting drawn from his save, they come up it to the barn and try to take the machine (section 13). They leave with the barn's tin. Rook and Wren put the barn back in eight real hours, and a new heading twenty metres to one side is two minutes of boring |
| The deal with Sump | Peace. Sump's Other Gate. No more Rats at his fence. Other raiders still come |
| Bought the fireworks | Nothing. Sump tells the story for years, and gets the price wrong |

**Tied back,** by somebody who knows, as section 2 of Five Cold Nights asks.

> **Finch:** *(at his tower, the next evening)* I walked out of that place by a door this time. The first time I
> crawled out of it through a drain, and I've decided that I like doors better.
>
> **Lug:** *(at a checkpoint, later, if Lug knew him)* Sump has had us filling a hole with wrecks for three days. I
> haven't told him whose hole it is, because he hasn't asked me in the right way.
>
> **Sump:** *(at his toll gate, if there was no deal)* You came up through my floor. I've put that on the gatepost
> beside the rest of your account, and I've underlined it.

**Where it stands on the board.** One sentence for each stage, shown on the note.

| Stage | The sentence |
| --- | --- |
| Offered | Wren has measured the Rats' Nest. Hear her out at your gate board. |
| A line chosen | Mark the barn at the East Heaps and bring its tin. Six loads on the flatbed, or three on the Longhaul. |
| The barn building | Rook and Wren are working nights at the East Heaps. The barn will be up in about 16 hours. |
| The barn up | Paint a sign over its doors, then haul the machine there. Ask Odessa about the load. |
| The machine in the barn | Bore when you are ready. Finch can call the music for you. |
| The tunnel through | The door is behind the tyres. Plan each visit at your gate board. |
| Charges asked for | Nell will have three charges ready at the forge next time you come. |
| After the bang | The Rats are filling a hole. *(or)* The Rats never found your door. |
| The deal | Sump's Other Gate is open by day. |

## 15. The second place: Mrs Vane's White Yard

Everything above is used again. This section says only what differs.

**What it is.** A yard of sixty metres by eighty, beside the Iron Line and six hundred metres west of the Rail Halt,
where her tankers fill. A white wall three metres high, a white gate with a visitors' book on a stand, and inside it
her stores of bottles and paint, a pump house, a tow-truck shed, an office with a filing cabinet, and a tea trolley.
It is cut into the foot of the old lake shore, so its back row of stores are cellars in the bank, and a cellar's back
wall is a face the machine can come out of. It is a new site in the land.

**When it is offered.** The machine is his; The Deeds is settled (`home.deeds.letter !== null`); and Mr Pell has a
desk on his ground and has read her books (`muleDeskReady(home)`), or Jax is in his crew. The scout is still Wren. The
one who knows the inside is Mr Pell, or Jax if Mr Pell went to Tin Town.

> **Mr Pell:** I've finished reading her invoices. There's a filing cabinet in her office with four drawers, and the
> deeds to the land round your ground are in the third drawer down. I know that because I filed them there myself,
> before I became a department of one in a wagon.
>
> **Mr Pell:** Visitors sign the book at the gate and are given a yellow badge. Nobody has ever been asked a question
> while wearing a yellow badge and carrying a clipboard, because I tried it for eleven years.
>
> **Jax:** *(if Jax is the one who knows)* I only ever saw the inside of that yard through a crack in a wagon door,
> but I saw it for nine days running. The tea trolley goes round at ten o'clock and again at three, and everybody
> stops work for it.

**The note.** UNDER THE WHITE WALL. **Mr Pell:** "She keeps the deeds to your neighbours' land in the third drawer of
a cabinet, behind a wall that is repainted every spring, and I know a way in that does not involve the gate." Worth:
any side of his ground that she holds. A pump. Danger: **Risky.** "If they catch you, you will be asked to fill in a
form."

**The lines for the tunnel.** Two: from the railway bank (70 m, clay, level; the Iron Line's own lookout hut sees it
by day) and from the old shore (110 m, soft, falling 1 in 35; nobody sees it). The barn's best disguise here is the
water company store, because one more white shed beside her yard is not looked at; a hen barn is visited by Mr Crisp
on his rounds, who is frightened of hens.

**The cover for the bore** is the train. While the Mule is hers, she passes on three nights in five (`muleNight`), and
for the ninety seconds she takes to pass he may push as hard as he likes. Once the Mule is his (`iron/mule-owned`), he
asks for the cover himself:

> **Pim:** *(on the radio)* You want me to bring her past the white wall slowly with the brakes dragging, and you'd
> like it done three times. It isn't on the timetable. *(A pause.)* I've written it into the timetable now, so it is.

**How he passes.** A white coat (hers, from the first cellar he comes up in), a clipboard and a yellow badge. With
all three, nobody looks twice at any time of day. With no badge, any clerk within three metres says:

> **A clerk:** I'm so sorry, but might I see your visitor's badge?

| You say | What happens |
| --- | --- |
| "It's in my other coat." | **The clerk:** Oh, I'm always doing that myself. I'm so sorry I asked. *(It works twice in a visit.)* |
| "I'm from the Office." | **The clerk:** The Office! I'm so sorry. *(It works on any clerk. It does not work on Mr Crisp, who is the Office.)* |
| Hold out a form from the clipboard | The clerk takes it and begins to fill it in, and is busy for forty seconds |

A yellow badge is had by signing the book at the gate from the inside, while the gatekeeper is at the tea trolley.
What he writes in it is his own (the naming box), and Mrs Vane quotes it back in her next letter.

**People.**

> **The tea lady:** Tea? It's ten o'clock. I don't know you, dear, but I don't know half of them, and they all want
> two sugars. *(She tells him, if he takes a cup, that Mr Crisp goes home at five and that the cabinet's key is in the
> saucer on his desk.)*
>
> **Mr Crisp:** *(by day, at his desk)* So sorry, I don't believe we've met. Are you the new person for the pump
> house? I've asked for one three times now. *(If he says yes, Mr Crisp walks him to the pump house himself and
> explains the whole of it, which is how he learns where a charge would stop it.)*

**To take.** The deeds: one for each side of his ground that she holds, from the third drawer (the key in the saucer,
or the cabinet carried out whole by two people). A deed carried home gives that side back: the Tollkeeper files it,
and the side can grow again. This is how a side lost in The Deeds is won back, so that nothing he lost there is lost
for good. The pump: one of two in the pump house, 140 kg, two people; on his ground it fills his tanks in four real
hours, as Mr Penny's motor does. Twelve tins of white paint, for his own fence and gate. The visitors' book.

**To set charges on.** Her wall. Three charges along its foot bring down sixty metres of it at once: it falls outward,
flat and in one piece, like the cover of a book being shut. Mr Crisp, who was standing in the gateway, is left
standing in the gateway, with no wall on either side of him.

> **Mr Crisp:** Oh. So sorry, everybody. I shall have to write that up.

With the wall down, people from the Halt and the camps along the line walk in and fill their cans, for as long as
there is water in her tanks.

**If he is caught.** Nobody shouts. He is shown to a chair by a window.

> **Mr Crisp:** I'm so terribly sorry about this, but I shall have to detain you. Would you prefer the chair by the
> window? There's a form to fill in. There are, in fact, nine forms, and I do apologise for the seventh.

| | You do | What happens |
| --- | --- | --- |
| a | Fill them in | An invoice: a tenth of his scrap, never more than thirty. He is driven to his own gate in a white pickup |
| b | Fill them in wrongly, three times | Mr Crisp fetches fresh copies each time. On the third he falls asleep at the desk, and he walks out with the key from the saucer |
| c | Ask to see Mrs Vane | **Mr Crisp:** Nobody sees Mrs Vane. I have never seen Mrs Vane myself. I'm so sorry, I thought everybody knew that. *(A mark. Nothing else, yet.)* |

**The chase.** Two tow trucks and three white pickups, slow and heavy. They do not shoot. A pickup shoves, as on Free
Water Day; a tow truck swings its hook, and a hooked truck is dragged to a stop unless he brakes hard to slacken the
chain and reverses off it. Mr Crisp is on a loudhailer in the last pickup.

> **Mr Crisp:** So sorry! Would you mind awfully pulling over? That is our cabinet on your truck. I'm sure it's a
> misunderstanding, and I have a form for those.

**Afterwards.** Her letter comes at the next sitting.

> Dear Neighbour, I am told that my wall fell over while you happened to be near it. I enclose my invoice for sixty
> metres of wall, twelve tins of paint and one visitor's badge, which you did not return. I note what you wrote in my
> book. Kind regards. V.
>
> **The Tollkeeper:** She has lost a deed. In forty years nobody has ever lost a deed out of a cabinet, and I ought
> to disapprove of it. I've filed it under your name, in my very best handwriting.

## 16. The third place, kept for later: the Ash Men's yard

Not written in full yet, and the reason is the story. Whether Old Smoke is at peace with Tin Town is decided on the
fifth of the Five Cold Nights (`docs/story/five-cold-nights.md` section 15), and a raid on his yard has to read that
ending: a player at peace with him would be breaking it, and that is a scene of its own.

What is settled, so that it can be added as content without a new rule:

- **Who knows the inside:** Slack, if he lives on the ground. He draws the Grey Camp's back way in the dirt.
- **How he passes:** he does not. There is no jacket that works, because the Ash Men know every face. It is night
  only. A car grey with ash is taken for one of theirs on the road in, which the land's dirt rule already does.
- **To take:** embers and gas for Tin Town's hearth, and two hand flamers.
- **People to meet:** stokers' boys, as Slack was. Any of them can be brought out through the tunnel and offered a
  hut. Nobody is bought from, because the Ash Men share nothing.
- **A charge** on the ash tip buries the chase in a grey cloud that neither side can see through.
- **The chase** is one thing: the furnace truck, slow and enormous, throwing ash.
- **If he is caught:** Clinker, and a price in embers.

## 17. Where it crosses the other stories, and what it costs

| Story or person | The crossing |
| --- | --- |
| **Finch** (Smoke over a friend) | He knows the inside, calls the music, shows the lamps, opens the pen, and lifts the drain's wire if the player is caught. A Finch who was left in the pen, or was never freed, is not there to do any of it |
| **The burned camp's pen** | If that story ended with the growers taken or left, they are still in the pen. The tunnel is a second chance: they walk out through his door. Marigold says so at the hearth, and the Glasshouse's word rises two steps |
| **Mr Pell** (the Iron Mule) | Reads Sump's account book. Knows the White Yard's cabinet and its badges |
| **Jax** | Knows the tea trolley's hours. Rides the truck in the White Yard's chase |
| **Captain Imre** (The Deeds, the Filter House) | His carts take the spoil. His night watch calls the chase |
| **The Deeds** | A deed stolen from the White Yard gives back a side she holds |
| **The Iron Mule** | The train is the cover for the White Yard's bore: hers on her nights, or his on his own word to Pim |
| **Sump's toll** (A toll on the Mall Road) | The pumpkin. The same Sump at the gate and at the pen |
| **Lug** (Market day) | A Rat who was sold a fan belt, or eggs, is a friend inside |
| **Dace** (Dace goes looking) | Finds the drain line. Runs crates |
| **Slack** (The runaway) | Brings word home if the player is caught. Knows the Ash Men's yard |
| **Wren and Rook** (his builders; the Timber Road) | The scout, the string, the door held and the truck kept running. Wren cannot be on the Timber Road and in the tunnel at once |
| **Nell and Odessa** | The charges and their rules. The haul's numbers and the machine's |
| **Hetty's mast** | Calls the chasers as they leave the yard |
| **Show Night** | The stolen fireworks go home to the Bowl, one crate a finale |
| **The mission board** | Its note, its stages, and Moss's flare made real. A raider thrown onto the board hangs there under LOST PROPERTY (`docs/MISSION_BOARD.md` section 11), if a chase is ever brought as far as Tin Town's lane |

**The rule that keeps it from tangling** is Five Cold Nights' own: it can be played alone. For every crossing above,
the page says what happens when that person is not there: Wren has only seen the roofs, the lamps are not shown, the
spoil is spread with the digger, and nobody vouches for him.

**What a pre-teen can lose, and how he gets it back.**

| He can lose | How | How he recovers |
| --- | --- | --- |
| What he was carrying | Caught, or beaten on the road | Another visit. The stores are still there |
| Scrap | The ransom or the invoice: a tenth of his store, never more than thirty | Two full order boards |
| The secret of the door | Seen using it; three noticed thefts; the search after a bang | A new heading from the same barn, twenty metres to one side: two minutes of boring |
| The barn's tin | The Rats, if they find the door and there is no deal | Rook and Wren, eight real hours |
| A night | In the pen | Nothing ripens less for it. The real clock goes on |
| Twenty scrap of junk, six scrap of paint | The disguises | They were the price of the disguise |
| Six hens, for a while | Lent to the hen barn | They are never lost. They walk home when the barn comes down, or when he drives through its front |
| **Never:** the machine, a friend, a hen, his ground, anything in his cellar | | |

A friend who is caught with him comes home when he does. A step that fails (the haul, the bore, the last metre) is
done again. Nothing here ends the game or closes a road.

**Fair for a pre-teen** (Kyle, 20 November: losing is fine, Easy about six in ten). On Easy: lamps take three seconds,
not two; a Rat who is sure takes ten to twelve seconds to reach the bell; the chase starts with the two lookouts and
half of what the table gives, rounded down. A child who pulls no leads and lays one charge should get home with his
crates about six times in ten. A child who prepares should nearly always get home.

**Sound.** Each cue is named here and registered by its card behind the story's switch, as an alias where the game has
the sound.

| Cue | When | Sound |
| --- | --- | --- |
| `wall.report` | Wren unrolls the tin | Alias of `home.raidout.plan`: a rustle |
| `wall.bearing` | A bearing taken on the rim | Alias of `map.pin` |
| `wall.barn.stage` | Each stage of the barn | Alias of `home.shed.stage` |
| `wall.sign` | The sign painted | Alias of `home.mark.set` |
| `wall.haul.strain` | The Longhaul on a slope near her limit | Alias of `machine.engine`, played low |
| `wall.haul.sink` | The trailer leaves the tin | Alias of `world.muddy-hollow-mud` |
| `wall.lookout.flare` | Seen on the haul, and the lookouts at the chase | Alias of `raider.fireworks` |
| `wall.music` | The Rats' singing through the ground | New: a bonnet beaten slowly and five voices, heard as if through a wall |
| `wall.music.stop` | The singing stops | The same sound cut off in the middle of a line. The stop is the cue |
| `wall.felt` | She is felt inside | Alias of `night.whistle`, very short |
| `wall.shovel` | The last metre | Alias of `machine.dig`, small |
| `wall.door` | The door opened or shut | Alias of `home.shed.door` |
| `wall.word` | A challenge | Alias of `story.talk.line` |
| `wall.crate` | A crate lifted | Alias of `home.raidout.crate` |
| `wall.fuse` | A fuse lit | New: a match and a steady hiss |
| `wall.bell` | The brake drum | New: a brake drum struck with a wrench, four times |
| `wall.box` | The Show Night box | `raider.fireworks`, many, for a minute, with whistles |
| `wall.over` | A Rat goes over the wall | Alias of `raider.launch`, and a far-off clang |
| `wall.taken` | The pen's gate | Alias of `open.taken` |
| `wall.deal` | Sump's hand shaken | Alias of `open.ransom.paid` |
| `wall.fall` | The white wall falls | Alias of `home.fence.fall`, played slow and deep |

**What is saved.** One record, `wall`, added to the home record by a later version, for each place: the line and
whether he took his own bearings; the barn's stages and its disguise; the visit paid to it; how the machine was
hauled; the metres bored, what was felt and where she stopped; the door and whether it is known; each visit's count
and what was taken; noticed thefts; charges made, laid and gone; what was blown; the deal; and the dates of what the
enemy does next. Its marks go to the ledger under `wall/`, written exactly as the scenes above name them, so that any
later story can read them. It changes the save, so every card that touches it keeps the lane tier and one independent
review.

**What it takes to play.** Six or seven sittings to the first visit: the report (five minutes), the barn (ten, and up
to sixteen real hours of builders), the haul (eight to ten), the bore (ten), a first visit (ten to fifteen). After
that, a visit is one outing, as often as he likes, and the night of the charges is about fifteen minutes with the
chase.

## 18. The cut into build cards

Nine cards, in `docs/board/cards/STORY-TUNNEL-RAID.md` with what each needs first. All stay `backlog` until the mission
board exists. Behind a new switch, `under-the-wall`, with `home-ground`.

| # | Card | Model | What |
| --- | --- | --- | --- |
| 1 | WALL-MABEL-HOME | Sol | The boring machine comes to his ground, and the practice heading with Odessa |
| 2 | WALL-SCOUT-BARN | Sol | Wren's report, the lines and their numbers, the bearings, the barn, the three disguises and the visit |
| 3 | WALL-HAUL | Astra | The low trailer, a hundred and twenty tonnes with real pull and brakes, the three ways, the lookouts, the tin road, Sump's pole |
| 4 | WALL-BORE | Astra | The bore under the wall: the music, the creep, being felt, the spoil, stopping short, the last metre and the door |
| 5 | WALL-LOOK | Astra | The barn and its disguises, the machine on the trailer, the tunnel inside, the Nest's stores, a Rat's jacket, the Whistler |
| 6 | WALL-INSIDE | Sol | The Nest on foot by day and by night: the three states, the word, hearing, talking, buying, finding, taking, the bell, being caught and Sump's four answers |
| 7 | WALL-CHARGES-OUT | Astra | Nell's charges and fuses, the five places, the Show Night box, the three ways out, the run, the chase and the fight |
| 8 | WALL-AFTER | Sol | What the stolen things do, what the Rats do next, the note's stages, the tunnel as a standing way, six bikes and a machine |
| 9 | WALL-WHITE-YARD | Sol, with a look round by Astra | The second place: the site, its lines, its people and every line of section 15 |

The Ash Men's yard is not cut until the fifth night is built.
