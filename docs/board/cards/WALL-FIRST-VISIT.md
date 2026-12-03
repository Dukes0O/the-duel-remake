# WALL-FIRST-VISIT

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and saves). From Claude's hand play of Under the Wall slices 1 and 2 on 3 December 2026, on
`integration/wasteland` at `2a58455f7`, Easy, with `hidden-road,story-choices,home-ground,under-the-wall` on and a
memory-only player. Behind `under-the-wall` (`dev`), with `home-ground`. It touches the town's saved record, so it keeps
one independent review, which Claude arranges at the merge. The design answers it builds are in
`docs/story/under-the-wall.md` sections 13 ("Three questions" and "The way in") and 19 (Sump's third opening, and the
car after a ransom).

Chain standing 40 m outside his own gate is the other half of the way in, and it is decided on WALL-PEOPLE-POSTS
(Claude's). Build this card with Chain placed at his post by the test, as Claude did by hand.

## What the play showed, in order

1. **Drove up and stepped out by Chain: penned at once.** The car stopped 3 m from `guard-gate` by day with 12 eggs
   and 6 scrap. Two seconds after the player stepped out, Chain was sure (own clothes in the Gate Yard is three "no"s),
   took hold of him and the pen opened. Sump said "I don't know how you got into my town". The 6 scrap was taken.
2. **The car drives straight into the town.** At 100 km/h through the gate and 30 m into the Gate Yard by day,
   nothing stopped it. The chain is a solid only at dusk, in the dark and while the bell rings.
3. **Chain challenges the trader he has just tagged.** With Chain moved to his post by hand, the gate talk worked and
   the tag was bought ("Pay two scrap for the tag."). Chain at once said "Wheels up!", and Lug did the same 30 m on,
   because a tag belongs only in the Market and the bar. A first-time player cannot know the answer.
4. **A stallholder rang the bell on a tagged trader in the Market by day.** Walking down Bonnet Street with the tag
   hung and no crate, the player passed a trader who said "Can I help you?" as a caption with nothing to answer. Six
   seconds after first sight he was sure, ran to the bell and lit the third lamp. Nobody had been stolen from.
5. **Overheard lines play through the bell.** "The lad on the Stores' gate goes for his pie..." showed as a centre
   caption while the bell rang and the guards searched.
6. **Sump's opening is wrong for a trader.** Caught with a tag bought at the front gate, the player still heard "I
   don't know how you got into my town".
7. **After the ransom the car stays at Ratchet.** The player woke at his home gate and the car was 2.8 km away at
   Ratchet's gate, with nothing to say so.
8. **"Say nothing" drops him outside the pen at once, by day, with no word.** He stood by the quarry wall with no
   line, no top line and no sign of Finch or the grating. The creep's only way out (the drain) is never named.
9. **A trader's name shows as "Ratchet Trader 1".** The shop talk's speaker is the person's id.
10. **Packing the basket takes 24 clicks for a dozen eggs.** Each "Pack one eggs" is followed by a "Continue" before
    the list comes back. The wording is "Pack one eggs".

## What to build

- **The gate (1, 2).** As section 13's "The way in": by day a player at the gate with something in the basket is met
  by Chain (his `chain-tag` line and the tag choice) and is not noticed there by anybody. With nothing to sell, Chain
  says `chain-refuse` and walks him out, as section 19 does in the Market; never the pen. The chain is a solid across
  the cutting at all hours, with a gap 1 m wide on the hut's side by day that a person passes and a car does not; at
  dusk and in the dark it is whole, as now.
- **The tag's way (3).** With a tag hung, by day and at dusk, the track from the gate to the back door is a place
  where the tag belongs (a strip about 6 m wide, from `guard-gate` to `guard-back-door`). Off that track the Gate
  Yard is as now.
- **Can I help you? (4).** As section 13's "Three questions": in the Market and the bar, by day and at dusk, a dress
  that belongs there with only the "Do I know him?" no stops at step 2. The person comes over and opens a talk:
  "Can I help you?" with "Just looking." (the person is passed for the visit) and, when the person keeps a stall or a
  pitch, "What have you got?" (the stall's own menu). A second "no" still goes on to sure, as now.
- **No overheard line while the bell rings or the guards search (5).**
- **Sump's third opening (6).** Add the line from section 19 to `src/world/open/content/wall-town-bell.js` and use it
  when he was caught with a tag that Chain hung on him this visit.
- **The car comes home with a ransom (7).** When the ransom sends him home, the car is put at his home gate too, and
  the morning report adds: "Tin Town's people drove your car home when they paid for you."
- **The creep (8).** "Say nothing" ends the talk with Sump's shrug, then the pen waits until dark (the same wait as
  the tunnel's, to `DARK_START`; never past dark). In the dark Finch (or Slack) says, as a voice at the grating:
  "The grating by the pen is up. Go down into the drain and keep your head low, and it will take you out under the
  south rim." The top line holds "Go down the drain by the pen. Keep out of sight." until he is in the drain.
- **Names (9).** An unnamed person speaks under his or her part's name: "A trader", "A stallholder", "A guard", "A
  worker", "A mother", never the id.
- **Packing (10).** The packing list stays up after each pack, with no Continue between. Add "Pack a dozen eggs" when
  twelve or more are in store, and the singular: "Pack one egg".

## Checks

A check for each, failing first, through the people part's own step and the trade rule with a memory-only save and
load: a stop at the gate in own clothes with goods and with none, on foot and out of a car; a car driven at the
gate by day and at dusk; a tagged walk from the gate to the back door past Chain and Lug with no challenge; a tagged
stranger in the Market seen for 30 s by one stallholder, who comes over and stops, then passes on "Just looking."; a
stranger without a tag in the Market, walked out as now; no overheard line during a bell; Sump's third opening; a
ransom with the car home; the creep's wait, line and drain; the speaker names; packing twelve eggs in twelve clicks.
Then `test-under-the-wall`, `test-home-ground`, `test-open-state`, `test-open-routines`, every other suite that names
what changed (`git grep -l` in `tools/` on the changed files' names), the four guards once and `npm run build`. A
test's assertions change only because this card changed what is true, and each is listed in the change note.

**For Claude to run:** the `look-wall-town-people` browser scenario, the independent save review, and Claude's hand
play of slices 1 and 2 again from the start (drive in with eggs, tag, Market, sell, the Works and the Stores, an ask,
a bell and a way out), which this play could not reach.
