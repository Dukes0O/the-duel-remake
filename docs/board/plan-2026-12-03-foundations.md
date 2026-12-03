# Foundations before more story: plan of 3 December 2026

For Kyle, from Claude. This is the plan from your notes of 3 December on
Nights 1 and 2, from this conversation, and from the audit of what the player
can do ([audit-2026-12-03-player-actions.md](audit-2026-12-03-player-actions.md)).
It includes your answers of the same day to my questions. Nothing in it has
been started and no card exists for it. Delete this page once its steps are
on the board or turned down.

## The plan in one view

Eight faults each come from one shared place, so each has been repaired again
in every new night. I propose to repair each one once, at its source.

| Step | Repair once | What you saw | Built by |
|---|---|---|---|
| 1 | Solid unless marked otherwise | Walking through solid things in every night and level | Codex (Astra), from my design |
| 2 | Controls by name, two complete sets, courses that teach them, menus that stay put | Sprint nobody is told about; menus that flash and reset; driving lessons nobody passes on the keyboard; the wheel and joystick | Codex (Sol, and Astra for wheel feel), from my design |
| 3 | Empty hands and one belt | The rocket launcher always in hand; no way to put a weapon away | Codex, from my design |
| 4 | Fights and harm, with consequences | Ash Men you cannot touch, hurt or be hurt by; men shot straight up out of view; what happens when Gratian shoots a villager | Codex, from my design |
| 5 | People seen close, and one body for each named character | Dot as a bearded man; Auntie Solder with a man's face; Moss as a girl | Claude |
| 6 | One recipe for people, chosen by trial, then the rebuild | Cinder's arm with hip and leg attached; Clinker's ghost; arms bent like legs | Claude, with Codex for the rebuild |
| 7 | New weapons | Bop gun, taser, rockets that say how to restock | Codex, from my design |
| 8 | Save points away from Tin Town | A seven-minute drive back to Tin Town before anything is kept | Codex (Sol), from my design |

**Three lines of work can run side by side**, because each is in different
files:

- **World:** step 1, then step 8, then step 4.
- **Controls:** step 2, then step 3, then step 7.
- **People:** step 5, then step 6.

Step 3 is built on the first part of step 2, so that the new controls are not
written twice. Step 4 is built on step 3's rule that only the thing in the hand
can be used, and on step 8, because a player thrown out of Tin Town needs
somewhere else to save. Nothing else waits on anything else.

**Christmas is 22 days away and is the only date in the plan.** It belongs to
step 2. The section "By Christmas" under step 2 says what has to be ready and
what can follow.

**Most of this sits behind switches that are off for players** (the Scablands
story, Home Ground, Ratchet). Those parts are merged as soon as their own
checks pass, and I play them on the merged game. Seven parts are in the
released game and need a release with its full checks:

- how the car, the fighter and the helicopter read their controls;
- the driving lessons;
- the panels of the Scrapdome yard and the garage;
- the help card and the key hints on the playing screen;
- the weapon in hand in the three arena fights on foot;
- a man hit by a car;
- the crew's bodies and the first-person hands.

## Your answers of 3 December

| My question | Your answer | Where it goes |
|---|---|---|
| "Without gore" on the rules page | It means no gratuitous gore. "Having a little pool of blood, having a little bit of realism is not gore in an unacceptable sense." Fine: a small pool of blood; a man who is shot and goes down, as in Bond 007 on the N64; an exploding Ash Man, which is funny. Not fine: blood spurting, a face sawn in half, limbs detached. About PG. Anything nearer PG-13 needs comical dressing | Step 4 |
| "Keep the current crew" on the rules page | You never said it. You meant character continuity: "if Dot has a particular character body, that body will be used for Dot. It's assigned to Dot, and that is Dot." | Steps 5 and 6 |
| My Everburn design, in which nobody loses health | "You should always be able to lose health." Something always dwindles, and scarcity is part of life and of a game. It needs no rule | Step 4 |
| Who can be struck down | Everyone can be hurt, and what follows depends on who it is | Step 4 |
| The keys Gratian knows | "100% agree": keep the keys and repair the faults. Add short courses that teach the controls. One control calls up the controls card, and no key hints stand on the playing screen | Step 2 |
| The Lab and the town builder keep the mouse | No. The driving lessons cannot be passed on the keyboard, and some lessons stand in front of other parts of the game. Lessons and the Lab have to work from the wheel's buttons | Step 2 |
| No new night or place until the first repairs are in | Agreed | Order |
| New from you: save points | Save at major stops, not only in Tin Town. On coming back, choose the last save point or Tin Town | Step 8 |

**Two lines for the rules page.** I have not changed that page. When the plan
is carded I replace the two wrong lines with these, in your words.

> People fly comically far. No gratuitous gore: a small pool of blood is
> fine, and so is a man who goes down when shot, as in Bond 007 on the N64.
> Blood spurting, severed limbs and cut faces are not. Keep it about PG;
> anything stronger needs comical dressing. (Kyle, 3 December 2026)

> A named character has one body. It is assigned to that character and used
> wherever the character appears. Nobody is given another character's body
> because it was convenient. (Kyle, 3 December 2026)

The second replaces the whole sentence "Keep the current crew, first-person
hands and Rustwall." Nothing in this plan changes Rustwall.

**What I settle myself, and tell you afterwards.**

- What "thrown out of Tin Town" means in play. I recommend that the gate is
  shut to the player until amends are made to the people who were hurt, and
  never for good, because Tin Town is where the story is told.
- Who is a main character. It is a mark on the cast list of step 5.
- Where the injured go for help and who tends them.
- Where the save points stand.
- What passes a driving lesson, once I have driven each one by hand.

**Still waiting.** The card CREW-BODY-TRUE is ready for Codex to start. Under
it Codex would repair crew bodies with the recipe that is on trial in step 6.
I would hold it, and STORY-PEOPLE-OUTFITS with it, until the trial's verdict.
I have not touched the board.

## Step 1. Solid unless marked otherwise

**What is wrong.** One list holds what is drawn and a second, hand-written
list holds what is solid. Anything a builder forgets can be walked through.
The second list was sized for cars, so anything 0.9 m tall or lower is not
solid to a person. Only places built from model files are tested. The audit's
section 8 has the detail.

**What gets built.**

- **A walking list made by a tool, never by hand.** The ships and the dam
  already work this way: a tool reads the model and writes the solid list,
  and a test fails when the two differ. The same tool is extended to every
  place. For a thing drawn by code, such as the "Closed tonight" sign, the
  tool builds the drawing and measures it.
- **Sized for a person.** Everything between ankle height (0.2 m) and head
  height (2 m) is solid, cut in quarter-metre pieces. Today the pieces are
  whole metres.
- **Marked exceptions.** A builder marks only what a person may pass
  through: flame, smoke, light, cloth, grass, marks on the ground. The reason
  is written beside each mark.
- **A reach check.** For every job, a test moves a walker from where the job
  puts the player to every spot the player is asked to reach or press F at. A
  "reach this spot" step also needs a clear way to the spot, so it can no
  longer complete through a wall.
- **No getting stuck.** A person who lands inside a solid thing is put down
  beside it.
- **People.** Townspeople become solid to a walker. They were made passable
  on 1 December to keep the footpaths clear, and the footpaths are now kept
  clear by the reach check. Hens, goats and dogs stay passable and scatter.
- **Cars keep their own list, untouched.**

**Upstream: what changes in how things are made.**

- A builder draws a thing once. The tool writes its solid.
- A new place cannot be merged without its walking list and a passing reach
  check. Both are tested.
- As each place is converted, its hand-written table for walkers is deleted.

**Downstream: what else is affected.**

- **Routes of story people and Ash Men.** They walk fixed paths, and some
  paths will now cross solid things. Every path is walked in the reach check,
  and each crossing is moved.
- **Spots behind solid things.** The check will find some F spots that can no
  longer be reached. Each is moved. I expect a handful in each night.
- **Night 2's lean-tos.** Each is one solid block 8 m by 6 m today. Made from
  the drawing, the posts are solid and a person can walk under the roof.
- **Rooms.** Furniture becomes solid, so each room's doorway and floor space
  are checked.
- **Home Ground.** Walls, tank and well are solid at the stage at which they
  are drawn, with no separate rule.
- **Tests.** A test that walks a straight line through something newly solid
  will fail. Each failure is either a real blocked route or a path to move.
  No test is loosened.
- **Not affected:** cars, races, recorded replays, the arenas and saves.

**Order.** Night 1 first, because it is the smallest and you have just played
it. Then Night 2, Tin Town and the Mall, Home Ground, Ratchet, and the sites.

**Proved when** I have walked Night 1 and Night 2 in the real game and bumped
into each drawn thing, and no hand-written walking table is left for a
converted place.

## Step 2. Controls by name, two complete sets, courses that teach them, menus that stay put

**What is wrong.**

- The game reads one ordinary game pad. 29 files read the keyboard on their
  own. 414 lines of text name a key by hand.
- No menu has an amount picker, and no menu works from a controller.
- Nothing teaches the controls. You did not know that sprint is the Shift
  key.
- A driving lesson is passed only by one clean run faster than Brian. You and
  Gratian have not passed one on the keyboard, and Brian's Hairpin Lesson
  stands in front of the rest of the Kogane story. My card to drive every
  lesson by hand on the keyboard (LESSONS-V2-FINISH) is still waiting on the
  board.

The audit's sections 4 to 7 have the rest.

**What gets built.**

- **2a. Every action has a name.** One table is the only place where a key,
  button, pedal or stick is read. The game asks for "walk", "use", "draw",
  "next item", and never for a key. An action also has an amount, so a
  pedal pressed half way gives a walking pace and a key gives full pace.
- **2b. Every connected controller is read, and each control is set on a
  setup screen.** "Press what you want for sprint." "Turn what steers, fully
  left, then fully right." The screen records the direction, the centre and
  the range. The choices are saved on the laptop for that device, outside any
  career. The checks use a pretend wheel and a pretend joystick, so this is
  built and tested before the real ones arrive.
- **2c. Two complete sets, each enough alone:** keyboard with mouse, or
  wheel, pedals and joystick. No set needs a piece of the other, and no part
  of the game is left out. The driving lessons, the Lab and the town builder
  can all be worked from the wheel and joystick. The mouse still works in the
  Lab. The ordinary game pad keeps working, because it is set up the same
  way.
- **2d. Prompts take the control's name from the table,** for the set in use.
  On the keyboard a prompt reads "Hold F to get out". On the wheel it names
  the button you chose. A prompt appears at the moment it is needed and then
  goes. A test fails when a line of on-screen text names a key by hand.
- **2e. Menus that stay put.**
  - A conversation that stays open, with an amount for each row. Up and down
    set it, limited by what you have, and one confirm moves the lot.
  - Panels that change in place. After a purchase the list stays where it
    was and the highlight stays on the same row.
  - Every menu and conversation is worked with four directions, confirm and
    back, from either set. On the wheel, two buttons step to the next and the
    previous thing that can be chosen, as Tab does on the keyboard. The arrow
    keys move the highlight.
- **2f. A controls card that is called up, and no key hints standing on the
  playing screen.** One control on every set is kept for the card
  everywhere: H on the keyboard, one button on the wheel, one on the
  joystick. The card is made from the table, so it is always complete, and it
  opens in the helicopter and the fire truck too. The standing hints are
  removed: the line "ESC PAUSE · H HELP", the strip of ski keys and the key
  caps on the helicopter's bar.
- **2g. A real wheel in a car.** The wheel's angle goes to the steering with
  none of the keyboard's smoothing. A setting says how much rotation gives
  full steering. The car's physics do not change. In the helicopter, lift
  follows the slider's position.
- **2h. The 11 recorded lines that name a key** are reworded to name the
  action and recorded again.
- **2i. Short courses that teach the controls.** The setup screen offers a
  list, a few minutes each:
  - the steering wheel in a race;
  - the wheel in the Scrapdome;
  - the wheel with weapons;
  - the joystick in the helicopter;
  - pedals and joystick on foot.

  The keyboard and mouse get the same courses. In a course you do each thing
  once, with its control named on screen, so nothing has to be discovered.
  The helicopter's four flying lessons already exist and become the
  joystick's course.
- **2j. Driving lessons that can be passed on either set.** First I drive
  every lesson by hand on the keyboard, which is the card I owed, and find
  out why a pass is out of reach. I recommend this repair: a clean run that
  hits every braking point passes the lesson, and a run faster than Brian
  earns gold. A lesson then teaches, and Brian's time is the prize, on the
  keyboard and on the wheel alike.

**Running while aiming, and the layout I propose for the wheel and
joystick.** The pedals are the legs and the joystick aims. Every control is
set on the setup screen, so any of this can be changed there without new code.

| | In a car | On foot | Helicopter | Menus, lessons and the Lab |
|---|---|---|---|---|
| Wheel | Steer | Not used | Not used | |
| Accelerator | Accelerate | Walk; to the floor is sprint | | |
| Brake | Brake, reverse | Step back | | |
| Paddles | Gears | Previous and next item on the belt | | Previous and next thing |
| Wheel's buttons | Boost, camera, weapons, leave the car | Jump, use, draw and put away | | Its direction pad, confirm and back |
| One wheel button, kept for it everywhere | The controls card | The controls card | The controls card | The controls card |
| Stick, left and right | | Turn | Tilt | |
| Stick, forward and back | | Look up and down | Tilt | |
| Twist | | Sidestep | Turn the nose | |
| Slider | | | Lift | |
| Trigger | | Use what is in hand | Hook; hold to pour | Confirm |
| Thumb button | | Aim | Autopilot | Back |
| Thumb switch | | | Camera | Directions |

**By Christmas.** These have to be ready, so that nothing is reprogrammed
when the boxes are opened:

- 2a for the car, on foot and the helicopter;
- 2b and 2c for those three and for the driving lessons;
- menus worked from either set;
- the controls card and prompts for the car, on foot and the helicopter;
- the courses for the wheel and for the joystick;
- driving lessons that can be passed.

These can follow: the Lab, the remaining prompts area by area, the voice
lines, the machines, and last the town builder, which is off for players.

One sitting with the real hardware is still needed, to set the wheel's
rotation, the pedals' travel and the stick's centre, and to find out in what
order the browser lists each device's controls.

**Not promised:** road feel through the wheel. A browser's ordinary
controller feature cannot send it. The wheel can centre itself through
Thrustmaster's own Windows settings.

**Upstream.**

- A new action is added to the table and nowhere else. Prompt text uses the
  action's name.
- One new design page, `docs/CONTROLS.md`, holds the layout. `MACHINES.md`
  already promises a setup screen for any device; this is that screen, made
  general.
- A new kind of play comes with its course, as it comes with its prompts.

**Downstream: what else is affected.**

- **The released game.** The car, the arena fights on foot, the helicopter,
  the driving lessons and the Scrapdome yard all change underneath. Keyboard
  play has to stay exactly as it is, and the recorded replays prove that.
  This part needs a release.
- **What a driving lesson asks.** If the repair in 2j is right, passing
  changes from "faster than Brian" to "clean and on every braking point".
  Passes already saved are kept.
- **The Lab.** Its lessons use dragging and clicking. Each thing that is
  dragged also gets steps left and right, so the wheel's buttons can work it.
- **Tests.** 78 test files touch controls and 32 check the exact words of a
  prompt. Each is rewritten on purpose, and each card names the ones it
  changes.
- **The 57 scripts that press keys to drive the game** keep working, because
  the keyboard keys stay.
- **Saves.** The control settings are a new saved item on the laptop. No
  career is read or changed.
- **Ratchet's shops save what you trade,** so the amount picker there gets
  an independent review.
- **Typing a name** (a hen, your ground, a new player) still needs the
  keyboard. I would add a short list of ready names to pick from.
- **Mouse-only screens** get directions and confirm: the helicopter's job
  board, the pilot's map, the Deep's buttons and the Bowl's weapon choice.
- **Work already being built.** Text across the whole game is changed. The
  change is made one area at a time, after the cards being built in that area
  have been merged.
- **Pages that disagree with the code** are corrected at the same time:
  `HELI_FIRE.md`, `MACHINES.md`, `CREW.md`. The README's controls table is
  corrected at the release.
- **The Bowl's tow hook and aimed missile,** both waiting on the board, are
  built on named actions and not on keys.

**Removed.** The machines' setup screen that no screen opens; the standing
key hints; the menu's stale camera tip; a dozen action names nothing uses;
every hand-typed key name.

**Proved when** I have played a race, a driving lesson, a fight on foot, a
helicopter job and a trade in Ratchet twice over: once on the keyboard and
mouse alone, and once on the pretend wheel and joystick alone. At Christmas
you and Gratian do the same on the real ones.

## Step 3. Empty hands and one belt

**What is wrong.** The rocket launcher is in hand from the first step. Four
separate rules, one for each place, hide or lower it, and they disagree. That
is why a click fired a flamer you could not see.

**What gets built.**

- **Hands are empty on foot.** One control draws, and the same control puts
  away.
- **One belt holds weapons and tools:** the rocket launcher, the wrench, the
  crew member's own gear, the hammer, and whatever a story hands you (tongs,
  pot, brand). Previous and next move along it. 1, 2 and 3 still pick
  directly.
- **Only the thing visibly in the hand can be used.** With the hammer you
  build, with the wrench you repair, with the brand you swing. With empty
  hands a click does nothing.
- **A drawn weapon is noticed.** Townspeople react and some refuse to deal.
  Guards raise the alarm sooner. The game already counts what people in
  Ratchet have noticed, and a drawn weapon is added to that count.
- **In an arena fight** the last weapon used comes out when you leave the
  car, because you leave the car there in order to fight.
- **The click that gives the mouse back to the game never fires.**
- **Rockets.** The count shows, the reload is seen in the hands, and the
  screen says where to get more.

**Upstream.** The four rules become one. A new weapon or tool is one entry
on the belt: its name, how the hand holds it, and what using it does.

**Downstream.**

- **Night 1, Night 2, Home Ground and open land.** The special rule for each
  is removed. Their tests check for today's behaviour and are rewritten on
  purpose.
- **Home Ground.** Building is hold B today. It becomes: draw the hammer,
  then use. B stays as a shortcut for drawing the hammer.
- **The three released arena fights on foot** play as they do today, through
  the arena rule. This part needs a release.
- **The hands themselves.** Each belt item needs a way of being held.
  Today's arms have no elbows and were posed for a wrench. New holds use
  today's grips until step 6 gives the arms elbows.
- **The watchtower.** Only the rocket launcher can be used up there, as
  today.

**Removed.** The four separate rules, and the "put away" mark in Night 1
that no code reads.

**Proved when** I have walked into Tin Town with empty hands, drawn a
weapon, and seen people react; and fought an arena round that feels as it
does today.

## Step 4. Fights and harm, with consequences

**What is wrong.** By my own design for the Everburn, nobody loses health on
either side. The Ash Men are not solid, their legs do not move, and a swing
of the brand shows nothing. The thrown-ash sound plays where you stand, not
where the thrower stands. A man hit by the car goes 30 m straight up, out of
view. Townspeople and named characters have no health at all.

**The mark for blood.** Your words: a small pool of blood and a little
realism are fine, and gratuitous gore is not. A man who is shot goes down, as
in Bond 007 on the N64. Nothing spurts, and no body comes apart. About PG.

**Opponents.** One result for each way of hitting an Ash Man:

| Hit by | What you see |
|---|---|
| The brand | A swing you can see. He goes down flat with a small pool of red, as the animals do |
| The flamer | He thumps and poofs into an ash cloud |
| The car | A burst of ash and dust and a thump at the hit. He is flung low and far along the car's path, in view, and bursts into a firework at the far end |

- **The Ash Men.** They are solid, they walk, and they strike at arm's
  length. The ash they throw is a sack you can see coming, and the sound
  comes from the thrower.
- **You take damage, always.** A sack that lands hurts and can put the brand
  out. A player who is knocked down wakes at the hearth, which the game
  already does.
- **A lamp shows when an Ash Man is smothering it.**
- **Easy is won about six times in ten.**

**Everyone else can be hurt too.** Gratian will test this on purpose.

| Who | Hit by the car | Shot or beaten | Killed |
|---|---|---|---|
| An opponent | Flung far, with the firework | Goes down, as in the table above | Yes |
| One of your own people who is not a main character | Bumped out of the way, and may be injured | Injured. It takes several shots or blows. The person runs away and goes for medical help | Can be killed. The first killing brings a warning. The second gets you thrown out of Tin Town |
| A main character (Cinder, Rell and the others marked on the cast list) | Bumped out of the way, never run down | Injured, and gets medical help | The mission is failed |

- **The warning.** Cinder on the radio, or Auntie Solder aloud, in alarm:
  what are you doing? Do that again and you will be thrown out of Tin Town.
- **Mission failed.** The screen goes dark red, fades to grey and reads "You
  have failed your mission." The player starts again from the last save.
  Nothing done since that save is kept, and no character remembers it.

**Upstream.**

- One fight rule for people on foot is used in every story. A new kind of
  enemy is a row in a table: how fast, how tough, what it throws.
- Every person has health. The cast list of step 5 marks the main
  characters.

**Downstream: what else is affected.**

- **The same rule is used at** Night 1's lamp, Night 2's scout and chase,
  Light the Town in the Everburn, the fight at the wall in Ratchet, and the
  raids on Home Ground. All of them improve at once.
- **Their tests check for no damage.** Each is rewritten on purpose, and the
  proofs that Easy can be won are run again.
- **A car meets a person differently.** Today a car that meets a townsperson
  is stopped as if by a post. The person is bumped aside instead, so every
  road through Tin Town is driven again.
- **A person the story needs may be injured and away.** I recommend that an
  injured main character still keeps a story appointment, bandaged. I check
  each night's steps against this.
- **The count of killings is saved,** so quitting does not clear a warning.
  This touches saves and gets an independent review.
- **Thrown out of Tin Town.** The hearth in Tin Town is where the open land
  is saved today, so this part waits for step 8.
- **A man hit by a car is in the released game.** That part needs a release
  and its frame check.
- **What a brand earns** does not change.
- **The rules page** gets the first of the two lines under "Your answers".

**Proved when** I have done each of these by hand in the real game: fought
Night 1's lamp and Night 2's scout and lost at least once on Medium; bumped a
townsperson with the car; shot one; killed two; and killed a main character.
Pictures of each result go to you.

## Step 5. People seen close, and one body for each named character

**What is wrong.** The checks so far measured joins, and the reviews were
made from small standing pictures taken outside the game. I merged both body
repairs with my own look in the game still owed. About 30 bodies are shared
among more than 60 named characters, and no check compares a character with
the body given to it.

| Character | Bodies today |
|---|---|
| Dot | A bearded man in Night 1; a woman cook on the Mall road |
| Clinker | A coat in Night 1; flat boards everywhere else |
| Captain Imre | Three different bodies |
| Mr Penny, Gasket, Pim | Two different bodies each |
| Moss | Three different stand-ins |

**What gets built.**

- **A camera stand in the real game.** It photographs each person at talking
  distance, at rest and at the far point of every movement, and photographs
  your own view of each thing you carry.
- **Two measured checks.** Turning an arm must move no part of the hip or
  leg. No photograph's backdrop may show on a body.
- **A cast list.** One entry for each named character: sex, age, build,
  clothes, one body, and whether the character is a main character. The game takes the body from the list, so a
  character cannot be given two, and a test fails when two named people
  share one. Unnamed people in a crowd may share.

**Upstream.** I judge every later people card from the stand before it is
merged. A story's text names a character, and the body comes from the cast
list.

**Downstream.** The first sheet of today's cast will show more faults than
the ones you named. It goes to you with a count of who needs a body. I expect
about 35.

**Proved when** you have the first sheet.

## Step 6. One recipe for people, chosen by trial, then the rebuild

**What is wrong.** People are built six different ways. In every one the
builder starts from flat photographs of someone standing with arms at the
sides, and has to guess which part of the picture belongs to which limb. The
guess holds while the person stands still and fails when a limb moves. After
fourteen rounds of repair on the crew bodies this cause is still in place.

**The trial.** Auntie Solder, Cinder and the arms that hold the pot are each
built two ways.

| | A: carve from photographs, arms held out | B: a jointed body, dressed from photographs |
|---|---|---|
| How | Photograph each person with arms away from the body. Build each limb as its own jointed part | Start from a free human body with correct joints, elbows and fingers. Fit it to the photographs and dress it in the photographed clothes |
| For it | Keeps today's gritty photographed look | Limbs cannot share parts. The rescue people, the skiers and Brian already start this way. Cheaper for each new character |
| Against | Each character is carved afresh. Hands and elbows remain hard | It may look smoother and less gritty than today |

I expect B to win for people seen close. I do not know whether B keeps the
gritty look, and the trial is how I find out. In the trial I also measure
what one new character costs, because about 35 are needed. Pictures from the
camera stand, side by side with today's, go to you with my pick.

**Whichever wins, the new bodies must keep** today's joint names, movements,
hand grips and size limits. Then the game's code, the driver's seat in each
car, the card art and the frame cost stay as they are.

**The rebuild,** in the order the player meets people: Night 1's cast, the
arms that carry, the Ash Men, Night 2's cast, then every character who
borrows a body today.

**Upstream.** Six recipes become one. It is written into the art page
(`docs/ART_LINE.md`) together with the first character made with it.

**Downstream.**

- **The crew's bodies and the first-person hands are in the released game.**
  Their replacements need a release and its frame check.
- **Crew cards, portraits and the driver in each car** use the same bodies
  and are looked at again.
- **Building models is heavy work for the laptop.** One model job runs at a
  time.
- **The free base body's licence** is named on the card, as the rules ask.

**Removed.** Each old kit is deleted when its replacement lands. Nothing
old is kept beside the new.

**Held until the verdict:** CREW-BODY-TRUE and STORY-PEOPLE-OUTFITS.

**Proved when** you have picked from the trial's pictures, and then, for
each rebuilt person, the camera stand's sheet shows one whole person of the
right sex whose limbs move alone.

## Step 7. New weapons

Built after the belt exists. Each is one entry on the belt, its rule, and
its look drawn in code.

- **Bop gun.** A weight on a cord that knocks a man down and reels back. It
  never runs out. Its cost is the reel-in time and its short reach.
- **Taser.** A stun at arm's length, with a charge that refills slowly.
- **Rocket launcher.** Rare and loud. It draws more attention than anything
  else on the belt.

## Step 8. Save points away from Tin Town

**What is wrong.** The open land is saved at the hearth in Tin Town. After
half an hour of finding things at the far end of the map, the player has a
drive of about seven minutes back before anything is kept.

**What gets built.**

- **Save points at the major stops.** I propose Home Ground, Ratchet's gate,
  the outposts, each camp the player has found, and the far end of each road.
- **Arriving at one saves the game,** and a small notice says so. No menu.
- **Two ways back in.** A player who quits at a save point and comes back is
  offered "Carry on from" that place, or "Start in Tin Town". As you said,
  the second is a free ride home.
- **Mission failed** (step 4) starts again from the last save point.

**Upstream.** The card for a new place names its save point.

**Downstream: what else is affected.**

- **Saves.** A career saved today opens exactly as before, at the hearth in
  Tin Town. The change gets an independent review. Checks use storage that
  lives in memory only, and no real player's save is read.
- **A job in progress.** I recommend that a save point keeps what has been
  found and earned, and that a job in progress starts again from its
  beginning.
- **The drive home can be skipped,** and any raiders on that road with it.
  That is intended.
- **Step 4** uses a save point outside the gate for a player who has been
  thrown out.

**Proved when** I have saved at a far point, quit, and come back both ways.

## Order

| When | World | Controls | People |
|---|---|---|---|
| First | Step 1 on Night 1 | 2a and 2b. My hand drive of every driving lesson | Step 5: camera stand and first sheet |
| Next | Step 1 on Night 2, Tin Town, Home Ground. Step 8 | 2c, 2e, 2f, 2i, 2j; prompts for car, foot, helicopter | Step 5: cast list. Step 6: the trial |
| By Christmas | Step 1 on Ratchet and the sites | A release of the controls, the courses and the lessons. The hardware sitting follows | Your pick from the trial |
| After | Step 4 | 2g tuning, the Lab, 2d for the rest, 2h, the town builder. Step 3, then step 7 | Step 6: the rebuild |

In all this is roughly 45 cards. Every card is cut so that the game is
better for that card alone. Nothing waits for the whole plan. No new night or
place is carded until the first parts of steps 1 and 2 are merged, and cards
already being built are finished as planned.

## What could go wrong

| Risk | What catches it |
|---|---|
| The real wheel or joystick behaves differently from the pretend one | The setup screen records whatever the device reports. The sitting with the hardware is in the plan |
| A course is unfinished at Christmas | The setup screen and both sets come first. A course is added afterwards without touching what works |
| A driving lesson still cannot be passed on the keyboard | I drive each one by hand on the keyboard before and after the repair |
| Recipe B loses the gritty look | That is what the trial is for. A is the fallback |
| A newly solid thing blocks a route nobody checked | Every route is walked in the reach check. I walk each night by hand |
| A person the story needs is injured, or the player is shut out of Tin Town with nothing to do | An injured main character keeps story appointments. The way back into Tin Town is always open through amends, and save points stand outside the gate |
| The change to prompts collides with story work being built | It is made one area at a time, after that area's cards have been merged |
| A keyboard player feels a difference after the controls change | The recorded replays must match exactly before the release |
| The plan grows as your notes keep coming | New notes are sorted into these eight steps, or become a ninth |

## How each step is judged

By play in the real game with my own hands, by pictures taken in the real
game with its screens up, and by your try before Gratian sees anything new.
A passing script is not proof that a thing is worth playing.

## For builders

This section uses the code's own names. The audit page's final section lists
the files for every finding below.

**Step 1.** Extend `tools/ships-outlines.mjs` and
`tools/iron-line-outlines.mjs` into one outline tool that also instantiates a
look module (`src/world/night-1-look.js`, `night-2-look.js`, the site looks)
in Node and cuts boxes from its meshes; exact-match tests after the pattern
of `tools/test-ships-scene.mjs:58`. Walking solids are a second grid beside
`SCABLANDS_SOLIDS` in `src/world/scablands-solids.js`; `nearbyObstacles` in
`src/onfoot.js` reads it for the fighter and `solidGrid.movers` reads it for
foot movers. Car solids, `WHEEL_HEIGHT` and world signatures stay as they
are. `stepReach` (`src/world/jobs/steps/reach.js`) gains a clear-path
condition. Reach check: a flood fill per job from each foot start to every
`reach`, `talk` and interact site, replacing the partial one in
`tools/test-night-1.mjs` near 695; `tools/test-night-2.mjs` stops
teleporting the fighter. `setTownPeople` rows join `near()`. Open design
question to settle in the first card: how a look module marks an exception
(a `userData` mark on the mesh is my recommendation).

**Step 2.** `src/input-contexts.js` stays the single table and gains device
bindings and analogue values. `_readGamepad` (`src/app.js:3100`) reads every
pad. `src/input-setup.js` is generalised (actions, sign, centre, range, one
record per `pad.id`) and mounted from the menu and the pause card; the key
`duel_machine_input_v1` is retired. The 14 play files that read keys
directly move first (list in the audit). Prompt strings take a control name
through one formatter; a test scans `src/` outside `src/lab/` for hand-typed
key names. Talks: a new `amounts` phase in `src/story/talk.js` and
`talk-view.js`, used by `packMenu` and `menuShop`
(`src/world/open/wall-town-trade-rule.js`); `packTownBasket` already takes an
`amount`. Yard panels: keep `scrollTop` and focus across
`ui['modal-layer'].innerHTML` in `src/screen-router.js:565`, or update in
place. Wire `menu-confirm` and `menu-back`. Wheel: bypass
`createKeyboardSteering`, add a rotation-to-lock setting; `sim-driving.js`
is not changed. Helicopter: an absolute-lift mode in `heliControls` for a
slider. `controlsHelp` (`src/controls-help.js`) is generated from the table.
Locks: `input` for the table and `app.js`; one lock per prompt area.

**Step 3.** `src/onfoot-weapons.js`: `selected` starts empty; one belt list
replaces `GEAR`; the lowered and holstered cases at 300-318 and
`openWeaponLowered` are deleted; `night1.holstered` is deleted. The
mousedown at `src/app.js:3275-3284` stops setting `fire` when it requests
the pointer. Arena rule keyed on `canLeaveCar` arena modes
(`src/onfoot-transition.js:20`). "Seen armed" joins the noticing counts in
the wall-town rules.

**Step 4.** `stepBrandAsh` and `BRAND_RULE` in
`src/world/jobs/brand-rule.js`; `applyBrandRequest` and `moveJobRaiders` in
`src/arena/modes/world-job.js`; drawing in `src/world/brand-ash-view.js` and
`src/onfoot-figures.js` (walk steps are never advanced today); the stain
after `src/wildlife-view.js:23-71`; flight in `src/raider-flight.js`
(`launchRaider`, switch `raider-flight` is on) and its launch sound alias in
`src/sound-bank.js`; cue position for `world.ash.throw`.

**Step 5.** Camera stand as a browser scenario under `tools/scenarios/`,
sheets in `docs/board/looks/people/` with one current sheet per character.
Cast list as one data file read by `sourceFor` in
`src/world/story-people-view.js` and by `PROFILES` in
`src/world/jobs/story-people.js`.

**Step 6.** Today's six ways: `tools/blender/crew-fighters.py`,
`story-walkers.py` (with `open-figures.py`, `open-figures-2.py`),
`scablands-folk.py`, `night-1.py`, `town-walkers.py`, `rescue-people.py`;
hands in `first-person-gear.py`. Kits: `photo_model.py`, `hull_model.py`,
`photo_carve.py`. The crew rig has 17 bones and 12 clips; the hands have 35
joints and no elbows.

**Models for Codex.** Astra: step 1, 2g, the drawn parts of steps 3 and 4,
step 7's looks. Sol: the rest of step 2, the rules of steps 3, 4 and 7, the
cast list's data.

**Added from Kyle's answers.** Lessons: `DRIVE_LESSON_STEPS` in
`src/lessons/drive-lessons.js:27-30`; `beat` uses the rule `clean-and-faster`
and `your-turn` uses `clean-and-checks-or-faster`; the story lock is in
`src/story/story-ui.js:62-67`; the owed card is
`docs/board/cards/LESSONS-V2-FINISH.md`. Standing hints:
`src/screen-hud.js:79`, the ski strip from `skiControlsHelp`, key caps in
`src/heli/heli-ui.js:292-294`. Harm: no health exists in
`src/world/jobs/story-people.js`, `src/world/open/parts/people.js` or
`src/world/open/routine-rule.js`; story people are grid solids through
`setStoryPeople` (`src/arena/modes/world-job.js:469-472`); the failure screen
belongs with `src/screen-results.js`. Saves: `settleOpenHearth` and
`settleOpenWorld` in `src/world/open/open-save.js`, `bankOpenHearth` in
`src/story/ledger-save.js`, version `OPEN_RECORD_VERSION`. Step 8 goes to
Sol. When this page is deleted at carding, Kyle's answers move in his words to
the cards and to the design pages that use them.
