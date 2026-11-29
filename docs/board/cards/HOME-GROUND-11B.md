# HOME-GROUND-11B

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: story, choices, building by hand), Home Ground's step 11B, Act 3's second chapter on his ground:
**Clean Enough to Drink**, the Filter House. Kyle's direction (`docs/HOME_GROUND.md` section 14, item 3: a filter house in
three stages, sand from the old shore, salt from Deck Town, pipe from Mr Penny, and the kiosk closes; Kyle's ruling of 18
November that a story is real decisions with consequences; hands-on machines, no button makes a thing; "keep cooking", 28
November). The old Act 3 page (`docs/story/the-polite-letter.md`, chapter 18 and its table of real numbers) is the source
of the method and the facts; its town scale (a plant, 65 tonnes of sand) is cut to his ground here. Step 11 as built is in
`docs/HOME_GROUND.md` section 16. Behind `home-ground`; it changes the save, so it keeps the lane tier and one independent
review.

## Design, settled by Claude before code

**When it opens.** Every branch of step 11 reaches it, the bottle first:
- At once when Auntie Solder has tested the bottle (`vane/bottle-tested`), with her line from step 11.
- Otherwise at the next sitting after he tore the kiosk down or told his people not to buy. Auntie Solder, at the board:
  "Tearing it down hasn't made your water any cleaner. Come and see me." / "Telling them not to buy is fine. Giving them
  something better to drink is finer. Come and see me."
- Otherwise after three sittings with the kiosk standing. Wren: "Auntie Solder wants to see you. She says bring your
  ears."

**Auntie Solder's plan,** at her bench in Tin Town, read with F and plain enough for a twelve-year-old:
"Three steps, and nothing clever. First, let the mud settle out in a tank. Then run the water slowly down through a metre
of clean sand. Then a pinch of chlorine, so it stays clean in the pipes. It has worked for two hundred years." Then:
"Clean sand comes from the old shore past Ships in the Sand, where the sea washed it for ten thousand years. The Wash is
closer, but its sand is full of mud. Salt for the chlorine, Deck Town has. Pipe, ask Mr Penny."

**The Filter House on his ground,** placed with G like his other builds: 2 by 2 cells, within 8 m of a finished tank, and
built by hand in stages as the tank is (frame, settling tank, sand box, roof), with the cost of a shed plus two crates of
timber. Its four jobs then follow in any order, each a trip or a machine he works himself:

1. **Sand.** The bed is 1 m by 1 m and 1 m deep, about 1.6 tonnes: four bulk bags of 400 kg, loaded and unloaded with the
   flatbed's taps as the Timber Road's crates are, at most two bags a trip because sand is heavy. A hard knock splits a
   bag (the haul load's knock rule): "That's your load all over the road. The sand's not going anywhere. That's rather the
   whole trouble with it." His choice of where:
   - **The old shore** (far, on the Longhaul past Ships in the Sand). The sand is Deck Town's. Captain Imre, on the beach:
     "Deck Town, afternoon watch. Vehicle on the beach. I'm told you want the sand. There are shells in it. Do mind those.
     They're ours." The first bag is free; after it Imre asks a good turn (Deck Town is short of water): bring 200 litres
     from his tank in ten 20-litre cans, or pay four scrap. Clean sand grows its skin in two real days.
   - **The Wash** (close, free). Its sand is muddy. Auntie Solder, when he tips it in: "That'll work, but it's dirty. The
     mud clogs the top, and you'll have to scrape it." It grows its skin in three real days, and every five real days
     after the water runs it clogs: the tap slows to a trickle until he scrapes the top two centimetres off with a shovel
     (hold F at the sand box for five seconds). Real slow sand filters are scraped this way.
2. **Pipe.** The digger's ditch tool (`digDitch`) digs a trench from the tank to the Filter House and on to a tap by his
   huts. Pipe comes from Mr Penny: if he lives with him he lays it himself in a real hour, saying "Pipe is easy. It's the
   hole that's the work, and you've done the hole."; if not, he hands over six 3 m lengths at his pipe store at the Dead
   Mall ("I've written you down as supplies required. Bring them back if you don't use them."), and he lays each length
   with F at the trench.
3. **Salt.** A salt cell beside the Filter House makes chlorine by running electricity through salty water. It wants
   about 7 grams of salt a day for his water, so one 5 kg sack lasts about two years. Captain Imre sells the sack for two
   scrap once he has done Deck Town the good turn (at the shore, or now if he took the Wash's sand): "Twenty kilos would
   be greedy. Five will see you through two years. Nothing to report." He winds the cell's crank once (hold F for ten seconds) to see it
   work: "That smell is chlorine. A pinch keeps the pipes clean. Too much and it tastes like a swimming bath." After that
   one of his people winds it, drawn in their routine.
4. **The skin.** When the sand is in and the pipe joins, water runs. For the first days it comes out "nearly clean": the
   thin living skin on top of the sand is still growing, and that skin is what eats the germs. Auntie Solder, if asked
   why it is slow: "True story. In 1829 a man in London ran a town's river water through sand, and it came out clean.
   People thought the sand was only catching mud. It took years to find out the sand was eating the germs."

**Clean.** When the skin has grown and the salt cell has run, the tap by his huts runs clear (drawn clear, not brown),
the ledger gains `home/water-clean` (which ends step 11's lower order pay), and Wren: "I didn't know water was that
colour." At the next sitting the kiosk is locked and left, very tidy, and his people stop queuing (`home.vane.closed` set to that sitting, ledger `vane/kiosk-closed`; HOME-VANE-LOOK draws it).
Mrs Vane's second letter on the board: "Congratulations on your water. I do so admire people who make things. I shall
have to think of something else. V." It points at The Deeds, a later card. If he tore the kiosk down earlier, the letter
is the same without the kiosk closing.

**Fair for a pre-teen:** no choice here loses him anything he has. The Wash is a real shortcut with a real chore; the
shore is a real trip with a real favour. Muddy water before the skin grows is shown, never punished.

**The save:** the next version adds `filter` (where it stands, its stages, the sand's source and bags in, the pipe laid,
the salt sack, the crank wound, when the skin started, when it was last scraped). Older versions load unchanged after the
verified backup. Clocks count real time including time away, and a backward clock loses nothing, as the tank's do.

**Files:** the Filter House is drawn in a new `src/world/open/looks/home-filter-look.js`, code-drawn and gritty (timber,
tin, a concrete settling tank, wet sand), hooked into `home-ground-look.js`. Do not edit `looks/home-vane-look.js`: the
kiosk's look is HOME-VANE-LOOK's, built at the same time. The kiosk closing is a state the look card draws; this card
sets it and shows it in words.

**Sound cues** to name and register as aliases behind `home-ground` (`docs/HOME_GROUND.md` section 16):
`home.filter.build`, `home.filter.sand`, `home.filter.spill`, `home.filter.pipe`, `home.filter.crank`, `home.filter.scrape`,
`home.filter.clean`, `home.vane.closed`.

## Checks

- `tools/test-home-ground.mjs` by behaviour: each of the three ways in opens the plan; the build's stages; sand by both
  routes with the two-bag trip limit and the split bag; Imre's good turn by water or scrap; the pipe both ways (Mr Penny
  resident or not); the salt and the crank; the skin's real-clock days and the Wash's clog and scrape; `home/water-clean`
  restores full order pay; the kiosk closes and the second letter arrives on both the kiosk-standing and kiosk-torn
  branches; a save from the previous version loads unchanged.
- The lane tier, the rule 23 guards, the suites naming the ledger, the open land's people and `digDitch`,
  `test-p4-audio` with the new cues, and `npm run build`. One independent review of the save and the branches. Claude
  drives every branch.

## Claude answers

**29 November 2026, the choices** (the questions file, commit `bdad762cc`): all approved. The ditch tool cuts inside the
fence only along the Filter House's marked pipe route; the 18 m of pipe is a real limit, and a refused mark says why in
words ("Six lengths of pipe reach 18 metres. Put the Filter House nearer the tank or the huts."); any Wash sand in the bed
makes it a Wash bed, with the slower skin and the scraping; bags and cans stay in the filter record while he travels, and
a hard knock still splits a bag.
