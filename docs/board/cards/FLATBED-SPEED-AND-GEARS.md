# FLATBED-SPEED-AND-GEARS

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 10 December 2026, watching Day 4: the flatbed truck "is pretty slow. I hope that it doesn't need to be driven
far, otherwise that's boring and we'd need to speed up it's top speed." Speed matters so a haul is not a long boring
drive, and it "could be an exciting drive if we get additional gears to upgrade so we're going into gear 8 or 9 and
getting that thing up to speed", shifting up one gear at a time (no high and low ranges). He also suggested a load that
is not tied down "could slide or bounce off if it takes a jump or corner too fast", and that a load might slow it.

**Settle the design in writing first** (on this card, before code):
- Measure every story drive the flatbed makes (Day 4's hauls and any other job), its distance and the time it takes
  now at the flatbed's top speed. Set a top speed so no haul is a long empty drive, and say the times before and after.
- Gears: how many the flatbed starts with, and how gear upgrades (up to 8 or 9) are earned and fitted, using the
  forge and upgrade systems that exist (Odessa's workshop, RADIO-FORGE-UPGRADES); each gear shifted up one at a time;
  what the driver sees and hears per gear.
- The load: whether a load slows the truck, and whether a loose load can slide or bounce off over a jump or a hard
  corner, with tying down as the player's choice. For a pre-teen player, losing a load must be fair and recoverable,
  never a restart of a long drive.

Then build it. Keep every fun quirk in `docs/board/decisions.md` "Keep these". Replays may move: each changed
signature is a rule 18 item for the Director. Checks: the driving and flatbed suites, the Day 4 suites, the four
guards, the build, and a hand drive of a Day 4 haul before and after.

## Claude answers: the design (Claude, cloud, 11 December 2026, before the code)

**Where the flatbed drives today.** Measured from the jobs' own paths and places, at today's top speed of 80 km/h
(50 mph), as distance over top speed with no time for pulling away. Every one is behind a `dev` switch, so no player
meets the flatbed yet.

| Drive | Distance | Load | Now (80 km/h) | 5 gears (110) | 9 gears (150) |
| --- | --- | --- | --- | --- | --- |
| Day 4, girders out to the Boneyard | 3.4 km | none | 2 min 35 s | 1 min 53 s | 1 min 23 s |
| Day 4, girders home to the forge | 3.6 km | 360 kg | 2 min 42 s | 1 min 57 s | 1 min 26 s |
| Timber Road, each way | 2.4 km | up to 800 kg | 1 min 51 s | 1 min 21 s | 1 min |
| Rats' Nest raid, each way | 3.4 km | 240 kg home | 2 min 33 s | 1 min 52 s | 1 min 22 s |
| Tin Town amends, steel, each way | 3.5 km | up to 4 t | 2 min 49 s | 2 min 3 s | 1 min 30 s |
| Filter House sand, the Wash | 5.3 km | up to 800 kg | 4 min | 2 min 54 s | 2 min 8 s |
| Filter House sand, the shore | 9.9 km | up to 800 kg | 7 min 32 s | 5 min 29 s | 4 min 2 s |
| Tin Town amends, timber, each way | 9.6 km | up to 4 t | 7 min 35 s | 5 min 31 s | 4 min 3 s |
| Iron Mule, old tanks to the Halt | 11.5 km | 6 t | 9 min 24 s | 6 min 47 s | 5 min |
| Collection, the settling tank home | 13.1 km | none counted | 9 min 49 s | 7 min 8 s | 5 min 14 s |
| Iron Mule, steel rods to the Halt | 14.0 km | 300 kg | 10 min 31 s | 7 min 39 s | 5 min 37 s |

The building kits (60 to 140 m), Nell's charge and the loot carts are inside Tin Town or the ground. Pulling away
adds about 13 s now (0 to top, empty, on the road). The Long Shaft is not reachable.

**Top speed and gears.**
- The flatbed starts with 5 gears and a top speed of 110 km/h (68 mph), up from 80. Day 4's haul drops from about
  2 min 40 s each way to about 1 min 55 s with no upgrade, so the story's one flatbed drive is never long.
- Odessa fits one more gear at a time, up to 9. Each fitted gear goes on top of the box and adds 10 km/h:
  6 gears 120, 7 gears 130, 8 gears 140, 9 gears 150 km/h (93 mph). A work truck at 93 mph is comic on purpose.
- First gear stays at 24 km/h (15 mph). The gears between are spaced by a constant ratio, so each gear's top is more
  than 0.57 of the next one's, and the automatic box never hunts between two gears. With 9 gears that is a shift
  about every 16 to 20 km/h near the top: a long run of shifts, which is the excitement Kyle asked for.
- Shifting is the game's own: one gear at a time, by Q and E on Pro (the manual box) and by itself on Casual. The
  engine's power is unchanged, so a taller box takes longer to reach its top (about twice as long with 9 gears),
  which a suite holds under 35 s empty on the road.
- The driver sees the gear number on the HUD's GEAR box (1 to 9 fits its one digit) and hears the existing shift
  sound (`engine.shift`) and the engine's rising note in every gear, so more gears mean more shifts heard.
- The long Home Ground drives (10 to 14 km) are still 4 to 5 minutes with every gear. They are repeated machine
  work, which Kyle's rule says is taught and then sent with an apprentice; shorter routes for them are a card.

**How a gear is earned and fitted.** At Odessa's forge shed in Tin Town, the built place where she repairs armour
for scrap. RADIO-FORGE-UPGRADES (sand tyres and springs, for goodwill) is not built yet and is not needed.
- On an outing in the flatbed, park it in the forge's bay and speak to Odessa. With fewer than 9 gears, she offers
  the next one and says its price in a sentence. Yes pays the scrap and she fits it at once; the truck has the new
  gear for the rest of that outing and every drive after.
- Prices in scrap: the 6th gear 150, the 7th 250, the 8th 400, the 9th 600 (1,400 in all, about what a weapon's
  three upgrades cost). Her rate by Tin Town's word applies as it does for repairs: half price when Sworn, three
  quarters when Friendly, a quarter more when Wary; at Cold she will not work.
- It is saved as a ledger mark, `flatbed-gear-6` to `flatbed-gear-9`, as Bess's plating is: no new save field, no
  version change, and an older save reads as 5 gears. Every place that starts the flatbed (Day 4, the outings, the
  amends, Home Ground raids) reads the marks. Sound cues: `repair.start` and `repair.complete`, as for a repair.
- Behind the switches the forge shed already needs (`story-choices`) and the flatbed outing's (`home-ground`).

**The load.**
- A load already slows the truck: it pulls away more slowly, stops longer and tops out up to 12% lower when full.
  That stays.
- New: a load that is not tied down can slide off. On Day 4's girders, the one story haul, each girder goes on
  untied. Once the last one is on, standing still for 3 more seconds ties them down (the driver's straps, cue
  `world.bellows.load`), and the screen says "The girders are tied down." While the truck waits, the line says "Hold
  still for a moment longer while you tie the girders down." That is the choice: 3 seconds now, or a risk on every
  corner and jump. (Revised while building: the design first said to hold Interact, but Interact held in the cab
  steps the driver out after 0.4 s, so the tie is the wait itself. There is no new button for a child to learn.)
- Untied, a girder slides off when the truck lands from a drop of more than 1 m (about half a second in the air), or
  holds a hard corner for 0.6 s above 40 km/h. A hard corner is measured by the game's own sideways pull (speed times
  turn rate), which runs well above a real truck's: full lock makes about 1.9 at 40 km/h and 3.5 at 75 km/h. The
  limit is 3.0 on Easy, 2.6 on Medium and 2.2 on Hard, so on Medium only a full-lock bend above about 55 km/h slides
  a girder. One girder at a time: at least two seconds between, and one in any one corner, so a bad corner never
  empties the bed. A tied load never slides; a hard knock or rough ground still throws a girder off as it does now.
  A girder put back on after a slide goes on loose, and 3 seconds' standing ties the load again.
- Losing a load is fair and never a restart: a slid girder lies where it fell, on the marker, and stopping beside it
  for 3 seconds puts it back on, exactly as a knocked-off girder does today. The screen says what happened in a plain
  sentence ("The girders were not tied down, and that corner slid one off. Stop beside it to load it again."). The
  player can still give up the missing ones at the forge, as now.
- The other flatbed loads (kits, sand, timber, the amends' steel) keep their own rules in this card; carrying the
  slide rule to them is a card.

**Checks.** A new suite for the gears, prices and the slide rule; `test-town-vehicles`, `test-day-4`,
`test-open-doors`; the four guards; the build. Replays may move only where they drive the flatbed (rule 18 items for
the Director). The hand drive of a Day 4 haul before and after cannot be made in the cloud and goes on the board.
