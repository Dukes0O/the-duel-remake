# RADIO-CALLS

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's fight lane, after RADIO-HOLDOUT-HOME, in the same session. It also needs RADIO-WANTS from
the trade lane.

Kyle, 8 December 2026: on the way home to Tin Town a radio message says the diner is being harassed, so the player
goes out and joins a skirmish to chase the raiders off. The design is `docs/story/the-radio.md`, section 4. This card
makes the radio's calls, with Dot's Diner as the first place a hold-out is fought. RADIO-LOOKOUT and RADIO-RIM then
finish the first slice, Kyle's half hour, by sending the player from that fight to the Rim. Its wins pay scrap, so it
gets one independent review.

## What is settled

- **Sets and reach,** as the design's table 4.1: Tin Town's set, Dot's set, Radio Hill once the sisters are Friendly
  (6 km, 9 km with the second set, heard anywhere), the ships once the valve reached them, Home Ground's mast once
  Hetty has moved in. Masts and outposts the player builds join in RADIO-OUTPOST-MAST. A call is heard in the car or
  on foot within ten metres of it.
- **Casting:** a caller from the found places a set can reach whose people are Friendly or better (Dot from
  Strangers), and a trouble group with a feud at Watching or worse whose ground is near, weighted by its feud. After
  Five Cold Nights' "Shared fire" ending, Clinker's riders stand where the Ash Men's did.
- **Four kinds:** riders at the door (a hold-out at the place: in this card only Dot's Diner, with the door and the
  oven as its heart and the Boneyard road both ways and the wreck field as its approaches); broken down (the
  checkpoints' "in trouble" encounter, moved to the caller's road); chased (the checkpoints' fight encounter, with a
  friend's cart to keep whole); short of something (an errand at a spoken price, through RADIO-WANTS, from a place
  whose board shows a good two steps up).
- **The first call a player ever hears** is riders at Dot's door, about the Road Rats. It comes on the road home from
  the player's first sale at Dot's board, as soon as he is a kilometre from the diner, whatever the wait says. A
  player who has not sold there when the first wait runs out still hears Dot first, once he has met her. A won
  hold-out at the diner leaves a box of parts in the yard, as every wrecked buggy does (RADIO-GOODS); what Dot says
  then is RADIO-RIM's.
- **When:** only in the step `roam` with nothing busy (the test of `canSaveOpenArrival`) and with nobody holding the
  new system `calls`, which joins the systems every job holds unless it says otherwise. So every mission, talk and
  story night holds calls off, and calls come from the first day, between Five Cold Nights' nights too (Kyle, 8
  December). About once every 15 minutes of roaming free: `CALL_EVERY_MINUTES = 15`, one row in
  `src/world/open/content/radio-calls.js`, to change after play. The wait before each call is a named draw between
  two thirds and four thirds of it, counted only in minutes of roaming free. One call alive, and a place rests two
  banked nights after it calls. The caller says where; a player far away says "I can't come now", which costs nothing.
- **Answering:** the caller speaks on the radio plate. "I'm on my way." puts a marker on both maps and the arrow on
  the screen, and the place holds for the time a car needs at a steady 70 km/h plus a minute and a half. "I can't come
  now." or twenty seconds with no answer: the trouble plays out without the player. Late: the place is knocked about,
  no word lost.
- **Outcomes,** as the design's table 4.5, all through effects the land has: the goodwill rule's `helped` once a
  banked night, a favour, scrap from wrecks, a gift, a rest of five banked nights for that place from that group, and
  a mark in plain words; the feud to Raiding if it was below. Lost: the place's goods go, its board shows the raid (a
  `radio/` mark that RADIO-WANTS reads: parts and what was taken one step up for three banked nights), a return
  call within three banked nights. Promised and never came: the goodwill rule's `left`, said to the player's face.
  The mark for a won or held call is written so RADIO-GOODWILL can count it as a good turn without naming this card.
- **Ignoring:** each unanswered call at a place brings the next there a night sooner and one rider stronger; after
  three, Dot boards her windows and serves from the van by day only, until a hold-out is won there.
- **Later lines:** two or three for Dot, as `later` rows of her talk table.
- **Room for a warning.** Each call carries a warning of so many minutes, none in this card: RADIO-LOOKOUT fills it
  for places a kept watchtower can see, and the place then holds for those minutes as well.
- **The marks it writes** begin with `radio/`, so that RADIO-WANTS can read trouble at a place without naming this
  card.
- **Behind** `scablands-radio` and `story-choices`.

## Files

New: `src/world/open/radio-rule.js`, `src/world/open/content/radio-calls.js` (sets, callers, kinds, lines),
`src/world/open/parts/radio.js`, `src/world/open/content/holdout-places.js` (the diner's heart and approaches),
`tools/test-radio-calls.mjs`. Changed: `src/world/open/holds.js` and `src/world/open/register.js` (the system
`calls`), `src/world/open/parts.js` (one line), `src/world/open/content/talk-tables.js` (Dot's later rows),
`src/world/open/encounter-rule.js` (an encounter placed by a call rather than a checkpoint),
`src/world/open/content/mission-kinds.js` (the hold-out as a mission kind), `src/world/open/open-cues.js`,
`src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-calls.mjs` (new): no call during any mission, talk, encounter, raid or story night; calls
  between Five Cold Nights' nights; the gaps between calls fall between 10 and 20 minutes of roaming free and average
  about 15 over many seeds, and minutes in a mission do not count; a call is heard only within reach;
  the first call is Dot's; each answer leads where the design says; "on my way" and never coming costs one word and
  "I can't come" costs none; three unanswered calls board Dot's windows and a won hold-out mends them; the same seed
  gives the same calls.
- The older suites that name what changes: `tools/test-open-checkpoints.mjs`, `tools/test-checkpoint-integration.mjs`,
  `tools/test-open-shared.mjs` (holds), `tools/test-open-missions.mjs`, `tools/test-radio-holdout.mjs`,
  `tools/test-radio-trade.mjs`, `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the pay.
- **For Claude to run on the laptop after the merge:** the first part of Kyle's half hour by hand, from the morning
  prices at Home Ground to a won hold-out at Dot's diner, on Easy, then on Medium. The whole half hour is played after
  RADIO-RIM.

## How this lane works

- Branch `cloud/RADIO-CALLS` from `origin/integration/wasteland`, once the cards it needs have merged. Push that
  branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-CALLS.md` for each round: what was built, what differs from the card, each check and its
  result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.

## Carried from RADIO-WANTS's independent review (the Director, 10 December 2026)

The review passed (`docs/board/reviews/RADIO-WANTS.md` on `c/review-radio-wants`) with four notes for the next radio
builder: the trade journal's rows never fold together, because their ids carry the night and a tick; the ledger's marks
grow every night; parts return 10 but cost 15 to buy, as the card set; and "Moss buys back" is a refund when the player
leaves. The first two grow a save over a long career: settle in this card's design whether they need folding or a cap.
