# RADIO-ARCADE-TREAT

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's goodwill lane, after RADIO-GOODWILL and after ARCADE-CABINET-1 has merged and been played.

Kyle, 8 December 2026: the arcade owner in Tin Town treats the player to a new and totally different game, as a
reward for goodwill. The design is `docs/story/the-radio.md`, section 7.6. ARCADE-CABINET-1 builds the arcade and its
first cabinet, and names its keeper and its building. This card builds the second cabinet, which the keeper gives the
player when Tin Town reaches Family. It keeps scores and changes what a go costs, so it gets one independent review.

## What is settled

- **A completely different game,** of another old arcade kind from the first cabinet's (if the first is a shooter,
  the second is a driving or a digging game), under ARCADE-CABINET-1's own rules: a game of our own on a Scablands
  theme that copies no existing game's name, characters, pictures, sounds, levels or layout, and keeps the mechanics of
  the old game it follows (docs/ARCADE.md); drawn in code on the cabinet's screen; two to
  five minutes a go; easy to start and hard to master; the keyboard, and the joystick through the same controls.
- **The game is Junk Karts** (Kyle, 11 December 2026): karts built from scrap race round Tin Town's yards and the wall
  (`docs/ARCADE.md`). Kyle: "it must be a wickedly fun game." Fun decides every choice: speed, the feel of a slide and
  a bump, pickups worth fighting over, a race that stays close to the last corner. Soren (arcade lead) settles its
  design in writing under "Design" with the mechanics of the old kart racers it follows, before any code, and plays it
  by keyboard, wheel and joystick before the look judge sees it.
- **The gift:** at Family, the keeper wheels the cabinet out of the back room under a sheet, drums on a bin lid and
  pulls the sheet off. It is free for him for good; before Family nobody can play it. At One of us, goes on the first
  cabinet are on the house (RADIO-GOODWILL's ladder decides both; this card reads it).
- **Its high-score board** works as the first cabinet's, shared by Kyle and Gratian, and starts with the keeper's
  score on it for the player to beat.
- **Behind** `tin-town-arcade` and `scablands-radio`.

## Files

Named on the first commit, beside ARCADE-CABINET-1's files: the new game's rule and drawing, its headless suite, the
cabinet's place in the arcade building, and the keeper's lines. Changed: the arcade's cabinet table and its price
check (from ARCADE-CABINET-1), `src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- The game's own headless suite (scoring, lives, a go grows harder, a go lasts two to five minutes).
- `tools/test-radio-goodwill.mjs`: the cabinet cannot be played before Family and is free at Family; goes on the first
  cabinet are free at One of us and paid below it; scrap is never taken for a free go.
- ARCADE-CABINET-1's suites, unchanged, and `tools/test-feature-flags.mjs`.
- The four guards and `npm run build`. One independent review of the price and the scores.
- A browser scene with pictures of the unveiling and a go in play.

## How this lane works

- Branch `cloud/RADIO-ARCADE-TREAT` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-ARCADE-TREAT.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
