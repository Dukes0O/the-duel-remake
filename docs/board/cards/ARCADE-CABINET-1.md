# ARCADE-CABINET-1

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: build an arcade in one of the places in Tin Town. A player pays in scrap to play older,
old-fashioned games, "a video game within a video game". This card builds the first cabinet. More follow only if
Gratian keeps going back to it.

## What is settled

- **A game of our own.** It may belong to an old arcade kind (a shooter at a fixed place, a maze chase, a growing
  line), but it copies no existing game's name, characters, pictures, sounds, levels or layout, and it differs from the
  best-known game of its kind in its theme and in at least one central rule. Its theme is the Scablands: raiders,
  scrap, Big Bess, the wall, the Dead Mall.
- **Drawn in code**, on a canvas shown as the cabinet's screen, in the look of an old arcade screen: few colours, big
  shapes, a score at the top.
- **A real place.** The cabinet stands inside a building of Tin Town that the player can already enter, and the player
  walks up to it and presses the use key, as for any other thing in the open land.
- **Paid in scrap**, a small amount for each go, taken once when the go starts. With too little scrap, the cabinet
  says so in a plain sentence and takes nothing.
- **A high-score board** with initials and scores, which Kyle and Gratian share when they take turns on the one
  keyboard.
- **Controls:** the keyboard, and later the joystick (25 December); the joystick must work through the same controls.
- **Behind its own switch** (`tin-town-arcade`, `dev`) until Claude has played it.
- **Pitched for a pre-teen:** easy to start, hard to master, a go lasts two to five minutes.

## Design (settle in writing before code)

The game itself: its kind, its rules, its one central difference, how a go grows harder, what a player sees and hears.
Which Tin Town building holds the cabinet. The price of a go, from the scrap a player earns in an hour of play. Where
the high-score board is kept and how it is read without touching a career's save beyond what the card names (it
touches pay and saves, so it needs one independent review before it merges).

## Checks

The four guards; the game's own headless suite (scoring, lives, a go grows harder, scrap taken once per go and never
with too little); `test-feature-flags` and `test-preview-launcher` for the new switch; a browser scene with pictures of
the cabinet in its building and a go in play; `npm run build`; one independent review, because the cabinet spends
scrap and keeps scores.

## How this lane works

- Branch `cloud/ARCADE-CABINET-1` from `origin/integration/wasteland`. Push that branch when a round is ready; never push
  `integration/wasteland` or `master`, and never merge. The laptop's integration session merges after its checks.
- First commit: this card, with the design settled in writing under "Design" (the open questions answered, with
  reasons). Code comes after.
- Write `docs/changes/ARCADE-CABINET-1.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md` and `docs/HOW_WE_WORK.md` first. Never read or write a real player's save (checks use memory-only
  storage), never add network requests, accounts, keys or libraries, never weaken a test, never make a world signature
  again without a reviewed picture.
