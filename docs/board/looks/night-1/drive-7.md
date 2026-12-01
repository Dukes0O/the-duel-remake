# Drive 7: Night 1 and Night 2 (30 November to 1 December 2026)

Claude opened Night 1 from the Preview as Kyle would ("Start at the story", the board's "Take this note", "Go to this
work"); a Sonnet helper then drove both nights by hand in a visible Chrome with real keys, memory-only, Performance,
on integration at 716daa8a3. Night 1 by all three roads (the Boneyard road to the end; the East Road and the Wash to
within reach of the gate), and Night 2's four answers. Two page reloads at 22:41 were Claude's own merge, not the game.
No console error. Some lumps were lost to the helper's steering script hitting poles; those are not counted below.
Claude checked the START AGAIN routing, the Night 2 flamer and the scout camera himself.

## Fixed since drive 6

Questions and roads look different, and Cinder's answer numbers stay put; Cinder says "about eight kilometres"; the
Girder Bridge has rails and one marker, and R puts the car back on the deck; the Wash costs a lump or two, not all six,
and says "Rough ground. Drive gently."; the lamp callout no longer asks for a dark lamp; tongs at Dot's oven, the pot in
both hands, the brand at the lamp; Dot's brick oven smokes; Clinker stands on the deck; "get out and walk" is prompted.

## Night 1 (card NIGHT-1-FIX-7)

1. **Fault:** START AGAIN on the pause screen still ends the night. `screen-router` sends `world-job-retry` to
   `worldJobAgain`, which leaves the job; the Night 1 retry in `app.restart()` is never reached.
2. **Fault:** with the pot out, "Stop beside the fire for three seconds to relight the pot" shows by a brazier, but the
   rule needs a lump still lit. A hundred seconds beside the Wash brazier did nothing.
3. **Fault:** the car jams in the wreck pile at the Boneyard marker; reversing did nothing until it turned round. R
   (recover) works only on the bridge.
4. **Fault:** the Boneyard road's markers lead 800 m past Dot's diner into the wreck field and back; the ring sits in
   the wrecks.
5. **Fault:** at Dot's (and in Night 2) an asked question disappears and the numbers move up, so a remembered number
   picks a different answer. Cinder's talk keeps them; every talk should.
6. **Balance:** the ember drain is steep and silent on good road: about a lump every five minutes at 85 km/h, every
   minute at 110, every forty seconds at 150. A pre-teen flooring it arrives with no pot and no reason given.
7. **Balance and words:** three lumps lit on arrival counted as "one ember" at the hearth, "so by morning we'll have
   no." (an unfinished sentence), then "0 embers in store, enough for 0 nights". A lit lump and an ember in store are
   different things, and nothing tells the player so.
8. **Dull:** at the gate lamp Auntie says "You've brought company with you", and no Ash Man comes; the lamp lights in
   six seconds and the night ends.
9. **Words:** "CARRY IT IN · STEP 13" (and 20, 23, 31, 34): the job's internal step count. "? New pin" on the board
   (a damaged divider). A separate "?" tag before every question. "Cinder She gave you..." with no separator in
   "What people remember". The pause screen's "Restarting or leaving forfeits unbanked race earnings." The yard still
   says "Read the first note ..., then meet Cinder for Night 1" after Night 1. The minimap label measures to the next
   marker, not the gate. The big map's panel lists the same three ways for every road, does not mark the chosen one,
   and lists "under The Girder Bridge" twice for the Wash.

## Night 2 (card NIGHT-2-FIX-7)

1. **Fault:** the chase is unwinnable on foot: Dace runs about 7 m/s, the player about 4.5, and the "last seen" marker
   stood still while the routes gave no sign of where he was.
2. **Words:** Give it: the town has one ember, gives it, then hears that "two embers" were taken and Dace "put two of
   your embers on our fire". Refuse: Rell answers "four nights of fire" when the player said one ember, one night.
   Take them in: Auntie mentions "the shawl", never shown.
3. **Balance:** Refuse, then "Drive out and run the riders off": one rider wrecked, two got away, and the result says
   the Ash Men took the Walkers' camp. The fight and its result disagree.
4. **Looks:** the scout step's hands hold a rocket launcher while the HUD says HAND FLAMER. The scout cut-scene's
   camera sits inside the car's body. The Walkers stand as specks on the horizon during the gate talk.
5. **Words:** the pause screen says "THE JOURNAL" where START AGAIN belongs; "STRANGERS AT THE GATE · STEP 48".
   Each branch takes two to five minutes against the board's "About fifteen minutes".

## Talk and pages (card STORY-TALK-LOOK-3)

Hollis's note, the wash-camp thought and the night-watch thoughts are plain grey bubbles with no speaker, beside the
riveted tin plate Kyle chose. Cinder's line goes behind the answer buttons once they show. "What people remember" has
two looks: the tin plate the first time, a dark comparison table on a replay.

Not driven: Night 2's "Carry one ember out" and "Stay on the tower"; the Wash and the East Road all the way to the gate
by hand. The helper's pictures (`.evidence/hand-drive/`) were used once and deleted.
