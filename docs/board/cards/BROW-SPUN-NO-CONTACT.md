# BROW-SPUN-NO-CONTACT

The short board entry controls current state, ownership, dependencies and locks.

Found by hand on 12 December 2026, driving the Brow eight times (`lane/PLAY-TEST-OWED` af46a38e4, note sections 22 and
23). On one of the eight passes the car was travelling at 166 km/h when something jolted it to 187, turned it about 90
degrees and rolled it backwards off the road. **No crash was counted and no message was shown.** The nearest rival was
6.6 m away and the game recorded no contact on that lap.

This contradicts the card answer of 10 December, which said the Brow never stops a car.

## What to find

Something added speed and a large turning force to a car that nothing had touched. Find what. The places to look, in
the order a builder should try them:

- a contact with the rival that the game resolved but did not record, at 6.6 m centre to centre with the two bodies'
  real widths;
- a seam or a kerb cell in the Brow's road where two pieces meet, which a wheel can catch at speed;
- a wheel briefly inside a collision cell it should never be in, pushed out in one frame.

Reproduce it before fixing it. One pass in eight means a scripted run of the Brow repeated enough times will show it;
when it appears, keep the inputs and the seed in the suite so the fix is proved against the real case and not a guess.

## What the answer must give the player

Whatever the cause, a car thrown off the road with nothing recorded is wrong twice over. Either the jolt does not
happen, which is the answer this card wants, or it is a crash: counted, named and shown, like any other. A player who
is spun off the road at 166 km/h and told nothing does not think "a seam in the road"; he thinks the game cheated him.
Never silence the message to make the fault quieter.

Checks: the Brow's own suites, `test-circuits.mjs` by hand if the road geometry changes at all (rule in
`docs/board/decisions.md`), the replay suites, the four guards, the build. A new suite case holding the reproduced pass.
