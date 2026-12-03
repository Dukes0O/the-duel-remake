# Foundations before more story: plan of 3 December 2026

For Kyle, from Claude. This is the plan from your notes of 3 December on
Nights 1 and 2, from this conversation, and from the audit of what the player
can do ([audit-2026-12-03-player-actions.md](audit-2026-12-03-player-actions.md)).
Nothing in it has been started and no card exists for it. Delete this page
once its steps are on the board or turned down.

## The plan in one view

Seven faults each come from one shared place, so each has been repaired again
in every new night. I propose to repair each one once, at its source.

| Step | Repair once | What you saw | Built by |
|---|---|---|---|
| 1 | Solid unless marked otherwise | Walking through solid things in every night and level | Codex (Astra), from my design |
| 2 | Controls by name, two complete sets, menus that stay put | Sprint nobody is told about; menus that flash and reset; the wheel and joystick | Codex (Sol, and Astra for wheel feel), from my design |
| 3 | Empty hands and one belt | The rocket launcher always in hand; no way to put a weapon away | Codex, from my design |
| 4 | Fights with real damage | Ash Men you cannot touch, hurt or be hurt by; men shot straight up out of view | Codex, from my design |
| 5 | People seen close, and one body for each named character | Dot as a bearded man; Auntie Solder with a man's face; Moss as a girl | Claude |
| 6 | One recipe for people, chosen by trial, then the rebuild | Cinder's arm with hip and leg attached; Clinker's ghost; arms bent like legs | Claude, with Codex for the rebuild |
| 7 | New weapons | Bop gun, taser, rockets that say how to restock | Codex, from my design |

**Three lines of work can run side by side**, because each is in different
files:

- **World:** step 1, then step 4.
- **Controls:** step 2, then step 3, then step 7.
- **People:** step 5, then step 6.

Step 3 is built on the first part of step 2, so that the new controls are not
written twice. Step 4 is built on step 3's rule that only the thing in the hand
can be used. Nothing else waits on anything else.

**Christmas is 22 days away and is the only date in the plan.** It belongs to
step 2. The section "By Christmas" under step 2 says what has to be ready and
what can follow.

**Most of this sits behind switches that are off for players** (the Scablands
story, Home Ground, Ratchet). Those parts are merged as soon as their own
checks pass, and I play them on the merged game. Six parts are in the released
game and need a release with its full checks:

- how the car, the fighter and the helicopter read their controls;
- the panels of the Scrapdome yard and the garage;
- the help card;
- the weapon in hand in the three arena fights on foot;
- a man hit by a car;
- the crew's bodies and the first-person hands.

## What needs your word

Everything else in this plan is mine to decide, and I will tell you what I
decided. These five are direction.

1. **Three recorded lines are the opposite of what you told me.** I will not
   change the rules page without your word.

   | Where | Today | What you said on 3 December |
   |---|---|---|
   | Rules page, "Over the top on purpose" | "People fly comically far, without gore." | A man hit by a car is flung far and bursts into a firework, in view. An Ash Man can be blasted flat with a small pool of red, as the animals are. |
   | Rules page, "Art and sound" | "Keep the current crew, first-person hands and Rustwall." | Every named character has one body, uniquely that character's, used throughout the story. |
   | The Everburn's card (my own design) | "Nobody dies on the screen" and nobody loses health | No risk, no reward. I will change this one myself. |

2. **Who can be struck down.** I recommend: Ash Men and raiders in a fight,
   and nobody else. Townspeople and named characters cannot be hurt by the
   player.

3. **The keys Gratian already knows.** Two ways to go:
   - **Keep every keyboard key as it is** and repair only the outright
     faults: A and D steer a car as well as the arrows, the map stops muting
     the sound, and the help card opens everywhere. Gratian relearns nothing.
     The keyboard stays uneven from place to place, but every prompt names
     the right key.
   - **One tidy keyboard layout,** the same job on the same key everywhere.
     It is cleaner for a new player, and Gratian relearns about six keys.

   I recommend keeping the keys. The wheel and joystick set is new, so on
   that set I can give the same job the same control everywhere from the
   first day.

4. **Two desk parts keep the mouse and keyboard.** The Lab does by your
   decision. I recommend the same for the town builder, which is worked by
   dragging on a map. Everything else becomes playable on the wheel and
   joystick alone.

5. **No new night or place is carded until the first parts of steps 1 and 2
   are merged.** Every night built before then comes with hand-kept solid
   things and hand-typed key names that have to be converted afterwards.
   Cards already being built are finished as planned. Day 3, Day 4 and Night 5 already wait for
   your play of Nights 1 and 2.

One more thing is waiting now. The card CREW-BODY-TRUE is ready for Codex to
start. Under it Codex would repair crew bodies with the recipe that is on trial
in step 6. I would hold it, and STORY-PEOPLE-OUTFITS with it, until the trial's
verdict. I have not touched the board.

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

## Step 2. Controls by name, two complete sets, menus that stay put

**What is wrong.** The game reads one ordinary game pad. 29 files read the
keyboard on their own. 414 lines of text name a key by hand. No menu has an
amount picker, and no menu works from a controller. The audit's sections 4 to
7 have the detail.

**What gets built.**

- **2a. Every action has a name.** One table is the only place where a key,
  button, pedal or stick is read. The game asks for "walk", "use", "draw",
  "next item", and never for a key. An action also has an amount, so a
  pedal pressed half way gives a walking pace and a key gives full pace.
- **2b. Every connected controller is read, and each control is set on a
  setup screen.** "Press what you want for sprint." "Turn what steers, fully
  left, then fully right." The screen records the direction, the centre and
  the range. The choices are saved on the laptop for that device, outside any
  career. The
  checks use a pretend wheel and a pretend joystick, so this is built and
  tested before the real ones arrive.
- **2c. Two complete sets, each enough alone:** keyboard with mouse, or
  wheel, pedals and joystick. No set needs a piece of the other. The ordinary
  game pad keeps working, because it is set up the same way.
- **2d. Prompts take the control's name from the table,** for the set in use.
  On the keyboard a prompt reads "Hold F to get out". On the wheel it names
  the button you chose. A test fails when a line of on-screen text names a
  key by hand. About 350 of the 547 mentions are outside the Lab.
- **2e. Menus that stay put.**
  - A conversation that stays open, with an amount for each row. Up and down
    set it, limited by what you have, and one confirm moves the lot.
  - Panels that change in place. After a purchase the list stays where it
    was and the highlight stays on the same row.
  - Every menu and conversation is worked with four directions, confirm and
    back, from either set. The arrow keys move the highlight.
- **2f. A help card made from the table.** It is always complete and it
  opens everywhere, including the helicopter and the fire truck.
- **2g. A real wheel in a car.** The wheel's angle goes to the steering with
  none of the keyboard's smoothing. A setting says how much rotation gives
  full steering. The car's physics do not change. In the helicopter, lift
  follows the slider's position.
- **2h. The 11 recorded lines that name a key** are reworded to name the
  action and recorded again.

**Running while aiming, and the layout I propose for the wheel and
joystick.** The pedals are the legs and the joystick aims. Every control is
set on the setup screen, so any of this can be changed there without new code.

| | In a car | On foot | Helicopter | Menus |
|---|---|---|---|---|
| Wheel | Steer | Not used | Not used | |
| Accelerator | Accelerate | Walk; to the floor is sprint | | |
| Brake | Brake, reverse | Step back | | |
| Paddles | Gears | Previous and next item on the belt | | |
| Wheel's buttons | Boost, camera, weapons, leave the car | Jump, use, draw and put away | | Its direction pad, confirm and back |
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
- 2b and 2c;
- menus worked from either set;
- prompts for the car, on foot and the helicopter.

These can follow: the remaining prompts area by area, the voice lines, and
the machines.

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

**Downstream.**

- **The released game.** The car, the arena fights on foot, the helicopter
  and the Scrapdome yard all change underneath. Keyboard play has to stay
  exactly as it is, and the recorded replays prove that. This part needs a
  release.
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

**Removed.** The machines' setup screen that no screen opens; the menu's
stale camera tip; a dozen action names nothing uses; every hand-typed key
name outside the Lab.

**Proved when** I have played a race, a fight on foot, a helicopter job and a
trade in Ratchet twice over: once on the keyboard and mouse alone, and once
on the pretend wheel and joystick alone. At Christmas you and Gratian do the
same on the real ones.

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

## Step 4. Fights with real damage

**What is wrong.** By my own design for the Everburn, nobody loses health on
either side. The Ash Men are not solid, their legs do not move, and a swing
of the brand shows nothing. The thrown-ash sound plays where you stand, not
where the thrower stands. A man hit by the car goes 30 m straight up, out of
view.

**What gets built.** One result for each way of hitting an Ash Man:

| Hit by | What you see |
|---|---|
| The brand | A swing you can see. He goes down flat with a small pool of red, as the animals do |
| The flamer | He thumps and poofs into an ash cloud |
| The car | A burst of ash and dust and a thump at the hit. He is flung low and far along the car's path, in view, and bursts into a firework at the far end |

- **The Ash Men.** They are solid, they walk, and they strike at arm's
  length. The ash they throw is a sack you can see coming, and the sound
  comes from the thrower.
- **You take damage.** A sack that lands hurts and can put the brand out. A
  player who is knocked down wakes at the hearth, which the game already
  does.
- **A lamp shows when an Ash Man is smothering it.**
- **Easy is won about six times in ten.**

**Upstream.** One fight rule for people on foot is used in every story. A
new kind of enemy is a row in a table: how fast, how tough, what it throws.

**Downstream.**

- **The same rule is used at** Night 1's lamp, Night 2's scout and chase,
  Light the Town in the Everburn, the fight at the wall in Ratchet, and the
  raids on Home Ground. All of them improve at once.
- **Their tests check for no damage.** Each is rewritten on purpose, and the
  proofs that Easy can be won are run again.
- **A man hit by a car is in the released game.** That part needs a release
  and its frame check.
- **What a brand earns** does not change.
- **The rules page** needs the change under "What needs your word", item 1.

**Proved when** I have fought Night 1's lamp and Night 2's scout by hand,
lost at least once on Medium, and sent you pictures of all three results from
the real game.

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
  clothes, and one body. The game takes the body from the list, so a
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

## Order

| When | World | Controls | People |
|---|---|---|---|
| First | Step 1 on Night 1 | 2a and 2b | Step 5: camera stand and first sheet |
| Next | Step 1 on Night 2, Tin Town, Home Ground | 2c, 2e, 2f; prompts for car, foot, helicopter | Step 5: cast list. Step 6: the trial |
| By Christmas | Step 1 on Ratchet and the sites | A release of the controls. The hardware sitting follows | Your pick from the trial |
| After | Step 4 | 2g tuning, 2d for the rest, 2h. Step 3, then step 7 | Step 6: the rebuild |

In all this is roughly 35 cards. Every card is cut so that the game is
better for that card alone. Nothing waits for the whole plan.

## What could go wrong

| Risk | What catches it |
|---|---|
| The real wheel or joystick behaves differently from the pretend one | The setup screen records whatever the device reports. The sitting with the hardware is in the plan |
| Recipe B loses the gritty look | That is what the trial is for. A is the fallback |
| A newly solid thing blocks a route nobody checked | Every route is walked in the reach check. I walk each night by hand |
| The change to prompts collides with story work being built | It is made one area at a time, after that area's cards have been merged |
| A keyboard player feels a difference after the controls change | The recorded replays must match exactly before the release |
| The plan grows as your notes keep coming | New notes are sorted into these seven steps, or become an eighth |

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
