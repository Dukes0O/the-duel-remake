# WALK-SOLIDS-OPEN-LAND

- At e93b05f91, private memory-only Chrome scanned 2,240 tiles of 250 m per scene. Across 92 states (open roam, 51 active mission IDs and Home Ground), 452 distinct car boxes reached walkers.
- The mission IDs were burned-camp/{price-drive,rescue}/convoy, burned-camp/scout/heap/0–1, mall-road-toll/stand/0–3, stranded-hauler/{stopped,escort/truck}, flag-drill, flag-table and the-pocket/wreck-0–16.
- Home Ground supplied mule-cover/0–3, home-raidout-wire, sawpit/{bench,stove,logs,forest/0–383}, and 31 rats-nest- parts. These were pen-wreck-1–9, lean-to-1–5, yard-1–5, buggy-1–6, pen-gate, sump-shack, sump-table, water-cart and drain-wing-{north,south}.
- The forge and Bess shed walls, Dry Pump, and Mall Road toll pole and wrecks already used recorded town outlines. Five authored Grey Camp missions have no runnable route. Runaway’s slept-through-search resolves at dawn without a mission.
- The shared outline tool cut 14,107 cells in 40 groups. The four drill legs and table top are drawn boxes, as are the mule’s sheet and timber posts and the raid wire’s strands and posts. The tallies include Patience’s bonnet, moving shaft, cart and remaining tyres.
- After the change the same 92 scenes returned zero hand boxes to walkers and identical car IDs on every tile sweep. Both browser reports had zero errors or warnings. Full inventories and the fixture recipe are under the card’s 6 December integration evidence.
- All 11 family regressions and five physical probes failed against the original grid. The original registry also lacked the fresh model cuts. Older assertions stayed intact.
- At fcceb4183, 29 of 30 rule 23 suites passed, including the card’s missions, 804 core checks, 306 replay checks, 12 combat replay checks and 65 world-composition checks. The browser startup fix loads the hauler pose after the land initializes.
- The exact fresh cut passed at 79eb20afa after normalizing signed zero. The production build passed. A second mismatch came from six hidden smoke planes per lamp. Marking smoke as walk-through restored all 2,791 original Tin Town bounds.
- At 515b8dba0 the full walking suite passed on production source (199 s), the build passed (2.64 s), and board and repository hygiene passed. All 30 selected suites are green. Existing race fingerprints and world signatures are unchanged.
- **For Claude to review** — Director code review passed, including 291 cell-centre queries across three headings, vehicle checks and removal. The seven affected lamp groups (stored/misread) were mast 2/4, gate 4/5, pump 4/5, store alley 2/4, tower 1/3, west alley 2/3 and west opening 1/3. No game event or cue changed.
- **Removed** — the 452 old boxes from walking queries. Cars retain all their original bounds.
- **For Claude to run** — walk to a mission lookout, the toll gate, the Dry Pump and Home Ground’s sawpit.
