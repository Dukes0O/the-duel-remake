# RADIO-HOLDOUT-HOME: questions, with Claude's picks

Claude (the radio's fight lane), 9 December 2026. Each pick is already in the card's Design, and the build goes on
with it. The director can change any of them.

1. **Hard at Watching.** The card says Watching gives the raid as built, and also that Hard has one wave more than
   Medium. Pick: Hard has two waves even at Watching, as section 8.2's rule reads, so the check that Watching with
   the switch on is the raid as built holds on Easy and Medium.
2. **Which rows of the hold-out table.** Pick: wave k after the first brings the Road Rats' row k for the difficulty,
   counting from 0. Row 1 is about the size of the raid as built, and at War party the last wave is the table's last
   row, the last push with Lug and the ram truck, on every difficulty.
3. **The time between raids.** Pick: the gap is drawn at the moments it is drawn today, from the word at that
   moment. A rise in the word brings the raid after next sooner, and the very next raid more waves, since the waves
   are read when a raid starts. Nothing new is saved.
4. **A raid-out that is seen but comes home without the crates.** Pick: it still raises the word one step. The Rats
   saw him at the nest either way.
5. **The whistle at Home Ground.** Pick: none here. Home Ground's friends are its own people, and the friends who
   ride in are built with RADIO-CALLS, where favours are spent. The friends' crate at Home Ground holds rockets and a
   pie.
6. **Spikes and plates at Home Ground.** A run-over already knocks any raid rider down at once, and riders never
   knock the car. Pick: spikes give only their third there (the hedgehog), and a plate cuts every other knock the car
   takes (its own bombs' splash, a crash) by a quarter each. The car's plate, spikes and crate drawn on the car are a
   card of their own.
7. **Knock-out.** Pick: Home Ground settles it as the sneaks rule does: won only if the last wave has sounded and
   every rider is out, otherwise lost. This also answers, for Home Ground, the question left open on the rule (a
   knock-out with no rider near the heart is a win there, which Home Ground does not use).
8. **The job step.** Pick: `src/world/jobs/steps/holdout.js` waits for RADIO-CALLS, the first hold-out inside a job.
   Here it would have no caller.
9. **The measurement.** The director's targets are for a steady player with the car's weapons and the launcher. At
   Home Ground those are strong (a run-over is a knock-down, and the bomb storm rings the car every 9 s). Pick: the
   measurement uses the game's own numbers for them, as the Design says, and tunes Home Ground's bar by difficulty
   and number of waves, so Raiding and War party both land in the target bands.
10. **Easy at Raiding.** Easy at Raiding is one wave, the raid as built, which this card leaves alone, so no bar can
    tune it. Pick: Easy is measured where its raid has waves, at Hunting (two) and War party (three), and lands 64 and
    60 in 100. Easy at Raiding stays the raid as built.
11. **The fence and the Rats on foot.** With a closed fence only a buggy, Lug or the ram truck got through, and the
    steady player won nearly every raid. Pick: in a raid in waves a Rat on foot climbs a tin panel the way a sneak
    does (3 s, the sneaks' climb cue), and a braced panel still stops him. Bracing keeps its worth, and wave 1 is
    unchanged.
12. **Riders who turn for home.** The rule's Easy riders turn for home at 0.8 of their health, so most of a later
    wave rode off after one bomb. Pick: at Home Ground a later wave fights on until it is knocked down, on every
    difficulty (`HOME_RAID_WAVES.retreat`), and the rule keeps its own shares for other places.
13. **The bar.** Pick: the heart's bar at Home Ground is a table by difficulty and number of waves
    (`HOME_RAID_WAVES.bar`), set by the measurement. Medium lands 38 at Raiding, 46 at Hunting and 41 at War party;
    Hard 20, 18 and 22.
14. **Hard at Watching.** Hard at Watching has two waves and wins about 35 in 100 whatever the bar, because in about a
    third of those raids no rider of the second wave reaches the heart at all. Pick: leave it. Watching is the
    calmest word, and the targets name Raiding and War party.
15. **The card's numbers for the bomb and the crossbow.** The card had the bomb storm landing about 24 m round the car
    and the crossbow homing on a rider. The code says otherwise: each bomb bursts about 41 m out, and the crossbow's
    targeting sees only cars, so at Home Ground its bolt flies straight. Pick: the measurement uses the code's
    numbers, and the card now says so.
16. **Telling the player what a third does.** Pick: the lookout says one line when a third of a kind is taken
    ("That's three pies. You're full of pie, so run!"), as the horn's line is said, and nothing more goes on the
    screen.
17. **The heart's damage.** The card asked for smoke, then a door hanging. Pick: this card draws the smoke over the
    coop and the shed, thicker as the bar falls. A door hanging off the coop and the shed needs their models opened
    up, so it is left for a look card.
