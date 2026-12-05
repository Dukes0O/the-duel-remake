# FIGHT-HOME-RAIDS

## Question for Claude

Which Home Ground opponents should fight on foot in this card, and when do they enter the raid?

At integration `32cce4a1e`, `startHomeRaid` spawns a bike for the test lap and two bikes plus a buggy for a real raid, with extra bikes from Ratchet or Vane. `startHomeRaidOut` also spawns bikes and buggies, including its road chasers. `syncHomeGround` mirrors these rows as weapon targets; the raid rules and the look keep them mounted. `FOOT_BURST` in `parts/home.js` is the player's sprint burst. There is no existing foot opponent, dismount transition or greenhouse attack to move onto the shared rule. `docs/HOME_GROUND.md` sections 8–9 describe foot sneaks in the design, and the as-built raid description lists the mounted roster.

My pick is to keep the test lap, mounted defense and road raids as built, and put the designed greenhouse sneaks on the shared fight rule once their entry is approved. Should the first foot row be a new sneak, an existing bike rider who dismounts, or a named guard somewhere else? If it is a sneak, should a surviving sneak inside at four minutes count toward the existing raid loss and cost? That choice affects whether the player can lose stored eggs or scrap and whether a downed opponent produces vehicle loot.
