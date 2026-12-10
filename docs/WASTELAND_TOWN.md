# Wasteland Tycoon: the town around the Scrapdome

> **Development of this town screen has ended** (Kyle, 27 to 29 November 2026). Where this page and
> `docs/HOME_GROUND.md` differ, HOME_GROUND wins. The buildings, people and water rules here are reused where they
> fit Home Ground; the rest is not continued. The screen, its drive, its jobs and its helicopter flight were removed by card
> `TOWN-SCREEN-REMOVE` (9 December 2026); the saved town records are still read (`src/town/town-store.js`).

Claude, 5 November 2026, from Kyle: a mix of city building, theme park tycoon and
board game property, wrapped around the action we already have. "You earn credits
and you can build clean water, sanitation, protective fencing." "Zoom out and see
maps of your territories." "Receive reports of when something needs attending to,
hop in your car, hop in your truck, your monster truck, gather your supporting
vehicles, go out on your mission, dispatch others to fix things." "The stories and
the little missions don't have to be limited to attacking."

And the rule over everything else here, from Kyle the same day: "This is not a game
for instant gratification." "This is something Gratian and I are going to work on
for years and build for years." Once you are in it, it "shouldn't be over in" the
time a "mid-length YouTube video takes to complete." "We're going to bring
verisimilitude into it as well where we can." "Make sure that we are not limiting
the expansion of the story in our ability to build things."

Kyle's other answers: the town **stops when the game is closed**; damage is **real
but always recoverable**; Codex builds at once and Kyle reads afterwards, with the
game switched off for players until it is finished.

The story is `docs/story/the-long-dry.md`. Sections 1 to 9 here are for Kyle and
Gratian: what you see and do. Sections 10 to 16 are for the builders. Claude decided
all of it, and Kyle can overrule anything.

The top rule stays: smooth play, and one line on the screen that always says what to
do next. A child must be able to start it without help. Long does not mean confusing.
**Depth opens over time**: the first year asks little of you and the twentieth asks a
lot, and the real numbers are always there when you look closer.

## 1. What it is, in one breath

Press **THE TOWN** in the Scrapdome Yard. The camera rises over the Dome, and on the
dirt around it are twelve people with nothing. Over years, one road, one well, one
hard winter and one terrible first fire at a time, you and they build a place. Children
go to Miss Quill's school and grow up to run your treatment plant. The first people
who came get old, and their names are in the town's book. You lay every pipe. You
haul the steel yourself when the job is behind. And when the report comes in, you get
in the fire truck you paid for and drive down the road your people built, to save the
building they spent a season on. **The town you build is the world you drive in**, and
it should take you years to build it.

## 2. How long it takes

**The building of it is the game, and how you build is in `docs/MACHINES.md`.** That page
wins over this one: no button makes a thing, you do each job first, and then you can teach
someone and hand it over. Read it before anything else here.

There is no finishing it. It should take a long time because there is so much to do, and
never because you are waiting. These are roughly how far along you should be, tested by the
game's test players:

| Where you are | Hours of play | People |
| --- | --- | --- |
| A road, a well, shacks, your first machine, through the first winter | 3 to 6 | 30 |
| The heart of the town stands: a square, a Town Hall, the first fire behind you | 10 to 15 (the first or second game year) | 100 |
| Neighbours met, clean water from a plant you built, a real works | about 40 | 500 |
| Your apprentices running most of it, deeds and territory | about 80 | 1,500 |
| Mrs Vane's contest at its height, tunnels through the Ridge | about 130 | 3,000 |
| The sea comes back | 200 to 300 | 6,000 or more |
| After that | For as long as you like | No limit |

**Nothing makes you wait around.** A small building goes up in a minute or two, and a big
one in a few minutes to half an hour, faster if you are in the cab. Things that grow, set or
cook take minutes while you do something else. You can run the clock fast, you can stop it to
think, and a job you have handed over carries on without you.

**The calendar** is there for seasons and for people growing up: a year is about 4 and a half
hours at normal speed, and just over an hour at the fastest. It goes more slowly while you are
in a machine or on a mission. Chapters open from what you have done, never from a date.

## 3. Real where it can be

Real numbers from the real world, showing when you look closer and never in your way.
Anything a child learns here is true, and Brian can teach it in the Lab. **Real materials,
machines and physics, no paperwork:** no permits or approvals, ever. If something real is not
fun, it is left out or a machine does it.

- **Water is measured in litres.** A person needs 15 litres a day to get by and 50 to
  live well (the real standard aid workers use). A tap runs about 7 litres a minute, so
  a queue is real.
- **Finding water is real.** Ground water lies at different depths in different places.
  You dig test pits. A hand-dug well gives so much a day, can run dry in a drought, and
  is brown.
- **Pipes are real, and you lay them.** Water runs downhill and needs pushing uphill. A
  water tower is there because height is pressure: a 12 metre tower gives about 1.2 bar,
  so a tap higher than the tank gets nothing. A thin pipe loses pressure over distance.
  Sewers need a downhill slope.
- **Clean water is made in real stages:** settling tanks, a sand filter, then boiling or
  chlorine. You can test it and watch the number change.
- **Sanitation is real.** A latrine belongs at least 30 metres from a well and downhill
  of it. One for every 20 people. The pit fills in about two years and then needs dealing
  with. Reed beds really do clean sewage. Get it wrong and people get ill, and the map
  shows you why.
- **Food is calories.** 2,100 a day each. Hens lay about an egg a day, goats give about
  three litres of milk, and greenhouses have growing seasons and drink water.
- **Things are made from things.** Salvage comes from the Boneyard, gets sorted, gets
  melted at the forge, becomes steel and pipe. Timber is scarce. Brick needs clay and a
  kiln. A truck carries what a truck can carry and burns fuel doing it.
- **People are people.** They have ages, families, skills and a history. Children go to
  school and grow up. Skills take years. People get old, and in time they pass on, and
  that goes in the book.
- **Fire is real.** It needs fuel and air and goes with the wind. A fire truck holds about
  3,000 litres and empties in three minutes. A hydrant only gives what your pipes can
  bring it, so the fire at the far end of town is the dangerous one.
- **Money is real.** A proper Ledger: money in and out each month, what you own and what
  you owe, loans with interest. The Vultures will explain it, and they will enjoy it.
- **Seasons are real.** Dust in spring, heat in summer when everyone drinks more, harvest,
  and cold nights when a tent will not do.

## 4. Three zooms

Roll the mouse wheel and the camera pulls straight back.

| Zoom | You see | What you do here |
| --- | --- | --- |
| **The Town** | Your streets, up close: people walking, lamps at night, smoke, roofs, sites going up. A press of a key shows pipes and wires under the ground | Build. Click anything to see how it is doing |
| **The Scablands** | The same world from high up: your town around the Dome, the ring road, Tin Town, the Boneyard, Dot's Diner, the Ridge. Real trucks crawling along real roads | See who needs what. Send people. Protect your neighbours |
| **The Wasteland** | A hand-drawn map: the Scablands in the middle, the eight warlords' old territories around it, each with its deeds, and the flags of who holds them. Dark where nobody has been | Buy land, hold sets, watch Mrs Vane's white flags spread |

The Ledger and the Reports panel stay on the screen at every zoom. The map has room for
more: land beyond the Ridge and new regions can be added at any time without changing
anything already built.

## 5. The town, and how it grows

**The start.** Twelve people, some canvas, a grant of 1,500 scrap from Hollis and a share of
the camp's water, carried in buckets until you do better. Each of the twelve has a name,
and the town remembers them as its founders.

**Building.** You place it, city-builder style, on the real map, and it goes up in scaffolding
in front of you, once what it needs is there. Long things like roads and pipes use the route
tool (`docs/MACHINES.md` section 3). Everything needs its ingredients, and every stage is
something you do, or something you have taught someone to do (`docs/MACHINES.md` sections 2 and
4). You choose what goes first. You paint ground for homes and shops and people build there
themselves, improving them over time: tent, shack, tall tin stack, stacked shipping containers,
then proper brick.

**Money and goods.** The town has its own money, **the till**, and your scrap stays yours,
so bills can never eat what you saved for a flamethrower. If the till is short, one press
puts your own scrap in. Taking money back out costs a levy: half stays with the town ("It's
spoken for," says Hollis). Goods are separate: salvage, tin, steel, timber, brick, pipe,
canvas, glass, fuel and food sit in stockpiles and warehouses, can be made, bought, traded
or stolen, and their prices move with how much there is.

**Needs.** Each home shows its needs as dots, and any red dot has a **Why?** button that says
what is wrong in one plain sentence and shows you on the map. In the order people feel
them: water, food, shelter from the weather, sanitation, safety, work, health, learning,
and fun. A town can be doing well and still have one street where it is all going wrong.

**Fun.** Over the years, a tavern, a drive-in, a bumper ring made of wrecks, a big wheel made
from truck axles, a mud pit and a roller coaster nobody should trust. Each sells tickets,
at a price you choose in plain words (Cheap, Fair or Dear), and you can watch the queue change.

**The Water Road feeds the town.** The camp only gets as much water as the road brings in,
so every warlord you beat means more water and a new thing you can build:

| Beat | The town gets |
| --- | --- |
| Sawtooth Sal | The pipe is patched: more water. Timber, and wood fences and walls |
| The Dustmonger | Fuel, so pumps and generators can run |
| Mother Mirage | The valve: more water. The Trading Post |
| Gearhead Gunn | Guard Posts and Searchlights |
| Kettle Kingpin | The boiler. With steel from the forge, the Treatment Plant |
| The Twin Vultures | The water truck: more water. The Motor Pool |
| The Tollkeeper | The tanker: more water. Deeds and the Bank |
| Baron Blackiron | The Cistern: a great deal more water |
| Magnus | The Scrapyard's big crane |

These read your save as it stands, so anything you have already beaten counts the moment you
open the town. Lighting Tin Town's forge (the Everburn) opens steel. Nothing here ever makes a
race or a fight harder or easier.

**The Town's Book.** The town writes its own history as you play: who came, what burned, who
was born, the year of the drought, the day the first tap ran clean. You can read it from the
first page at any time, and years from now that is the part that will matter. Each year ends
with one page. The founders' names are on the first.

**Time.** Pause, normal, fast and very fast. It only runs while you are playing. Out on a
mission it keeps going, more slowly, and your radio tells you about anything serious. It stops
when you close the game.

## 6. Reports: the town tells you what it needs

A panel down the side of the screen, newest and worst first. Each one has who, what, and where
(click to fly there), and up to three buttons.

> **FIRE at Moss's garage.** Odessa says it will reach the fuel depot.
> **[GO YOURSELF]** Fire truck, from the Motor Pool
> **[SEND SOMEONE]** Cinder and the second engine. Likely. Back in a day.
> **[LEAVE IT]** It will probably burn down, and the fuel depot with it.

- **Go yourself:** pick your vehicle (the right one is already picked) and up to two support
  vehicles from the Motor Pool, and you are driving in a few seconds. Any car, truck or monster
  truck you own that suits the job can be taken.
- **Send someone:** pick a crew member. The card tells you the chance in words and numbers, how
  long it takes, and why (Cinder is good at fire). They go, the map shows them going, and they
  report back with what happened. They can come back bruised and with the job still open.
- **Leave it:** always a choice, and it says exactly what will happen.

Not everything is bad news. Traders offer deals, children send drawings, and the Vultures point
out that you have been paying for the same fence twice. A dust storm blows through and Dune
gets stuck in a plane for a day and writes about it.

**What goes wrong is real, and always fixable.** A fire can burn a building to a black frame: you
rebuild it, and it costs what it costs. Raiders can steal a truck: chase it down, or find another.
A rival can take a deed: bid for it, or go and take it back. People can leave: they come back when
things are better. There is no game over.

## 7. Missions

Every job is one screen line, one marker on the map and one arrow on the compass. No racing clock.
Fail, and it restarts from its last step with one press. All of them can be done on Easy by a child:
at least 8 times in 10 at a child's pace, proved by the game's test drivers before any of it goes
live. They use the job engine the Everburn uses, driving through the real town and the real Scablands.

| Job | The goal | Vehicle |
| --- | --- | --- |
| **Building work** | Everything in `docs/MACHINES.md`: trenching, digging, hauling, pouring, boring. Do it, or teach it and hand it over | Machines |
| **Defend the works** | Radar or a scout says they are heading for a wellhead. Go and meet them | Your cars, plus support |
| **Salvage haul** | Drive out to the Boneyard, load what the gang has cut, bring it home without shedding it. Your very first job | Flatbed |
| **Fire call** | Drive up, hold H to spray, refill at any tap or hydrant, hit the worst of it first. It spreads with the wind | Fire truck |
| **Fire on the Ridge** | Scoop, fly, pour | Kestrel One |
| **Food run** | Carry sacks, don't spill them, and bring back what they trade you | Supply truck |
| **Water run** | Drive a heavy, sloshing tanker out, then hold still while it fills their tank | Water tanker |
| **Steel run** | A site is stopped for want of steel. Go and get it from Tin Town | Flatbed |
| **Pipe patch** | Park, get out, wrench three joints while Rats come at you | Any, on foot |
| **Fence run** | Drop fence at four stops around an outpost, so it is safer from then on | Supply truck or dozer |
| **Tow job** | Hook a dead van and bring it home, slowly, while everyone overtakes you | Tow rig |
| **Road clear** | Push and crush wrecks off the road. The Titan launches off them as always | Dozer or Titan |
| **Ambulance** | Pick people up and take them home without shaking them about | Ambulance |
| **Rescue** | Reach people stranded in a dust storm | Anything with seats |
| **Fuel escort** | Keep raiders off a slow fuel truck. If they stop it and steal it, the job turns into a chase | Your car, plus support |
| **Truck raid** | The other side of the same fight: stop a rival's truck and take the load | Your car, plus support |
| **Hold the outpost** | They are coming: stand by the people you promised to protect | Your car |
| **Free Water Day** | Park your tanker by Mrs Vane's kiosk and don't get shoved away | Water tanker |
| **Scout** | Go somewhere nobody has been and uncover it | Anything, or Kestrel One |
| **School bus** | Take forty fans to the Bowl in the Bully without losing any. They are very noisy | The Bully |

More kinds can be added at any time: a job is data on the engine.

Your old modes count too: a report can send you to win a **Fuel Run** for the fuel depot, a **Convoy
Raid** against Mrs Vane's tanker, a **warlord rematch** to win back a territory or **Last Car Rolling**
at the Dome to sell tickets. The whole game feeds the town.

**Choices stick.** Every community remembers what you did, for years. Friends trade better and send
help. People who fear you pay up and hate you. Neither is wrong, and the game never tells you which to
be.

**New gear for jobs that aren't fights.** A water cannon (on the fire truck, later in the Armory: pushes
cars around and puts out fires), a dozer blade and a tow hook. They follow the arsenal's rules: you can
see them coming, you can get away from them, and they never take your car away from you for long.

## 8. Territory and deeds

On the Wasteland map, every one of the eight old territories has **three deeds**: a stretch of road
(tolls), a works (Sal's sawmill, the Dustmonger's pumps and so on) and an outpost (people who pay you to
look after them and send you trade). When a territory's warlord is beaten, its deeds can be bought from
the Tollkeeper.

- **A set.** Hold all three deeds in a territory and it flies your flag: double the income, and its
  special perk.
- **Rent both ways.** Your trucks pay tolls on other people's roads. Theirs pay on yours.
- **Bidding.** Mrs Vane buys deeds too. A report tells you she has bid, with a button to beat her price
  before the deal closes.
- **Holding on.** A deed with nobody looking after it gets raided, and reports come in. Build it a fence
  or a post, or go and sort it out. Ignore it for long enough and someone else's flag goes up. Then buy it
  back, or win it back: a Mad Max Duel on that road or a rematch against that warlord does exactly that.

Beyond the deeds, **sending crew out** is how the map opens up. Unexplored land is dark. Send Dune, Wren
or anyone out for a few days and they come back with what they found and a short funny log of how it went.
("Day 2. Found an airliner. Ate a lizard. Regret the lizard.")

## 9. The town and everything else

- **Drive through it.** Press DRIVE and you are at your own gate in your own car. Your town is solid. The
  people get out of the way. Every story job in the Scablands runs past the buildings you made.
- **The Dome is in the middle of it.** Winning at the Scrapdome sells tickets, and the till takes the money.
  Its gate is a real place: drive up to it and go in.
- **Cars.** Your Workshop can build the Wasteland's own cars, slowly, from parts: the Rattler, the Scarab,
  the Longhaul and the Bully. The Paint Shop sells new paint jobs for anything you own.
- **The helicopter.** Section 6 of the story: once you build a Helipad, Kestrel One comes over the wall.
- **The Lab.** Brian can teach what the town is doing, for real: why a tower gives pressure, how sand cleans
  water, why the latrine goes downhill. Kept for later cards.
- **The animals.** Goats, chickens and a scruffy camp dog in your town; lizards and vultures in the Scablands.

**What this does not do.** No second player at the same time. No waiting on timers and no coming back tomorrow.
No game over. Nothing in the town changes race rules, ranks, weapon balance or any released course. The yard
keeps its old pages and gets one new button, and the front door stays as it is. No phone or small-screen layouts.
No more of The Deep than finishing what is there.

---

### Workshop cars

The `wasteland-cars` switch is `dev`. The plans open from the town toolbar. Each finished Workshop has one assembly bay. A ruined Workshop pauses its order. Work advances only with the town simulation; it does not advance while the game is closed.

| Car | Parts / steel, kg | Assembly at normal town speed | Character |
| --- | --- | --- | --- |
| Rattler | 400 / 700 | 6 minutes | Light hot rod, loud engine |
| Longhaul | 2,500 / 6,500 | 15 minutes | Heavy six-wheel recovery truck |
| Scarab | 350 / 500 | 8 minutes | Light buggy for rough ground |
| Bully | 2,000 / 4,500 | 12 minutes | Slow bus with a plough |

These costs, times and handling values are fictional game tuning. `src/vehicles/content/workshop-cars.js` owns them. An order stores its recipe and remaining work so later tuning cannot change a build already started. Missing ingredients pause assembly; the Workshop can use the existing `sort-salvage` recipe on hauled salvage to recover parts and steel.

The optional `town.workshop` version 1 stores orders and completion receipts. Old towns gain no field until an order starts. Unreadable orders and future versions stay intact and do not run. Taking a completed car first saves the town, then grants the car to a mayor through the existing `profile.unlockedCars` list. Failed profile writes can be retried without spending the parts again. Visitors cannot collect cars.

The four IDs remain known when the switch is off, preserving ownership, upgrades and six-box medal sheets. They appear only for owners with the switch on. They have no garage price and add nothing to the Jesko requirements or existing computer and helicopter job pools. They are player cars: a matching rival uses Banshee for Rattler, Dusthawk for Scarab, and Titan for either truck. Longhaul needs the centre of narrow passages such as the Summit Gallery. The shipped GLBs supply their bodies and moving wheels; the normal damage, paint, weapon sockets and fitted armour kits apply. The Scarab has a weapon bridge on its open cage. Starting an order uses `interface.go`; collection uses `interface.bonus`.

## 10. Builders: no ceilings

This game will be added to for years. Every rule here protects that. A card that needs to break one stops and
asks.

- **No fixed limits in code.** No maximum people, buildings, roads or years. Performance targets, not caps: a sim
  day under 30 ms with 10,000 people and 5,000 buildings, tested. The view uses distance and sampling so it holds
  at any size.
- **The world is regions of sparse chunks.** A region is data: id, ground function, reserved shapes. 16 by 16
  chunks of 8 m cells, made when first used. The Scablands is the first region. You can build anywhere not
  reserved, including beyond the ring road. Land beyond the Ridge is one more region later. Nothing assumes one map.
- **Everything is content, in data.** Buildings, goods, recipes, jobs, step kinds, events, neighbours, chapters,
  report text, deeds, weapons and vehicles live in tables under `src/town/content/`, one file a family, read through
  registries. Adding a building is a table row, an art node and a test row. Code never names one building unless it
  is a rule of the world.
- **The story is a graph with no last node.** A chapter has conditions read from the town and what it opens. New
  stories are new files. The Sea Works ends an era, not the game; the code has no "game finished" state.
- **A save from Year 1 of the first build always loads in the last build.** The town's version number and a migration
  list kept forever, with a fixture from each version tested on every merge that touches saves. New features default
  sensibly on old towns; nothing is ever dropped because it is unknown. See section 13.
- **The chronicle keeps everything** in compact form, with no limit: the Town's Book is a real record, and so are
  people's histories.

## 11. Builders: how it works

These are settled. A card's own open question goes on the card in writing first.

- **Pure sim, no graphics.** Everything in `src/town/` except `view/` and `ui/` steps from seed and commands with no
  DOM and no Three.js. All randomness from `src/rng.js`, its state kept in the town. `stepTown(town, commands)` runs one
  tick. One tick is one game hour. A day is 24 ticks, a month 30 days, a year 12 months. At normal speed a day takes 45
  seconds; speeds are 0, 1, 2 and 4. The view turns real time into whole ticks. Slow systems run by the day or month from
  the same loop. A test fingerprints a scripted town after a set number of ticks.
- **Commands are the only way in.** The UI and mission results send plain data commands. The view and HUD only read. A
  refused command returns a sentence for a child, and that is what the screen shows.
- **Systems register.** `registerTownSystem(name, order, everyTicks, fn)`, each in its own file, with `src/town/index.js`
  one import line each, so cards do not fight over one file.
- **Ground and earthworks.** `docs/MACHINES.md` section 10: `heightAt(x, z)` = the region's natural height + the edit layer,
  read by rendering, physics, pipes and sewers alike. Building on a slope needs levelling, which is real work. The Dome's oval,
  the gate and story places are reserved.
- **Ground water.** A seeded depth and yield field per region, shallower along old creek lines, known only where someone
  has dug a test pit. Wells draw it down and droughts lower it.
- **Water network.** Three pipe sizes, laid by routes (`docs/MACHINES.md` section 3), on their own underground layer. A connected
  network has sources (wells, pumps, towers, the Water Road tap). TOWN-PIPES first tries the real EPANET engine through `epanet-js`
  (`docs/MACHINES.md` section 12). If that does not qualify: each cell's pressure in metres of head = the source's height (ground + tower)
  - the ground at that cell - friction by distance, flow and pipe size, solved by walking outward from the sources when the network or
  demand changes. Taps and hydrants deliver what pressure and pipe allow. Sewers are the same in reverse and need a fall. Water
  quality travels with the water. Wires carry kW, with generation against demand. Overlays show all of it.
- **Construction.** A plan makes a work order with stages, ingredients and amounts (`docs/MACHINES.md` section 8), with the site showing
  `scaffold-N` until finished. Short of something: it stops and raises a report with a job. Section 14's worker hours are a starting
  point for light work; TOWN-PACE keeps small buildings to a minute or two and big ones to under half an hour.
- **Goods and hauling.** Stockpiles and warehouses by cell. Recipes run in buildings with workers. Handcarts and trucks are
  agents on the road graph, with capacity in kg, speed by road class and vehicle, fuel used. They are real in the sim, and the
  view draws them. Prices move with stock.
- **People.** Everyone is an individual record: id, name, born, family, home, job, skills, health, mood, a short history. Updated
  once a day, not per tick. Walkers on screen are a sample, view-only, with their own seeded stream.
- **The till** is `town.till`. It only meets `profile.wasteland.scrap` through `tillIn` and `tillOut`, the only town commands that
  write outside the town. `tillOut` gives half to the wallet. Mission pay still goes to the wallet through existing settlement, and a
  mission's effect on the town is a separate `missionResult`.
- **The Ledger is double entry.** Every money move has two sides in named accounts, monthly and yearly, so it always balances, with
  loans, interest and what buildings are worth. A test proves it balances after 30 years.
- **Links are read-only.** The town reads warlords beaten, Everburn progress, rank, crew and owned cars from the profile
  as `water-save.js` does, and never writes.
- **Jobs.** Town missions are job data on the existing engine and `world-job` mode. New step kinds, each its own file in
  `src/world/jobs/steps/`: `douse`, `haul` (load, carry with shed risk, unload), `tow`, `repair`, `fence`, `clear`, `hold`. A job may set
  `side: 'defend' | 'attack'`, so one road fight can run both ways. Each job is a row of `src/town/content/jobs.js` (who asks, the mission card's
  words, the vehicle, the numbers, what the town gets), built into steps by `src/world/jobs/town-jobs.js`; a new job of a kind already there is one
  more row. None of the five kinds has a clock or can be lost: a hook that lets go is hooked on again, a gauge waits while you are out of the ring,
  a joint keeps the turns it has. Road Rats at a job (`src/world/jobs/town-rats.js`) stop the work while one stands within 30 m, and go when they are
  knocked down or after they give up, so waiting always works. A step's `result` is kept by its id and becomes the one `missionResult`.
- **Your town in the world.** `src/town/town-world.js` turns town data into solids and instance lists, read once at the start of a job,
  so a replay is repeatable from seed, inputs and that layout. Walkers step aside and are never hit.
- **During a mission** the app ticks the town at one tick every 10 real seconds outside race state, and passes serious reports to the
  radio at most once a minute. Nothing in race state reads the town. Results go back as one `missionResult`, settled once per run id.
- **Support vehicles** are computer drivers on the player's team through `combat-teams.js` and the arena pilot. Work vehicles are drivable
  but are not garage cars: `src/vehicles/work-vehicles.js` gives them to the arena's player setup without adding them to `CARS`, so no menu,
  medal, computer field or existing test changes.
- **Dispatch.** Chance = 0.5 + crew skill for that kind of job (0 to 0.3) + vehicle (0 to 0.15) + standing with the place (-0.1 to 0.1) -
  job difficulty (0 to 0.5), clamped to .1 to .95, shown in words (Risky, Even, Likely, Sure thing) and as a number. Failure means bruised
  (unavailable for a few days), and the job is still open.
- **Switch.** `wasteland-town`, dev until finished. Off means no button and nothing loads: `src/town/` by dynamic import.
- **Art.** `public/assets/models/wasteland/town/<family>.glb`; contract on the TOWN-ART cards: an 8 m cell, the footprint in cells, the
  origin at the footprint's middle, the front facing -Z (the road side), `<id>:<part>` children and `<id>:lamp` parts lit at night. Which piece
  stands for what is `src/town/view/town-art-table.js`; where each stands is `town-art-plan.js`, worked out from the town's records alone
  (states, fires, plot tiers, the book's dead), with street things scattered by each road cell's own seeded stream and more as a street gets
  older; `town-art.js` draws it. Each family file loads once, each piece is merged per material at three levels (near, mid, and a far level of
  one coloured draw), and the town is one instanced mesh per piece, material and level, cut to what the camera can see, so draws follow the
  kinds of thing in view and not the town's size. Homes never repeat the same model side by side or back to back. Frame check once a big town
  can be reached, at Year 3 and at the test town of 10,000.
- **Sound.** Every new event names a cue, reusing banks first: `town.place`, `town.ready`, `town.report`, `town.ledger`, `town.fire`, `town.bell`,
  `town.crowd`. No voice files in the first slices.

## 12. The screen

Same style as the yard: dark panel, stencil heads, yard colours. Laptop only, mouse and keyboard (the Lab's rule). Never covers the middle of
the map.

- **Top bar:** town name, date and season, TILL, PEOPLE, mood face with number, water in and out, power in and out; pause, 1, 2, 3 (Space and
  number keys); THE YARD (leaves).
- **Under the top bar, the whole width: NEXT.** One line, always right, with an arrow to where on the map. When nothing is urgent it says what is
  under way ("Shacks going up, 3 of 8. Short of tin.") and what you might plan.
- **Left: build menu.** Picture tabs: Roads, Pipes and Wires, Homes and Shops, Water, Clean, Food, Goods, Power, Safety, Services, Fun. Each entry has
  a picture, what it needs, what it does in six words. Locked ones are shown greyed, with what opens them ("Beat Gunn").
- **Right: Reports.** **Bottom left:** overlays (Water, Pressure, Clean, Food, Goods, Safety, Fire, Mood, Reach, Underground). **Bottom right:** DRIVE, MAP,
  LEDGER, CREW, THE BOOK.
- **Placing:** ghost in place, green or red by cell, a refusal says why, drag for roads, pipes, zones and walls, R rotates, right click or Esc cancels.
- **Clicking a person or building:** a card beside it, with name, what they think in one sentence, the need dots, Why? buttons. On a building: running or why
  not, jobs, stock, real numbers under MORE, upgrade, demolish, price. On a person: age, family, job, skills and their history.
- **Camera:** WASD or arrows or edge-of-screen to move; wheel to zoom, continuously from the street to the Scablands; Q and E to turn. The Wasteland map opens
  past the far end of the zoom.
- **Teaching:** no bare sliders (the Lab's standard). The first time a system matters, Odessa or Hollis says what it is and why, with the thing lit on the map.
  Every word is explained the first time. Real numbers are explained where they appear.

## 13. Builders: a save that lasts for years

Kyle's town may be years old. On 28 October a full disk let Chrome clear careers, so this one is taken seriously.

- **Its own store.** Each town is an IndexedDB record, as `career-archives.js` does for ghosts, with a pointer key in `CAREER_KEYS`, so that `createCompleteCareerExport`
  and import include it. Target under 5 MB at Year 30, tested by the soak run. The career stays small and unaffected.
- **Town ids and mayors.** Each player has a town of their own (Kyle, 5 November 2026), and its id and seed include the player's id. `mayors` holds the owner. Links (warlords beaten) read
  whoever is playing. A player can **visit** another player's town on this laptop: look-only, and the visited town never advances or saves (TOWN-VISITS).
- **Rolling copies.** Saved on leaving, each game month and before each mission. It keeps the last 3 saves and one copy from the start of each real week for 8 weeks,
  all in the same store.
- **A file on the disk.** A BACK UP button, and a monthly reminder from the Vultures, write the town to a file the player chooses (File System Access API where the browser
  has it, keeping the permission so later backups are one press; a normal download otherwise). Restore from the same screen. Reminds, never nags, and never blocks play.
- **QA** is memory-only as always. A corrupt town never harms the career: it reads as damaged, offers the newest good copy and says so plainly.
- **One independent save review, and the save checker** (rule 6).

## 14. Numbers to start from (one review; TOWN-PACE tunes them)

Real where a real number exists. Money in scrap, per month. **Water Road limit** on water drawn: 10,000 litres a day + 12,000 per warlord beaten + 200,000 with the Baron.

| Building | Size | Materials (kg) | Worker hours | Upkeep | Staff | Gives | Opens with |
| --- | --- | --- | --- | --- | --- | --- | --- |
| road, dirt / plank / paved (a cell) | | - / timber 100 / brick 600 | 10 / 20 / 60 | | | Speed | start, Sal, kiln |
| pipe, 50 / 100 / 200 mm (a cell) | | 15 / 40 / 120 | 6 / 10 / 18 | | | Water | start, forge, forge |
| `hand-well` | 1x1 | timber 40 | 40 per metre deep | 0 | 0 | About 1,000 L a day, brown | start |
| `standpipe` | 1x1 | pipe 30 | 16 | 2 | 0 | 7.5 L a minute; 250 people | start |
| `water-tower` | 2x2 | steel 800, timber 400 | 600 | 5 | 0 | 20,000 L, 12 m of head | Sal |
| `pump-house` | 2x2 | steel 600, brick 2,000 | 800 | 20 | 2 | 40,000 L a day; 3 kW | Dustmonger |
| `treatment-plant` | 4x3 | steel 12,000, brick 20,000, pipe 3,000 | 20,000 | 200 | 12 | 200,000 L a day clean; 15 kW | Kettle and forge lit |
| `reservoir` | 4x4 | clay 5,000, sand 2,000 | 4,000 | 5 | 0 | 2,000,000 L; helicopter scoop | Treatment Plant |
| `latrine` | 1x1 | timber 60, tin 30 | 30 | 2 | 0 | 20 people; fills in 2 years | start |
| `bathhouse` | 2x2 | tin 400, timber 300 | 300 | 15 | 1 | 100 people; mood | 25 people |
| `reed-bed` | 3x3 | gravel 20,000, pipe 300 | 1,500 | 10 | 1 | Cleans waste of 200 | Sal |
| `trash-sorter` | 3x2 | steel 800, tin 400 | 800 | 15 | 3 | Salvage from rubbish | 50 people |
| `soup-kitchen` | 2x1 | tin 200, timber 120 | 120 | 10 | 2 | Cooks for 40; uses 400 L | Year 1 |
| `chicken-run` | 1x1 | timber 50, wire 10 | 24 | 2 | 0 | 12 hens: about 12 eggs a day | Year 1 |
| `goat-pen` | 2x2 | timber 200 | 100 | 6 | 1 | 8 goats: about 24 L milk a day | Old Tam |
| `greenhouse` | 3x2 | glass 400, timber 300 | 500 | 12 | 3 | Vegetables by season; 500 L a day | Town Hall |
| `salvage-yard` | 3x3 | timber 200, tin 200 | 200 | 10 | 4 | Stores and sorts salvage | start |
| `forge` | 2x2 | brick 3,000, steel 400 | 1,200 | 30 | 3 | Salvage to steel, tin, pipe; burns gas | Everburn job 4 |
| `sawmill` | 3x2 | steel 400, timber 300 | 600 | 15 | 3 | Timber | Sal at peace |
| `kiln` | 2x2 | brick 1,000 | 500 | 15 | 3 | Clay to brick | Town Hall |
| `warehouse` | 3x3 | steel 1,000, tin 600 | 800 | 10 | 2 | Holds 200 tonnes | 100 people |
| `windmill` | 1x1 | steel 200, parts 40 | 120 | 1 | 0 | About 5 kW with wind | Year 2 |
| `generator` | 2x1 | steel 300, parts 100 | 200 | 10 | 1 | 40 kW; about 13 L fuel an hour | Dustmonger |
| `solar-rack` | 2x2 | glass 200, steel 200 | 200 | 2 | 0 | About 8 kW by day | Town Hall |
| `fuel-depot` | 3x2 | steel 2,000, brick 2,000 | 1,000 | 10 | 2 | 50,000 L of fuel | Dustmonger |
| `fence-wood`, `-chain` | a cell | timber 30, wire 30 | 6, 8 | | | Strength 1, 2 | start, Sal |
| `wall-scrap`, `-steel` | a cell | salvage 800, steel 1,200 | 30, 60 | | | Strength 4, 8 | Gunn, forge |
| `watchtower` | 1x1 | timber 400 | 200 | 5 | 2 | Safety within 12; warning | Year 2 |
| `guard-post` | 2x1 | sandbags 2,000, tin 100 | 150 | 15 | 4 | Safety within 8 | Gunn |
| `fire-station` | 3x2 | steel 1,500, brick 3,000 | 3,000 | 40 | 6 | Sends itself within 20 | after the first fire |
| `clinic` | 2x2 | tin 500, timber 500 | 800 | 30 | 3 | Treats 40; needs clean water | 100 people |
| `school` | 3x2 | tin 500, timber 600 | 1,000 | 25 | 3 | 60 children; skills | Miss Quill |
| `town-hall` | 3x3 | brick 8,000, steel 1,000 | 5,000 | 30 | 4 | Mood; second tier of building | 100 people |
| `old-ground` | 3x3 | stone 500 | 100 | 1 | 0 | Where the town's people rest; their names | 50 people |
| `workshop` | 3x2 | steel 1,500 | 1,500 | 25 | 4 | Builds Wasteland cars | Town Hall |
| `motor-pool` | 4x2 | steel 1,500, tin 500 | 1,000 | 15 | 3 | Four work vehicles | Vultures, or Food run |
| `trading-post` | 3x2 | timber 500, tin 300 | 500 | 12 | 3 | Trade roads run | Mirage, or Food run |
| `toll-bank` | 2x2 | steel 2,000, brick 1,000 | 1,500 | 20 | 3 | Deeds, loans | Tollkeeper |
| `radio-mast` | 1x1 | steel 600 | 400 | 5 | 1 | Scout further; warning | Food run |
| `helipad` | 4x4 | steel 3,000, brick 4,000 | 2,500 | 15 | 2 | Kestrel One | Ridge fire |
| `tavern` | 2x2 | timber 800, tin 200 | 500 | 12 | 2 | Fun within 14 | 40 people |
| `wreck-ring` | 3x3 | salvage 4,000 | 1,000 | 15 | 3 | Fun within 16 | 200 people |
| `drive-in` | 4x3 | steel 800, glass 100 | 1,500 | 20 | 3 | Fun within 18 | 300 people |
| `mud-pit` | 4x4 | timber 1,000 | 1,500 | 15 | 3 | Fun; can be driven in | Bowl played |
| `big-wheel` | 3x3 | steel 8,000, parts 400 | 6,000 | 40 | 4 | Fun within 20 | 800 people |
| `scrap-coaster` | 6x4 | steel 30,000 | 30,000 | 100 | 8 | Fun within 26 | 2,000 people |

Other art-card buildings (`compost-heap`, `market-hall`, `paint-shop`, `searchlight`, `gate-scrap`, `fountain`, `statue`, `fun-stall-*`, `scrapyard`) follow this rule until reviewed: about 15 worker hours a square metre of floor, 3 times that with machinery.

**The Sea Works** needs about 2,000,000 worker hours and 400 tonnes of steel across its parts: the work of a generation.

**People.** 2,100 kcal a day, 15 to 50 L of water. Working hours 8 a day. Adults 16 to 65. A school year is real: a child in school for ten years has real skills. **Rent** about 6 to 20 a person a month by home tier; about 8 people's rent keeps one worker's wage. **Arrivals** depend on how the town is spoken of: about 1 + mood/25 a month in Year 1, more later, only while there is water and shelter. **Home tiers** improve when mood holds for months, and step back slowly if it does not.

**Fire.** Real truck: 3,000 L, 1,000 L a minute. A building's fuel by material; wind by season; spreads downwind. About one serious fire a year at first, less with safety.

**Standing** with each community: -100 to 100. Delivery +10, protection +20, raiding them -25, raiding their enemy +5. Above 30, trade pays 20% more. Below -30 they raid you or stop trading. Drifts back slowly.

**Mrs Vane** (from about Year 7, half pace on Easy): buys one deed each few months, sets up kiosks where water is brown. Her buying pauses at 12 deeds until you hold 12. She is built never to win outright, and never to go away.

## 15. Slices

| Slice | What you can do |
| --- | --- |
| **T0 The Dig** | Before any town: a sandbox on the Scablands with the trencher, excavator and dump truck, and the tunnel trial (`docs/MACHINES.md`) |
| **T1 Founding** | The twelve, routes, roads, wells, pipes, sites going up, ingredients and hauling, apprentices, the first winter, the first fire, the Ledger, the Book |
| **T2 Neighbours** | Your town solid in the world, zoom to the Scablands, Dot, Quill, Tam, Imre, Pim, jobs that aren't fights |
| **T3 Territory** | The Wasteland map, deeds, sending crew, scouting and logs, what became of the warlords |
| **T4 Mrs Vane** | Kiosks, bids, Free Water Day, both-sided road fights, water cannon, cars, paints |
| **T5 The Sea** | Helipad, Iron Mule and Ships stories, the Sea Works, the last run. Then whatever comes next |

**Checks in common.** The builder runs the card's own checks and `npm run build`; Claude runs the lane tier and browser scenarios before merging. Memory-only saves. Town sim tests never need a browser. New suites are named `tools/test-town-*.mjs`. Race fingerprints and world signatures of existing courses do not move; if a card needs that, it stops and asks. The Scablands is not yet released, so its ground may change here. No frame timing until a big town can be reached. No new dependency, network request, account or key.

## 16. Files and removed

### Deck Town on the open land (29 November 2026)

`deck-town` remains `dev`. It independently enables the three ships, lighthouse, pilot boat, lockup, collision, climbing and ground pads in the open Scablands. It does not require the retired town screen. `src/world/ships-layout.js` uses the existing Whites plates and ship-to-land conversion, preserves Imre and the old shore, and keeps the Iron Line track supported. With the switch off, existing ground and reservations are unchanged.

`ships-scene.js` fits the approved `ships.glb` to those plates. `node tools/ships-outlines.mjs --write` rebuilds its collision skin after a model or fit change; `tools/test-ships-scene.mjs` checks it against the actual geometry, including deck edges and climb landings. The lighthouse beam runs from scene start. The pilot boat and its solids relocate together when the world ledger contains `ships/pilot-boat-at-gate` (also accepts `pilot-boat-at-gate`). Drawing never writes progress or reads game years. SHIPS-JOBS supplies that mark; this scenery card adds no job or save field.

The review recipe is `node tools/browser-harness.mjs scenario look-deck-town --output-dir .evidence/<date>/ships-scene`, then `python tools/art/deck-town-sheet.py .evidence/<date>/ships-scene`. It uses memory-only saves and retains one sheet under `docs/board/looks/deck-town/`.

Everything new lives in `src/town/` (`content/`, `view/`, `ui/`), `src/world/jobs/`, `tools/test-town-*.mjs`, `tools/scenarios/town-*.mjs`, `tools/blender/town*.py`. Shared files are touched only through the named hook on each card: `src/screen-yard-home.js` and `src/screen-router.js` (one button), `src/feature-flags.js` (one line), `src/career-backup.js` (one key), `src/world/scablands-ground.js` (the grading layer), `src/arena/modes/world-job.js` (work vehicles, town solids, new step views), `src/story/story-radio.js` (town lines).

**Removed:** nothing is replaced in the game. WASTELAND_WORLD section 6's stories are changed by `docs/story/the-long-dry.md` section 7. TOWN-VIEW-ART replaced the town view's coloured boxes with the art families and removed TOWN-ART-BASE's sample model.
