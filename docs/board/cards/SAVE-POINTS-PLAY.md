# SAVE-POINTS-PLAY

The short board entry controls current state, ownership, dependencies and locks.

**Claude's card.** Codex does not start it.
**Order:** after `SAVE-POINTS-RETURN`. It opens `FOUNDATIONS-FINISH`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 8, "Proved when". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

By hand in the real game, with storage held in memory: drive to the far end of the map, save, quit, and come back
once each way. Pictures of the notice and of the two choices go to Kyle. The switch goes on after his try.

Found at the merge of SAVE-POINTS-PLACES (3 December 2026), to judge in the same play:

- a write that is refused tells the player nothing and is tried again each second. After dark (`DARK_START`) every
  write is refused, so a player who reaches a stop late gets no save and no word. Decide whether the stop owes him a
  line, such as "Too dark to save here";
- each outing starts on foot at the hearth, and the walk to the car passes within 15 m of Tin Town's East Road
  entrance, so the first "Saved at" of every outing comes within seconds of starting. Judge whether that notice is
  wanted there;
- `canSaveOpenArrival` does not look at a car that has just been knocked or at raiders still alive at a stop. Arrive
  at a stop with raiders chasing, save, quit and come back, and judge whether the return is fair;
- listen to the cue with the notice.

Found at the merge of SAVE-POINTS-RETURN (3 December 2026), to walk in the same play:

- "Carry on from" puts the player beside the saved stop after a check for room that looks only at solid things and
  camp grids. Not yet seen by hand: a start at Home Ground, at Ratchet's gate and at an outpost. Save at one stop of
  each kind, come back, and see that the player and the car stand clear of every fence and on the right side of it;
- a refused choice (the saved career cannot be read, or the car cannot be taken) returns to the yard with no word.
  Decide whether the yard owes the player a line;
- a player whose career has changed in the sitting but is not yet written can start an outing, and every save point
  write after that may be refused with no word (the same missing line as the refusal after dark, above);
- "Restart from last save" from the wreck result after a town job does not hand the borrowed vehicle back first
  (`cleanupWorldJobLoan`). Wreck a borrowed vehicle on a town job, restart from the last save, and check which car
  the player holds;
- with the switch on, Leave no longer saves. Read the pause card's line "Leaving discards progress since your last
  save." as a player would and judge whether it is plain enough before Kyle tries it.

## First sitting, 4 December 2026 (Claude)

Played by hand in visible Chrome with real keys, storage held in memory, High quality, the switches `story-choices`,
`home-ground`, `under-the-wall` and `save-points` on, on `integration/wasteland` at 4040446f1. The map is about 12 km
wide, so the far stops were reached by setting the car down 250 m short from the console and driving the rest by
hand. The stops near Tin Town were walked and driven with no help.

What works:

- **The notice.** "Saved at Tin Town's East Road entrance" showed 15.7 seconds into the outing, on foot, on the walk
  from the hearth through the gate to the car. "Saved at Home Ground" showed while the car passed the gate point at
  95 km/h. A save needs no stop and no key.
- **A far save, both ways back.** Driven into The Iron Line stop at the west end of the map: "Saved at The Iron
  Line". "Home to the yard", a new outing, and the screen asks "Where do you want to start?" with "Carry on from The
  Iron Line", "Start in Tin Town" and "Cancel". "Carry on" set the player on foot 3 m in front of the car at the
  stop with the day's clock where it was. "Start in Tin Town" set the player at the hearth with the car outside the
  gate, and the far save was still held. "Restart from last save" on the pause card also returned to the stop.
- **Standing clear on return.** Seen at The Tin Road turnoff, The Iron Line, Rail Halt, Ratchet's gate and Home
  Ground: each time the player and the car stood on open ground. At Ratchet's gate both stood in the cutting on the
  outer side of the chain, facing the gate. At Home Ground both stood outside the fence.
- **After dark.** The card's first worry does not arise. The day clock stops at `DARK_START` exactly
  (`advanceDay`), and the save is refused only above it, so a stop still saves in the dark. Seen with the clock set
  to six seconds before dark from the console: dark fell, Claude walked out of Home Ground's stop and back in, and
  "Saved at Home Ground" showed. No line is owed for the dark.

Faults and judgements, all carded on `SAVE-POINTS-FIXES` (merged the same day, see the second sitting):

1. **Five save points lie on bare ground.** Dot's Diner, Miss Quill's school, Old Tam's hut, Deck Town and the Rail
   Halt are drawn only on a town drive with `wasteland-town` on (`scablands-scene.js`), and that switch is off in
   the game. Their save points are always there. Claude drove to the Rail Halt and read "Saved at Rail Halt" on an
   empty plain, then carried on from it.
2. **The first notice of every outing is not wanted.** It comes 16 seconds after the start, a few steps from the
   hearth where every outing may start anyway, so it keeps nothing. It also costs something: a player who chose
   "Start in Tin Town" loses the far save at the gate, 16 seconds later, with one word of notice.
3. **The pause card does not say where the last save was.** "Leaving discards progress since your last save." is
   true, and a player cannot weigh it without the place. The card should name the stop.
4. **A refused write still says nothing.** Not staged in this sitting. The dark is not a case of it (above); the
   cases left are a career that cannot be written. A player who reads no "Saved at" may not notice, so the stop
   owes a line.
5. **A refused "Carry on" still returns to the yard with no word.** Not staged in this sitting; read in
   `chooseOpenRoamReturn`.

Smaller things seen, left for the look after Kyle's try:

- nothing in the world or on the map marks a save point, so the player learns one only by reaching it;
- "Restart from last save" within two seconds of a save shows the old notice again across the countdown number;
- during the countdown of a return, a driver sits in the car while the player stands in front of it, and the seat
  is empty when the countdown ends;
- the return sets the player 3 m in front of the car's nose, so the car fills the lower half of the first view.

Not done in this sitting, still owed on this card: arriving at a stop with raiders chasing; "Restart from last
save" after wrecking a borrowed vehicle on a town job; the cue, which Claude cannot hear and Kyle judges at his try;
a return at a found camp. The pictures of the notice, the two choices, the pause card and the return at Ratchet's
gate went to Kyle on 4 December.

## Second sitting, 4 December 2026 (Claude): SAVE-POINTS-FIXES checked by hand and merged

Played the same way as the first sitting, on the merged result of `codex/save-points-fixes` (`3214e5187`), with
`wasteland-town` off as it is in the game. The walk to the gate and the drives were by hand; the player and the car
were set down near each stop from the console, and the two refusals were staged by making the page's memory-only
storage refuse one write and one read.

All six fixes do what their card asked:

- **The outposts.** With `wasteland-town` off none of the five outposts gives a place, so none can save.
- **The gate on the way out.** Walked from the car into Tin Town's East Road entrance at the start of an outing: no
  notice, and nothing written. The same walk after "Start in Tin Town" left the held save as it was.
- **The gate on the way back.** Drove out past 250 m, read "Saved at The Tin Road turnoff" in passing, turned and
  drove back in: "Saved at Tin Town's East Road entrance".
- **The pause card.** Before any save: "You have not saved yet. If you go home now, you lose what you have done on
  this outing." After the turnoff: "You last saved at The Tin Road turnoff. If you go home now, you lose what you
  have done since then."
- **The start question.** Under the three buttons: "If you start in Tin Town, your save at Tin Town's East Road
  entrance is replaced at the next save point you reach." It fits on one line at the laptop's width.
- **A refused write.** Walked into the turnoff while the storage refused the write: "The game could not save here.
  Your last save is still at Tin Town's East Road entrance." stood across the upper screen for four seconds, the
  write was tried again each second, and "Saved at The Tin Road turnoff" showed within a second of the storage
  working again.
- **A refused start.** With the career unreadable, "Go out into the Scablands" left the yard open with "The outing
  could not start. Try again from the Story Wall." above the yard's two bottom buttons.

Measured, because the independent review asked: the pause card looks the saved place up each time it is drawn, and
one look-up takes 0.014 ms for a road stop and 0.13 ms for a camp.

Small things seen, none carded, for the look after Kyle's try:

- "Restart from last save" is offered on the pause card before anything has been saved in a career.
- The yard's line for a refused start is small amber text at the foot of the Story Wall, easy to miss.
- A save held at an outpost while `wasteland-town` is off (not possible in the game as it ships) reads "You have
  not saved yet" on the pause card, because the place cannot be named.

Still owed on this card, unchanged: arriving at a stop with raiders chasing; "Restart from last save" after
wrecking a borrowed vehicle on a town job; a return at a found camp; the cue, which Kyle judges at his try.

Changed by TOWN-SWITCH-SPLIT (8 December 2026): the five outpost stops now show with `story-choices`, not `wasteland-town`
(a switch that never ships), so the small thing about a save held at an outpost with `wasteland-town` off no longer
applies. The open land draws a building only at Dot's Diner, and only in the later chapters. Miss Quill's school, Old
Tam's hut, Deck Town and Rail Halt are bare ground beside a road. Judge in the same play whether a stop with no building
should be offered at all, and do not switch `save-points` on before that is settled.
