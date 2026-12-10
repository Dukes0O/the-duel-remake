# Questions on DAY-4-POT-FAIR

## Answered

The director answered on 10 December 2026: all five picks stand (the real 9.27 km road; burn times of 960, 780 and 660 s;
the bump at 0.3 and rough ground at 1.0, both doubled on Hard; the ram as tuned; Night 1 unchanged). The answer is in
the card on integration.

Claude (cloud line "Day 3 mends"), 10 December 2026. The line has carried on with each pick below. None of these needs
Kyle: none touches direction, money, accounts, keys or a saved career. Any pick can change in a round 2 on this branch.

## 1. The road is 9.3 km, not 7.2 km

The card's 7.2 km (and 465 s at 120 km/h) is the straight-line distance. The road is 9.27 km, so a 120 km/h drive takes
278 s and the pot's own 65 km/h takes 503 s. The targets were met against the real road.

- **A. Tune to the real road.** (Picked.)
- B. Tune to the card's figure: a longer burn than any drive needs. Rejected.

## 2. The burn times

The pot's own speed has to outlast the trip by at least a minute on every difficulty, and a 120 km/h drive with three
bumps has to arrive with both lumps.

- **A. 960 s Easy, 780 s Medium, 660 s Hard** (said as "about sixteen, thirteen, eleven minutes"). (Picked.) The margin at
  65 km/h is 446, 266 and 147 s.
- B. 900 / 720 / 600: the Hard margin falls to 87 s and Medium's three-bump drive to 28 ember. Tighter.

## 3. How hard a bump and rough ground hit

- **A. Bump at 0.3 of Night 1's, rough ground at 1.0; Hard doubles both. Easy keeps its built-in halving.** (Picked.) An
  ordinary bump is about 7 heat on Medium, 3.5 on Easy, 14 on Hard, so Easy forgives about 2.2 times Medium's bumps and
  Hard about 0.5 times.
- B. Leave rough ground at Night 1's but not doubled on Hard: Hard's wild drive still loses, but a long run on a road's
  edge is forgiven more than the card asks.

## 4. A rider's ram

At 0.3 of the bump, a ram (a capped hit) costs 27 on Medium, 13 Easy, 54 Hard, so the ambush hurts but does not decide
the outing. Left as the tuned value.

## 5. The Night 1 pot

`emberLoss` gained a rough-ground factor and `stepNight1Drive` forwards the step's three factors. Night 1's steps carry
none, so its numbers do not move (its suites pass).
