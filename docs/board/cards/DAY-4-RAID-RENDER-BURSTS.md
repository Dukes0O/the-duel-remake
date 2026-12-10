# DAY-4-RAID-RENDER-BURSTS

The short board entry controls current state, ownership, dependencies and locks.

Written by the director on 9 December 2026 from FIRST-CUT-PLAY round 4 (`docs/changes/FIRST-CUT-PLAY.md` on
`lane/DAY-4-RAID-STALLS`, "What the raid shows now").

## The fault

In Day 4's hunting raid, every drive shows gaps of 100 to 290 ms between frames at the same moments: about 49 s, 73 to
87 s and 145 to 153 s after the start, plus a handful of 70 to 125 ms frames. At 79 to 87 s and 145 to 153 s
`renderer.render` itself took 125 to 290 ms; at 49 s and 73 s nothing in the game or the render call was over 40 ms.
The town switch made no difference. It was measured while other tests ran on the laptop.

## What to do

1. Measure first, on a quiet laptop (no other test or browser run), with a GPU profile at those moments. If the bursts
   are gone on a quiet laptop, record that and close the card.
2. If they stay, find what is drawn at those moments (a raider arriving, a fire, a shadow-casting light, a first sight of
   a model) and cure the cause: warm it before the raid, share a material, or draw it cheaper. Say in the note what
   the cause was and what changed.

## Done when

The raid's drive on a quiet laptop shows no frame over 50 ms after the job's start, apart from the two stalls that are
DAY-4-JOB-START-STALL's. The raid's suites, the story-day-4 scenes, the four guards and the build pass.
