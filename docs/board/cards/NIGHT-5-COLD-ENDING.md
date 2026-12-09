# NIGHT-5-COLD-ENDING

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's hand drive of Night 5 on 9 December 2026 (`story-night-5` on, Easy, memory-only saves, the East
Road stand with the furnace stopped and the hearth lost). The picture is on `docs/board/looks/first-cut-play/round-3.jpg`.

## What a player meets

The road fight was won, the town raid was lost (the fighter was knocked down twice and no lamp was lit), and the player
chose "Bank it into Tin Town's kiln." Four things on the screen then disagreed:

1. The top card read "EMBERS 30 / The Long Cold burns two."
2. The next step said "Take the last ember to the Scrapdome yard." (30 embers in store, and "the last ember" in the caption).
3. The ending card was titled "The cold town" and said "You have 30 embers and 0 gas in store. That is enough for 30 nights."
4. The picture showed Cinder beside a tall, bright bonfire.

The rule makes both true at once: `decideLastNight` tops the store up to 30 when the player banks the furnace's fire, and
`chooseLastNightEnding` picks "cold-town" whenever the town's hearth was smothered
(`src/world/jobs/night-5-last-rule.js`). A player cannot tell from the screen whether the town survived. If 30 nights are
in store the town is not cold; if it is cold, the count and the picture are wrong.

## What to do

Settle in writing which is true when the fire was banked and the hearth lost, then make the card, the step caption, the
ending card and the picture say the same thing. The other endings (shared fire, friends, alone) need the same check: each
must show a picture and a count that match its name. The peace ending's card ("There are no nights of fire left in store.")
matched its picture on the play.

## Done when

All four endings show a title, a count and a picture that agree, in a hand drive of the cold-town ending after banking and
in the `story-night-5` scenario. `tools/test-night-5-last.mjs`, the suites naming the files changed, the four guards and the
build pass.

## Director's picks, 9 December 2026

When the furnace's fire is banked and the hearth was lost, the town lives: it had one cold night, and the kiln holds 30
nights. Give that case its own ending, "A cold night". Its card says the count truly, and its picture shows the hearth being
lit again from the kiln at grey dawn, with people wrapped against the cold. "The cold town" stays only for a lost hearth with
nothing banked, and its count and picture must match it: a dead hearth and the true small count. Fix the step caption's "the
last ember" when the store holds more than one. Check all four endings for title, count and picture. Every spoken line is a
full conversational sentence with a clear job.

## Settled design (Claude, 9 December 2026, before the code)

**Which is true.** Banking the furnace's fire fills the kiln, so a town that lost its hearth that night is cold for one night
and then lights it again. It is not the cold town.

**The rule** (`src/world/jobs/night-5-last-rule.js`). A fifth ending, `cold-night`, named "A cold night", is chosen when the
hearth is cold (as today: cold at midnight, never lit, or smothered in the raid) and the player banked the furnace's fire.
Shared fire still comes first. "The cold town" is chosen only when the hearth is cold and nothing was banked (including
paying for peace). "A cold night" marks `long-cold-ending/cold-night`, has no cold road and adds no ember: the count on its
card is the store after banking (30, or more if the store already held more).

**The cold road's count.** The pot carries the whole store. Its captions and lines name the true count: one is "the last
ember", more is "the town's N embers". If the riders stop the car and the player hands the pot down, Clinker takes it and
Cinder's one kept-back ember is all that is left, so the store becomes one (it was already one or none in every case the
old lines fitted). With more than one in the pot Clinker asks for "the pot", not "the lump".

**The pictures.**
- "A cold night": a dawn still, then the talk, at the hearth in a grey dawn. The lamps are out (the raid took them). Cinder
  stands at the hearth with the kiln's pot glowing beside her and a new fire caught in the hearth (two embers' worth, so its flames show). Three of Tin
  Town's people stand close round it wrapped in blankets. Auntie Solder speaks first, then Cinder:
  - Auntie: "That was one cold night, with the hearth out and all of us wrapped in blankets, but the town got through it."
  - Cinder: "I've carried fire over from the kiln to light the hearth again, and there's enough banked in there for
    thirty nights." (The number is the store's.)
- "The cold town": night, at the dead hearth (no fire, no glow). Auntie stands beside it, and the pot at her feet glows
  as much as the count it holds: one lump is a dull red, not a flame. Then the cold road. Her line names the count: "Take
  the last ember and go wherever somebody will have you..." with one, "Take the town's three embers and go..." with three.
- The wraps are a new drawing: a blanket over the shoulders, fixed to the chest of a person who stands still and is not
  speaking (a speaker's hands would come through it). The stage asks for one per person (`wrap`); no other scene uses it.

**Checked, the other three endings.** Friends, alone and shared fire keep their titles, pictures and counts. Each has the
hearth lit behind the people; its card counts the store after the dawn bank, which is what is left after the hearth was paid.
An empty store under a lit hearth is true: the night was paid for at midnight, and the card says no nights are left in store.

**Saves.** `story['night-5'].endings` learns `cold-night`, and the Story Wall says "of 5". An older save keeps its endings;
an older game reading a newer save ignores the name it does not know. This needs the independent review AGENTS.md asks of
save code.
