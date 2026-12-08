# PEOPLE-FIRST-SHEET

The short board entry controls current state, ownership, dependencies and locks.

**Claude's card.** Codex does not start it.
**Order:** after `PEOPLE-STAND` and `CAST-LIST`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 5. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Claude runs the camera stand over the whole cast list on the merged game and sends Kyle one sheet: every named
character at talking distance, grouped by the body used, with the count of characters who have a body of their own,
the count who borrow one, and the faults the two measured checks found. Nothing is rebuilt from this sheet. It is
the starting picture that the trial and the rebuild are measured against.

**From PEOPLE-CHECKS (3 December 2026).** `tools/test-people-bodies.mjs` lists 25 bodies whose picture shows backdrop. Thirteen town
walkers and Clinker were found against their source photographs. The other twelve (Cinder, Jax, Odessa, Tusk, Wren and
seven bodies on the two clothes sheets) were found by colour alone, and pale clothing could be mistaken for backdrop.
Compare those twelve with the strips, and take any that is clothing off the list in the suite.

**From PEOPLE-CHECKS-TRUE and PEOPLE-ARM-STRETCH (3 December 2026, both merged).** Both lists in
`tools/test-people-bodies.mjs` are now measured, and the sheet may show them. Backdrop: eighteen town and story walkers
show a patch of 6.5 to 88 cm² against their photographs or at the cut edge; Clinker and the crew are clear. Arm: the
check judges the seams between what an arm moves and what stays, and one body fails: Clinker, whose forearm-to-chest
edges stretch from about 8 mm to 451 mm (left) and 434 mm (right) when an upper arm turns 60 degrees, a web of skin
from forearm to chest. The crew, the folk and the story walkers move their arms with no seam stretched at all.

**From CAST-LIST (3 December 2026).** Codex asked for the sex, age and build of 58 characters. Answered from the written
story, with the page each answer comes from; nothing is read from a borrowed body. The answers are in
`src/world/cast.js` as of the merge.

**Two corrections to the list as it was built.** Gasket is a woman ("has been blamed for that all her life", "Her id
is `gasket`": `docs/story/threads/market-day.md`). Bern is a woman ("my sister Bern", "she's": 
`docs/story/threads/radio-hill-voice.md`). Both were entered as men. Bern is also a main character: she is in Radio
Hill Voice, Market Day and the open Scablands. The other ten without the mark each appear on one page only, and keep
no mark.

**Wick.** Two different people. `wick` is the lamp trimmer of the Deck Folk in Lights on the Whites, a grown person
who "also keeps the galley" and calls Sprat "the child"; the story gives Wick no sex and no age, and both stay empty.
Maud Tarn's grandchild in The Far Side is a child of about nine at Highwater, beyond the mountains, whose lines use no
pronoun on purpose. That child is not in the cast list yet and enters it under a separate id, `wick-tarn`, with The
Far Side's other people.

**Agnes, Bram and Tolly.** The story calls them "the woodcutters of the Sawpit" and gives none of the three a sex, an
age or a relation to the others. All three stay empty.

**What the story states** (entered in the cast list):

| Character | Detail | Where |
|---|---|---|
| bern | a woman; main | radio-hill-voice.md, market-day.md |
| chain | large ("A large man with a slate") | under-the-wall.md |
| finch | small ("small enough to get through that drain") | open-scablands.md |
| gasket | a woman | market-day.md |
| jinx | nine | under-the-wall.md |
| marigold | old ("I'm too old"), wide ("too wide for a drain") | burned-camp.md, open-scablands.md |
| miss-quill | very old in Year 22 | the old Sea Works page (in git before 8 December 2026) |
| mr-pell | small ("Little fellow with a ledger") | iron-mule.md |
| mr-penny | about seventy | dry-pump.md |
| nan-sprocket | old ("old Nan Sprocket") | under-the-wall.md |
| old-smoke | old ("an old man sits on its step") | burned-camp.md |
| slack | thin and small ("twelve, thin") | runaway.md |
| spanner | about thirteen | under-the-wall.md |
| tally | about fifty | stranded-hauler.md |

Ages given "in Year 22" come from section 3 of the old Sea Works page (in git before 8 December 2026; the idea is in `docs/story/strands-set-aside.md`), the page that lists who is where by then.
The crew (Cinder, Jax, Nell, Odessa and the others) are "grey" by Year 22 and have no age written for the years the
game is played in.

**Every other age and build is not written anywhere.** Those fields stay empty in the cast list. Claude writes each one when
that character's own body is designed (this card's sheet, then `PEOPLE-REBUILD`), with the picture in front of
Kyle, and enters it here and in the story page in the same commit.
