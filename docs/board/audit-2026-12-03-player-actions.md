# What the player can do: audit of 3 December 2026

For Kyle, from Claude. You asked for this after your notes on walking through
solid things, the weapon that is always in hand, the menus that jump, and the
wheel and joystick that arrive at Christmas. This page records what the game
does today. I propose nothing here; the plan comes after you have read it.
Delete this page once its findings are on the board or turned down.

## How I looked

- Six helpers read the code as it stood on 3 December (commit 8c660308c), one
  each for: on foot; cars and trucks; the helicopter, skis, the Deep, machines
  and the Lab; menus and screens; the control code and the words on screen;
  solid things.
- I checked in the code myself every finding in "The short version".
- I searched the web for what a browser can do with the two controllers.
- Not done: nobody played the game for this audit. Every finding comes from
  reading code. The wheel and joystick have not arrived, so nothing about them
  is tested. Solid things inside the arenas were not read in depth.

Home Ground, Ratchet (Under the Wall), Deck Town, the mission board and the
story with choices are switched off for players today. Rows that depend on one
of them are marked with a star (*).

## The short version

1. **A person on foot can do more than the screen says.** Sprint is hold
   Shift, and only the help card and one arena card say so. The burst is hold
   X, taught by one prompt on Home Ground. Ladders work in three places under
   three different rules. Nobody can crouch, swim, or stand on a solid thing.
2. **The rocket launcher is in hand from the first step.** No key draws a
   weapon or puts one away. Four separate rules, one per place, hide or lower
   it. Rockets come back only at the car, from a salvage crate, or when a job
   hands them out.
3. **A car steers on the arrow keys only.** W and S accelerate and brake, but A
   and D do nothing in a car. There is no handbrake, no clutch, and no key that
   puts a stuck car back on the road.
4. **The same job has a different key from place to place.** "Use this" is F,
   H, Space, E, B or Enter. "Change between driving and working" is Tab in the
   Dig and B on Home Ground. The map is M in the Scablands and N in the
   helicopter, and M also mutes the sound in the same press.
5. **No menu in the game has an amount picker.** Packing, selling and buying
   move one item per choice. Each choice closes the conversation and opens a
   new one, which is the flashing you saw. The Scrapdome yard draws its whole
   panel again after every purchase and starts at the top. Eleven other screens
   are drawn again whole in the same way.
6. **A game pad cannot work any menu or conversation.** Only pause, help and
   camera answer.
7. **About 414 lines of on-screen text name a key, and each was typed by
   hand.** None takes the key's name from the one table of controls. 29 files
   read the keyboard on their own, apart from that table. 11 recorded voice
   lines name keys.
8. **The game reads one controller and expects an ordinary game pad.** As the
   code stands, a wheel's pedals would not accelerate or brake the car. With
   the wheel and joystick both plugged in, only the first would be read. A
   setup screen for controls exists and passes its tests, but no screen
   opens it.
9. **A browser cannot give the wheel road feel in the ordinary way.** The wheel
   can still centre itself through Thrustmaster's own Windows settings.
10. **Solid things are kept on a hand-written list, apart from the list of
    drawn things, and the list was sized for cars.** Anything 0.9 m tall or
    lower is not solid. No test moves a person step by step through Night 1 or
    Night 2. A "reach this spot" step measures distance only, so it can
    complete through a wall.

## 1. On foot

| Action | Keyboard and mouse | Game pad | Where the player is told |
|---|---|---|---|
| Walk forward, back | W or Up, S or Down | Left stick | Help card (H); Ambush Alley card |
| Turn | A, D or Left, Right | Right stick | Help card |
| Look | Mouse | Right stick | Help card |
| Sidestep | Q, E | Left stick sideways | Help card |
| Sprint | Hold Shift | Press the left stick in | Help card and Ambush Alley card only |
| Burst * | Hold X while moving forward | None | One prompt on Home Ground; not on the help card |
| Jump | Space | A | Help card |
| Leave the car | Hold F for 0.4 s. At 40 km/h or more: 1 s, and it costs 25 health | Hold X | Help card; prompts in the convoy raid, Night 1 and Night 2 |
| Get in the car | Hold F for 0.6 s within 3.5 m | Hold X | Help card |
| Choose gear | 1 rocket launcher, 2 wrench, 3 the crew member's own gear | D-pad | Help card |
| Fire | Left mouse button | Right trigger | Ambush Alley card |
| Aim and lock | Hold the right mouse button | Left trigger | Words beside the crosshair |
| Talk | F within 2.5 m | Nothing works inside the conversation | No general prompt; the hearth and the mission board have their own |
| Climb a ladder | F at the foot or the top | X | A prompt in each place; not on the help card |
| Climb onto the stopped tanker | F | X | Prompt |
| Plant a charge | Hold F or the left mouse button | Hold X or the right trigger | Prompt |
| Build * | Hold B. R turns the piece, G changes it, V looks from above | None | Home Ground prompts; not on the help card |
| Eat from the lunch tin * | 4, 5, 6. T adds an egg | None | Prompt; help card while Home Ground is on |
| Camera | C | None on foot | Help card |
| Map | M, which also mutes the sound | None | The label on the map button |
| Pause | Esc or P | Start | Help card |
| Help | H | Back | Bottom line of the screen |

**The numbers.** Walking is 4.5 metres a second and sprinting is 7.5. Sprinting
never tires the player. The burst is 15 metres a second for 3 seconds and takes
6 seconds to refill. A jump is 1.1 m high. A slope steeper than 40 degrees
stops a walker. Health is 100. At zero the player lies down for 3 seconds and
then stands beside the car with full health.

**What nobody on foot can do.** Crouch, lie down, swim (water stops a walker),
step up onto a solid thing or stand on one, heal (apart from eating a pie in
Ratchet *), or reload rockets away from the car.

**Weapons and tools in hand.**

- The rocket launcher is in hand from the first step, with 3 rockets. Getting
  into the car refills all 3. A salvage crate gives 1. Some jobs hand out a
  refill. No key reloads. When the rockets are gone the screen shows "OUT OF
  ROCKETS" and gives no way to get more; only the Ambush Alley card says the
  car refills them.
- The wrench mends the car (40 points over 4 seconds). It does not heal the
  player.
- The third slot holds the crew member's own gear: Cinder's hand flamer, Jax's
  grapple, Nell's sticky bombs, Dune's crossbow and so on.
- The story lends the tongs, the ember pot, the brand and the hand flamer.
- Four separate rules decide whether a weapon shows:
  - Night 1 hides the hands unless the player is carrying something, and the
    screen shows "EMPTY HANDS". The job sets a "put away" mark that no code
    reads, so firing is not stopped.
  - Night 2 puts everything away and stops firing, except in one step.
  - Home Ground * lowers the launcher until the player fires.
  - Open land * lowers it near Tin Town and near a camp the player has found.
- On foot, the mouse click that gives the mouse back to the game also fires.
  That is probably how you came to shoot fire after pressing Esc in Night 1.

**Ladders.** Three places have ladders that work, each under its own rule.

| Place | How | What happens |
|---|---|---|
| Ships and lighthouse (Deck Town *) | F within 1.6 m of either end | The player is moved to the other end at once |
| Home watchtower * | F at the tower door | A 2 second climb; F again comes down |
| Ratchet * | F within 1.5 m of a ladder, hatch or rope | The player is moved at once |

Tin Town's shack ladders and the forge tower's ladder are drawn and cannot be
climbed. Ladders in other scenes were not checked.

## 2. In a car or truck

| Action | Keyboard | Game pad | Notes |
|---|---|---|---|
| Accelerate | W or Up | Right trigger | |
| Brake and reverse | S or Down | Left trigger | Held at a stop for a quarter second, the brake becomes reverse |
| Steer | Left and Right arrows only | Left stick | A and D do nothing |
| Boost | Hold Space | A | Work trucks have none |
| Change gear | E up, Q down | Right and left shoulder buttons | Pro setting only |
| Camera | C | Y | |
| Fire a weapon (Wasteland) | 1, 2, 3, 4, or click the weapon's button | D-pad | |
| Leave the car | Hold F | Hold X | |
| Map (Scablands jobs) | M | None | The same press also mutes the sound |
| Fire truck water | Hold H | None | The help card cannot be opened in the fire truck |
| Bell (work trucks) | B | None | Told only on the fire job's card |
| Train whistle (the Mule) | Hold Space | Not checked | |
| Show weapon and Rex's hook (the Bowl) | F | X | |
| Tricks (the Bowl) | The driving keys with Space | The same, with A for Space | Trick card on H |
| Load, tow, fill | No key: hold the truck still | | |
| Pause, help, mute | Esc or P, H, M | Start, Back, none | |

**Not in the game:** a handbrake, a clutch, a horn, headlights, a look behind,
and a key that puts the car back on the road. The car is put back
automatically 78 m off the course. In Night 1's drive, and nowhere else, R puts
the car back on the route, and no text says so.

**Car weapons have no ammunition.** Each has a wait between shots of 4 to 18
seconds. A weapon crate ends the wait.

**What the keyboard does for the driver that a wheel will skip.** An arrow key
starts at 55% of full steering and reaches full steering over 0.3 seconds, and
above 40 mph it gives up to 30% less. A stick skips all of that. A second
smoothing of about 0.04 seconds applies to every device. The steering number
sets how fast the car turns, not the angle of the front wheels. A stick's
steering ignores the first 12% of its travel, and that figure is fixed. No
screen sets sensitivity, the ignored travel, or how far a pedal moves.

**Out-of-date words.** The menu's camera tip reads "C front / B back / V right
/ X left / D reset", and only C does anything. The controls table in the
README names the same old keys and R for restart.

## 3. Helicopter, skis, the Deep, machines and the Lab

**Helicopter.**

| Action | Keyboard | Game pad |
|---|---|---|
| Tilt | Arrow keys | First stick |
| Up and down | W, S | Second stick, up and down |
| Turn the nose | A, D | Second stick, sideways |
| Hook and let go; hold to pour water | H | X |
| Autopilot | P | B |
| Cruise to the destination | Enter | A |
| Answer the radio; report a count | R | Right shoulder button |
| Camera | C | Y |
| Pilot's map | N | None |
| Winch (rescue paint only) | Hold H, then W or S | None |
| Pause, mute | Esc, M | Start, none |

- The flying keys are taught by one radio line, played once to a new pilot.
  The help card has a helicopter page that cannot be opened, because H is the
  hook there.
- No text anywhere teaches the winch.
- Jobs, fuel, the bucket, the rescue line and paint are worked with the mouse
  only.
- A harder "Real" way of flying exists in the code, and no screen offers it.
- HELI_FIRE.md says Y answers the radio. The code uses the right shoulder
  button.

**Skis.** A, D or the arrows turn, S skids, Shift tucks, W skates, Space pops.
A strip of these keys stays on screen. A game pad works, and nothing says so.

**The Deep.** The car's own keys, with R for sonar, F for a lift bag and U to
surface. U has no game pad button. The "Dive / Turn back" choice takes the
mouse or Tab and Enter, and no game pad button.

**Machines in the Dig \*.** Keyboard only. Tab changes between driving and
working, Q changes machine, W A S D drive, I K J L move the arm and bucket,
Space digs and E empties. A controller is read for the boring machine alone.

**The digger on Home Ground \*.** B changes between driving and working, where
the Dig uses Tab. It steers on A and D, where a car steers on the arrows.

**The Lab.** Mouse and keyboard, as you decided. In the Lab's walking room A
and D sidestep and the arrows turn, the reverse of everywhere else on foot.

## 4. Menus and conversations

**One item per choice.** These menus are conversations. A choice ends a
conversation, so the game closes it and starts a new one, which opens on its
first line again before the list comes back. A row whose count reaches nothing
disappears and the rows below move up under the mouse.

**The whole panel drawn again.** In the Scrapdome yard, a purchase makes the
game draw the whole panel again from nothing. The scrolling list starts at the
top. If the button just pressed can no longer be pressed (the weapon is at its
top level, or the scrap has run out), the highlight jumps to the first button
on the panel.

**No amount picker exists** in any menu or conversation.

| Menu | What one choice does | Amount control today |
|---|---|---|
| Home gate basket *: "Pack one egg (12 in store)", also dark eggs, vegetables, power foods, scrap | Conversation closes and opens again | None. "Carry the basket back" moves everything |
| Shops in Ratchet *: "Sell one ...". Ma Clutch needs 12 eggs, so 12 choices | Closes and opens again, two "Continue" presses each time | None |
| Shops in Ratchet *: "Buy ..." | The same | None |
| Scrapdome yard armoury: weapon upgrade, weapon purchase, kit, fitting, crew choice | Panel drawn again from the top | One level per press |
| Mission board in the yard *: take, return, clear | Panel drawn again | One note per press |
| Garage: upgrades, paint, driver, tuning steps | Screen drawn again; closed sections open again | One level per press |
| Raid plan *: lunch-tin foods, friends, vehicle | Closes and opens again | One item per choice |
| Town builder ledger *: "Put in 100 / 1,000 scrap" | Whole town screen drawn again | Fixed lumps |
| Ratchet *: "Carry one load out through the drain" | Menu closes; F opens it again for each load | One load |
| Home Ground flatbed *: load a crate | One tap of F per crate (no menu) | One per tap |
| Team room: buy intel | Layer drawn again | One level |
| Arena choices in the yard | Panel drawn again; scroll lost | Buttons |
| Helicopter fuel | Drawn again only when its contents change | A list of amounts and Fill |

Gathering eggs on Home Ground itself is one press of F for a whole nest box.
The one-at-a-time menu is the basket at the gate.

**Keys inside a conversation.** A number key picks a choice. Enter or Space
goes on. Tab moves between choices. R recalls earlier lines. The arrow keys do
not move the highlight. No game pad button works.

**Keys on the other screens.** The mouse, Tab, Enter, Space and Esc. The arrow
keys do not move the highlight. The table of controls names a game pad
"confirm" and "back" for menus, and no code acts on either.

## 5. What the screen tells the player about controls

**The help card (H).** Its words were typed by hand and it has three pages:
on foot, helicopter, and car. Missing from it: the burst, the building keys,
the map, ladders, talking, the fire truck's water and bell, and every game pad
button. H does something else in the helicopter and the fire truck, so the
card cannot be opened there. In the Bowl, H opens the trick card.

**Words that name a key.** 414 lines of on-screen text name a key (547
mentions). None takes the name from the table of controls, so a change of key
means finding and retyping each one.

| Where | Mentions |
|---|---|
| Lab lessons | 193 |
| Home Ground, Ratchet and open-land steps and prompts | 186 |
| Machines | 64 |
| Story dialogue | 23 |
| The Bowl | 16 |
| Scablands screen prompts | 12 |
| Helicopter | 10 |
| The Deep | 10 |
| Scablands job steps | 9 |
| Town builder | 6 |
| Menus and screens | 6 |
| Other | 12 |

Nine places name a game pad button.

**Recorded voice lines that name a key: 11.** Four are in the Deep (two say
"press R" for the sonar and two say "press F" for the lift bag) and seven are helicopter
radio lines ("W and S raise and lower the collective. The arrow keys tilt
her. A and D turn the nose.", "Ease up on W", "Hook the crate with H", "Hold H
to let the water go" and three more). Story and Bowl lines are text only.

**Settings.** No screen changes a key, a button or a sensitivity. The game
saves one thing about controls: which lever of a controller moves which part
of a digging machine. The first-person or overhead choice on foot is saved
with the career.

**Tests.** 78 test files touch controls. 19 read the table of controls
directly and 32 check the exact words of a prompt. 57 other scripts send key
presses to drive the game.

## 6. The same key, different jobs

| Key | What it does, by place |
|---|---|
| F | Hold to leave the car. Hold to get in. Tap to climb the tanker, a ladder or a hatch. Tap to load. Hold for some seconds to repair or to plant a charge. Talk, gather eggs, read the board, name a hen. Jax's grapple. The Deep's lift bag. The Bowl's show weapon and Rex's hook. In the Dig, send the apprentice |
| H | The help card (car, foot). Hook and pour (helicopter). Water (fire truck). Trick card (the Bowl). Ski help. A hint (Lab) |
| Space | Boost (car). Jump (foot). Whistle (the Mule). Trick key and brace (the Bowl). Dig, drill, pour (machines). Next line (conversation). Pop (skis). Start (Lab) |
| E | Gear up (car). Sidestep right (foot). Empty the bucket (machines). Use a machine (Lab room) |
| Q | Gear down (car). Sidestep left (foot). Change machine (the Dig) |
| B | Bell (work trucks). Build (Home Ground). Driving or working (Home Ground digger and drill). Step back (mission board) |
| R | Sonar (the Deep). Put the car back (Night 1 drive). Turn the piece (Home Ground). Radio (helicopter). Recall lines (conversation) |
| M | Mute everywhere. Also the map in Scablands jobs, in the same press |
| A, D | Turn (foot). Nothing (car). Steer (machines and the digger). Turn the nose (helicopter). Sidestep (Lab room) |
| 1 to 6 | Car weapons 1 to 4. Foot gear 1 to 3. Eat 4 to 6. Lesson runs 1 to 4. Conversation choices |
| Esc | Pause. On foot it first frees the mouse, and with the story-with-choices switch on it only frees the mouse. In a lesson it goes back to the briefing. It leaves the Dig and the Lab |

The other way round:

| Job | Key, by place |
|---|---|
| "Use this" | F in most places; H for the hook and the water; Space to dig and to whistle; E to empty a bucket and to use a Lab machine; B to build and to ring the bell; Enter to cruise |
| Change between driving and working | Tab in the Dig; B on Home Ground |
| Map | M in the Scablands; N in the helicopter |
| Steer left and right | Arrows in a car; A and D in a machine; either on foot and on skis |
| Use the thing in hand | A click for each rocket; a held click for the flamer and wrench; B for the hammer; F for a Bowl weapon; 1 to 4 for car weapons |

C for the camera and P for pause are the same everywhere.

## 7. Controllers

**What the game does today.**

- Each frame the game reads the first controller the browser lists and no
  other.
- It expects an ordinary two-stick game pad with the usual button numbers and
  never checks what kind of device is connected.
- In a car it reads one stick direction for steering and two trigger buttons
  for accelerate and brake.
- On foot and in the helicopter it reads four stick directions by fixed
  number. A small movement near the centre is ignored (18% of travel) and the
  ignored part is not smoothed out, so the control jumps as it leaves the
  centre.
- Helicopter lift is a rate: a control held up keeps the helicopter climbing.
- The game shows no message when a controller is plugged in or pulled out, and
  never makes a controller shake.
- A setup screen for controls ("move it left and right now") exists and
  passes its tests. It records four digging-machine levers and nothing else,
  and no screen in the game opens it. MACHINES.md says it "also helps the
  helicopter"; the helicopter code does not read it.

**What that means for the wheel and joystick, as the code stands.** This is
reasoned from the code and not tested.

- Car: turning the wheel would probably steer. The pedals would do nothing,
  because a wheel's pedals report as levers and the game reads accelerate and
  brake from two trigger buttons. Whether the paddles change gear depends on
  their button numbers.
- With both plugged in, the game would read whichever one the browser lists
  first and ignore the other.
- Helicopter: the stick would tilt it. The twist would turn the nose only if
  the browser reports the twist as the third lever, and the slider would lift
  only if it is the fourth. A slider rests at one end, so the helicopter would
  climb or sink without stopping.
- No menu or conversation could be worked from either device.

**What a browser allows** (web research, 3 December).

- A browser can read both devices. Each appears as its own controller with its
  own levers and buttons. The browser has no record of either layout, so a
  game has to ask the player to move each control and record which one moved.
- The browser's ordinary controller feature offers a shake and nothing else.
  Chrome's own engineers have written that wheel forces are not planned. A
  second browser feature could in principle send forces to a wheel, but the
  game would have to speak Thrustmaster's own signals, and I found nobody who
  has done that for this wheel.
- Thrustmaster's Windows settings let the wheel centre itself when a game
  sends no forces.
- T128: rotation adjustable from 270 to 900 degrees, 13 buttons, paddle
  shifters, two pedals and no clutch. It needs Thrustmaster's Windows driver.
- T.16000M FCS: four levers including the twist, 16 buttons, one eight-way
  thumb switch and a trigger. Thrustmaster's listings disagree on whether the
  stick alone has the slider. Check the box when it arrives.

Sources: [support for the shake feature](https://caniuse.com/mdn-api_gamepad_vibrationactuator),
[a Chrome engineer on racing wheels](https://lists.w3.org/Archives/Public/public-webapps-github/2021Oct/0031.html),
[the controller standard](https://www.w3.org/TR/2025/WD-gamepad-20250214/),
[Chrome on uncommon devices](https://developer.chrome.com/docs/capabilities/hid),
[T128](https://eshop.thrustmaster.com/en_us/t128-racing-wheel-playstation-pc.html),
[T.16000M FCS](https://www.thrustmaster.com/products/t-16000m-fcs/).

## 8. Solid things on foot

**How it works.** In the Scablands the game keeps a list of solid things, each
a box or a round post. Each step, the game tests the walker's body (0.34 m
wide at the shoulder, 1.7 m tall) against the solid things nearby and slides
the body along the first one it meets. A walker can jump over anything up to
about 1.1 m and cannot stand on anything.

**Why the same fault returns in every new place.**

1. **Two lists.** One list says what is drawn and another says what is solid.
   A builder who draws a new thing has to add its solid by hand, and connect
   it by hand to the job that uses it.
2. **The list was sized for cars.** The rule in the code is "anything a wheel
   can drive over is not solid", and a wheel is 0.9 m. The test that enforces
   the rule looks only at parts 1.1 m and higher. Seats, low tables, crates,
   stones and signs are therefore not solid to a person. Some places already
   break the rule with lower solids, so the rule is uneven as well.
3. **Coarse boxes.** Boxes cut from a model are rounded to whole metres. Parts
   that stand just outside a box are not solid, and a shack on open legs is
   solid all the way to the ground.
4. **Only places built from model files are tested.** Tin Town, the Mall, the
   outposts, the ships and the dam each have a test that compares the drawing
   with the solids. Things drawn by code in Night 1, Night 2, Home Ground and
   most sites have none.
5. **No test moves a person step by step through Night 1 or Night 2.** Night
   2's test places the person at each spot. Night 1's test of the way to the
   oven leaves out the oven and the diner door.
6. **A "reach this spot" step measures distance only.** The distances run from
   2 m to 12 m, so a step can complete from the far side of a wall.
7. **Some solids come and go.** Braziers and barricades are solid only during
   certain steps. On Home Ground the tank, the shed walls and the well become
   solid at a later building stage than the one at which they are first drawn.
8. **Every fix so far was made in one place.** The solid list changed 37 times
   between 14 November and 1 December, each time for one place. No page tells
   a builder what a new place needs.

The ships and the dam work differently and better: a tool makes their solid
list from the model, and a test fails if the two differ.

**Drawn and not solid today.**

| Place | Thing | Height |
|---|---|---|
| Night 1 | "Closed tonight" sign at the diner door | 2.3 m |
| Night 1 | Track stones, hearth coals, the pie | under 0.6 m |
| Night 1 | Diner tables and chairs: solid only because they happen to stand inside the diner's box | 1.2 to 1.4 m |
| Night 2 | Gate bell and gate lamps | 3.5 and 5.8 m |
| Night 2 | Salt pile | 0.55 m |
| Night 2 | Lean-tos: each is one solid box 8 m by 6 m, so nobody can walk under one | 3 m |
| Night 2 | Camp fires: solid only while the camp is lit | 1.15 m |
| Tin Town | Water tower's pipe; forge ladder and the edges of its windbreak; walkways and ladders on the shacks | up to 7.6 m |
| Tin Town | The seven townspeople: solid to a car, not to a walker (made so on 1 December to keep the footpaths clear) | |
| Home Ground * | Garden beds, crops, hens | |
| Home Ground * | Tank, shed, hut, coop and greenhouse walls before building stage 3; the well before its pump | |
| Rooms | Furniture: bench, cot, anvil, rack, hearth, buckets | |
| Everywhere | Hens, goats and dogs | |
| Fights | Ash Men (found earlier in this session): they neither block the player nor are blocked by the player | |

**Other findings.**

- The first-person view draws nothing nearer than 0.15 m, and a solid face
  holds the body 0.34 m away, so a solid wall is never seen from inside.
  Anything that is not solid can be walked into and seen from inside.
- Story people and their handcarts follow fixed paths and are not stopped by
  solid things.
- In a small made-up test, a person who jumped and landed inside a low solid
  box could not walk out. This was not seen in a game scene.

## 9. Not confirmed

- Whether the T.16000M's stick alone has a slider.
- The order in which a browser lists each device's levers and buttons. This
  can be known only with the devices plugged in.
- Whether a ladder drawn as scenery exists in scenes other than Tin Town.
- The stuck-inside-a-low-box fault, outside the small test.
- Solid things inside the arenas.
- Whether the player's own parked car stops a walker.
- What happens to a player caught in Ratchet; the Fair Day, goats, geese, dust
  storm and cellar tunnel on Home Ground; the note-taking keys on the mission
  board. The helper for that area did not read `docs/story/five-cold-nights.md`.
- Whether scrolling is lost in the menu's garage and armoury, as it is in the
  yard.

## For builders: where each finding lives

This section uses the code's own names.

**Central table.** `src/input-contexts.js`: 7 contexts (car, menu, foot, heli,
photo, machine, firetruck), 38 edge-action names, 44 held names.
`activeInputContext()` and `_inputAction()` in `src/app.js` (2986-3034);
`photo` and `machine` are never activated. Actions with no handler:
`menu-confirm`, `menu-back`, `enter-car`, `jump`, `fire`, `aim`, `photo-*`,
`machine-mode-toggle`, `machine-switch`, `spray`. `restart` has a handler and
no binding. `carHeld.steerLeft/Right` are unused: steering reads
`keys.ArrowLeft/ArrowRight` in `src/keyboard-steering.js:11-13`.

**Keys read outside the table (29 files).** Play: `src/app.js:3242-3264`,
`src/keyboard-steering.js`, `src/ski/ski-view.js:34-52`, `src/game.js:956`,
`src/world/open/home-digger.js:56-87`, `src/world/open/parts/home.js:1604`,
`src/machines/dig-game.js:340-444`, `drill.js:97-101`, `plant-yard.js:32-35`,
`roads.js:183-185`, `dig-sandbox.js:46`, `src/bowl/bowl-controller.js:277-283`,
`bowl-screens.js:46-49`, `src/lessons/drive-lesson-controller.js:191-194`.
Overlays and Lab: `src/story/talk-view.js:189-275`,
`src/world/world-hud.js:645-710`, `src/lab/lab-walk-room.js:155-173`,
`src/lab/classroom/classroom-ui.js:88-108`, `src/lab/lab-view.js:454-500`.
Town builder: `src/town/town-entry.js:186-189`, `ui/town-input.js:31-32`,
`ui/town-route-tool.js:151`. Screens: `src/screen-router.js:613-640`,
`screen-team-room.js:272-277`, `src/deep/deep-ui.js:89-92`,
`src/hidden-road-ui.js:251-267`, `src/story/story-ui.js:284`,
`ledger-ui.js:19-35`, `src/lessons/drive-lesson-ui.js:297`.

**Mouse on foot.** `src/app.js:3268-3340`. The mousedown that requests pointer
lock also sets `_footPointer.fire` (3275-3284). Esc handling 3244-3248;
`story-choices` changes whether release pauses (3328).

**Controllers.** `_readGamepad` (`src/app.js:3100-3114`) takes
`getGamepads().find(p => p?.connected)`. `carGamepadDrive`
(`src/input-contexts.js:119-128`): axis 0, `buttons[7].value`,
`buttons[6].value`, dead zone .12 rescaled. `footGamepadInput` (132-144) and
`heliControls` (178-192): axes 0-3, dead zone .18 not rescaled. No
`pad.mapping`, `gamepadconnected`, `vibrationActuator` or `navigator.hid`
anywhere in `src/`. `src/input-setup.js`: `createMachineInputSetup` (43) has no
caller in `src/`; storage key `duel_machine_input_v1`; read at
`src/machines/dig-game.js:371, 504-506`; `dig-game.js:517` passes `null` as the
pad for every machine but the borer. Keyboard ramps:
`src/keyboard-steering.js:7-9`; second smoothing `src/sim-driving.js:296-297`.
Heli lift as a rate: `src/heli/heli-flight.js:201, 206`. Winch:
`controls.reel` is read in `src/heli/heli-session.js:1894-1900` and never
produced by `heliControls`. `visitHeli()` callers never pass `mode`
(`src/app.js:2367`).

**On foot.** Rules in `src/onfoot.js:7-25` and `src/wasteland-tuning.js:92-103`.
`canLeaveCar` in `src/onfoot-transition.js:20`. Gear: `src/onfoot-weapons.js:21`
(`GEAR = {1: 'rpg', 2: 'wrench'}`), default `selected: 'rpg'` (48), lowered and
holstered cases (300-318; only `night2.holstered` stops firing; Night 1 sets
`holstered: true` at `src/world/jobs/night-1.js:168` and nothing reads it:
`src/combat-hud.js:449, 502` read Night 2's). Burst: `FOOT_BURST` in
`src/arena/modes/home-ground.js:134`, prompt `home-ground.js:274`. Ladders:
`src/world/deck-plates.js` (`DECK_LADDERS`, `ladderWithin`),
`src/world/open/parts/home.js:654-662`, `wallTownClimb` in
`src/world/open/wall-town-ground.js:272`. Talk range `TALK_RANGE` in
`src/world/open/parts/people.js:43`.

**Help and wording.** `src/controls-help.js:9-48` (hand-written rows),
`toggleHelp` (`src/app.js:2864-2867`), `src/onfoot-hints.js`,
`src/machines/controls-view.js:4-15`, `src/bowl/bowl-hud.js:14-21`,
`src/screen-arena.js:172-175`, stale tip `src/screen-menu.js:69`. Voice text:
`src/deep/deep-phone-lines.js:13, 14, 26, 28`;
`src/heli/heli-radio-lines.js:18, 19, 23, 25, 27, 33, 67`. Tests that pin
controls: `tools/test-input-contexts.mjs`, `test-keyboard-steering.mjs`,
`test-controls-help.mjs`, `test-gamepad-weapons.mjs`,
`test-onfoot-controls-camera.mjs`, `test-onfoot-hints.mjs`,
`test-machine-input.mjs`, `test-story-talk-input.mjs` and 70 more.

**Menus.** One-per-choice: `packMenu` and `menuShop` in
`src/world/open/wall-town-trade-rule.js` (159-190, 224-230, 287);
`packTownBasket(home, basket, id, amount = 1)` in `wall-town-trade-record.js`;
raid plan `src/world/open/parts/home.js:794-826`; kept menu
`src/world/open/wall-town-kept-rule.js:261, 300-327`. A final choice ends a
talk: `src/story/talk.js:102-103`; a new talk restarts at `lines`
(`talk.js:31-46`); `closeOpenTalk` and `beginOpenTalk` in
`src/arena/modes/world-job.js:2023-2053`; the list is replaced in
`src/story/talk-view.js:384`. Whole-panel redraw: `refreshGarage`
(`src/screen-router.js:251-253`) sets `lastScreen = null`, then
`ui['modal-layer'].innerHTML = modal` (565); the scroller `.yard-home-content`
(`src/screen-yard-home.css:6`) is inside that markup; focus fallback 585-592.
Same path: `screen-router.js:284-334, 405-413, 470-480`.

**Solids.** `src/world/scablands-solids.js` (`WHEEL_HEIGHT = .9` at 28, used
only at 150; `make()` 70-77; `createJobSolidGrid` 217-333 with setters
`setCamp`, `setTown`, `setStoryPeople`, `setTownPeople`, `setBrandLamps`,
`setBraziers`, `setBarricades`, `setOpenSolids`). Foot collision:
`nearbyObstacles`, `blockedByScenery`, `attemptMovement` in `src/onfoot.js`
(39-54, 149-196) and `sweepObstacle` in `src/collision.js:83-102`. Reach:
`stepReach` in `src/world/jobs/steps/reach.js` (distance only). Night 1 solids:
`src/world/jobs/night-1.js:263-269`; Night 2: `night2CampSolids` in
`src/world/jobs/night-2.js:288-298`; look files `src/world/night-1-look.js`,
`night-2-look.js`. Home: `homeSolids` in `src/world/open/home-rule.js:1148`.
Regenerated outlines: `tools/ships-outlines.mjs`, `tools/iron-line-outlines.mjs`
with `tools/test-ships-scene.mjs:58` and `tools/test-iron-line-scene.mjs:49`.
Coverage tests at 1.1 m: `tools/test-scablands-solid.mjs:440, 790`,
`test-scablands-scene.mjs:181`, `test-town-outposts-scene.mjs:141`. Night 1
oven flood-fill without the oven and door: `tools/test-night-1.mjs` near 695.
Night 2 teleports the fighter: `tools/test-night-2.mjs:101-105`. Camera near
plane .15: `src/render3d.js:356`.

**Docs that disagree with the code.** `docs/HELI_FIRE.md:442` (Y answers the
radio); `docs/MACHINES.md:146` (setup screen helps the helicopter);
`docs/CREW.md:74` (right stick turns, left stick moves: the code has the left
stick sidestep); `README.md:814-826` (camera keys, R restart).
