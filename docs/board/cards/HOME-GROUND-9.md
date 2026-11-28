# HOME-GROUND-9

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: a road run, a new place drawn from an existing kit, and its fights), Home Ground's step 9, first
half: the Timber Road, driven by Gratian himself. Sending an apprentice is HOME-GROUND-9B. Kyle's ideas of
27 November 2026 (`docs/HOME_GROUND.md` section 11, settled with Kyle), and his direction of 28 November ("keep
cooking"). Behind `home-ground`; it changes the save, so it keeps the lane tier and one independent review.

Reuse before building: the Far Side art kit (`public/assets/models/wasteland/far-side/far-side.glb`: its trees, grass and
wet stone) for the forest, never the Far Side's story or places (`docs/story/the-far-side.md` stays separate); the
helicopter's fade over a long flight for the skip; step 3's flatbed and its load weight; step 4's raiders and step 8's
chase for the road's dangers; step 7's folk and the crew as escort.

## Design, settled by Claude before code

**The Sawpit.** A forest a long way off, reached down the Timber Road from the Scablands' edge, where the woodcutters of
the Sawpit live: three named people (Agnes the sawyer, who does the talking; her two sons, Bram and Tolly), short and
kind, who want food far more than scrap. A small clearing, a saw bench, stacked logs, smoke from a stove, and the
Far Side kit's trees around it. He visits; he cannot live there.

**Setting out.** Once his first level-1 building stands (any coop), Auntie Solder tells him on the board: "Timber's what
you want next, and nothing grows out here. There's a forest down the Timber Road. Take them food, not scrap." The yard
then offers "Take the flatbed down the Timber Road". He loads food at his shed with taps of F (eggs, vegetables, power
food), up to the bed's weight; his crew (Rook and Wren, and Finch or Dace if they live with him) ride escort.

**The road.** He drives the Scablands stretch for real: about two minutes to the edge, then the screen fades out and
fades in at the Sawpit, as the helicopter's long flights do. Coming home the same, the other way. On each Scablands
stretch, one thing happens, chosen by the seeded generator: a clear road; an ambush (two to four raider vehicles); a
washed-out ford he must cross slowly or lose a crate; a stranded trader who pays 10 scrap for a tow; or a toll he can
pay in food or refuse and fight.

**Nobody asks him to choose.** Before an ambush his crew say what they see, in their own voices: many raiders, "That's
too many for us. We could turn round while we still have the load."; few, "We've come this far. Let's clear them out and
keep going." He answers by what he does with the truck. Turning back keeps everything for another day. He can always
fight, even against too many, and may win; if he loses, the raiders take a third of the load and he limps home. After a
fight he has won, Rook says: "Timber first, then see what room's left on the truck for their scrap."

**The trade.** At the Sawpit, F at Agnes trades food for timber: a crate of eggs or vegetables buys one bundle of timber,
a crate of power food buys two. Timber goes into his store as a fifth material. Each trade is one whole sentence from
Agnes in her own voice.

**Fair for a pre-teen:** on Easy, he gets home with timber about seven runs in ten, and an ambush with too many raiders is
winnable about three times in ten.

**The save:** the next version adds `timber` to the store and `timberRuns` (`{done, lost, turned}`). Older versions load
unchanged after the verified backup.

**Sound cues** to name: `home.timber.setout`, `home.timber.crew`, `home.timber.ford`, `home.timber.toll`,
`home.timber.trade`, `home.timber.home`, and an ambience for the Sawpit (birds, a saw, wind in leaves).

## Checks

- `tools/test-home-ground.mjs` by behaviour: offered only after the first building; food loads by tap up to the bed's
  weight; one road event per stretch from the seed; turning back keeps the load; a loss takes a third; trades give one
  bundle per food crate and two per power food crate; timber reaches the store; Easy rates as above, recorded; a save
  from step 8 loads unchanged.
- The lane tier, the rule 23 guards, `node tools/combat-balance.mjs --check`, `test-world-composition` with any new
  signature reviewed (rule: never regenerate world signatures without a reviewed visual difference; the Sawpit is a new
  place, so its first signature is recorded with one picture), and `npm run build`. One independent review of the save.
  Claude drives it by hand.
- `look-home-timber` captures the first Sawpit picture on a memory-only player and checks its yard hook, loaded
  woodcutters and collision solids. It places the truck at the clearing; it does not claim a hand drive.

## Claude answers

**28 November 2026, the five picks** (the questions file, commits `724969ffa`, `2ac525090`): approved, with one change. Crates of 12
eggs, 6 of one vegetable or 3 of one power food, 80 kg each, and timber bundles of 40 kg, yes; but the flatbed's 9,000 kg
would carry over a hundred crates and timber is meant to be the scarce material (section 5), so **a trip carries at most
ten food crates** (the bed's crate rack), whatever the weight allows. The rest approved as written: packed food reserved
and spent on getting home, a toll or loss spending only its crates, leaving cancelling unbanked trades; a signed road to the
north-east edge and a 1.5 s fade to the Sawpit drawn only during the outing, with no Far Side place and no existing
signature changed; the narrow `app.js` hook beside the flatbed's; an outbound retreat home with every crate, a homeward
retreat back to the Sawpit with every crate; losses rounded up to whole crates.
