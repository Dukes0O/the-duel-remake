# DAY-4-POT-FAIR

The short board entry controls current state, ownership, dependencies and locks.

Written by the director on 9 December 2026 from FIRST-CUT-PLAY round 5 (`docs/changes/FIRST-CUT-PLAY.md` on
`lane/DAY-4-RAID-STALLS`). It stops Day 4 on Medium, so it comes first of the Day 4 mends.

## The fault

The ships outing is hardly deliverable on Medium. The pot carries two lumps, and the delivery counts only if both
are alight. At the car's natural 170 to 230 km/h the 7.2 km trip leaves about 70 heat, one bump costs 24, and the first
lump went out 85% of the way even on the road. At the pot's own 65 km/h the trip takes 6.6 minutes, longer than a lump
burns. The ships talk was never reached.

## Settled (director)

The player is a pre-teen; losing is fine, but a careful drive must work. Tune it so that:

- on Medium, a careful drive on the road (about 100 to 140 km/h, with two or three ordinary bumps) arrives with both
  lumps alight, and a wild drive or a long run on rough ground loses one;
- at the pot's own steady speed, a lump outlasts the trip with a margin of at least a minute;
- Easy forgives about twice the bumps of Medium, and Hard about half.

Change the lump's burn time, the cost of a bump and the heat lost to speed, in whatever mix gets there. Leave the
two-lump rule alone. Show the pot's heat on screen, if it is not shown already, so the player can see a lump fading
before it goes out.

## Done when

A scripted drive of the road at 120 km/h with three bumps arrives with both lumps alight on Medium. One at 220 km/h
over rough ground loses at least one lump. One at the pot's own speed arrives with a minute to spare. Each runs for
Easy, Medium and Hard, with the numbers in the note. The story-day-4 suites and scenes, the four guards and the build
pass. The laptop's hand drive confirms it afterwards.

## Settled, 10 December 2026

Built on `cloud/DAY-4-POT-FAIR`; the change note is `docs/changes/DAY-4-POT-FAIR.md`, the picks are in
`docs/board/questions/DAY-4-POT-FAIR.md`.

1. **Mended.** A lump burns 960 s (Easy), 780 s (Medium), 660 s (Hard), said in the step's line. The bump costs 0.3 of
   Night 1's, doubled on Hard; ground driven faster than it is safe costs Night 1's rate, doubled on Hard. At 120 km/h
   with three bumps both lumps arrive alight on all three (42 ember left on Medium); at 220 km/h over rough ground a
   lump is lost on all three; at the pot's own 65 km/h a lump has 446, 266 and 147 s to spare. Easy forgives about 2.2
   times Medium's bumps, Hard about half.
2. **Answered, nothing built.** The pot's heat is already on screen on the ships road (the ember meter and the lump
   count); a test now holds it.
3. **Note.** The card's 7.2 km is the straight-line distance; the road is 9.3 km, so 120 km/h takes 278 s, not 465.

## Director's answers, 10 December 2026 (to `docs/board/questions/DAY-4-POT-FAIR.md` on `cloud/DAY-4-POT-FAIR`)

All five picks stand: tune to the real 9.27 km road; burn times of 960, 780 and 660 s; a bump at 0.3 of Night 1's and rough
ground at 1.0, both doubled on Hard; the rider's ram left as tuned; and Night 1's numbers unchanged. The laptop's hand
drive on Medium checks the feel after the merge. If a careful drive there loses a lump, round 2 lowers the bump first.
