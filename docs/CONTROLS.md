# Controls

Game code asks for a named action, such as throttle, brake or change camera.
`src/input-contexts.js` owns the bindings. An action has an amount from 0
to 1. A key gives 1 while held. A pedal or stick can give a partial amount.
Actions such as shifting and firing happen once per press.

## Car

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Throttle | W or Up | Right trigger |
| Brake, then reverse when held at a stop | S or Down | Left trigger |
| Steer left or right | Left or Right | Left stick |
| Boost | Space | A |
| Shift down or up in manual | Q or E | Left or right shoulder button |
| Change camera | C | Y |
| Fire weapon in slots 1 to 4 | 1, 2, 3, 4 | D-pad Up, Right, Down, Left |
| Leave the car or use the vehicle's tool | Hold F | Hold X |
| Pause | Esc or P | Start |
| Help | H | Back |
| Mute | M | |
| Restart | Pause screen command | |

The keyboard uses the existing steering and road throttle curves. Analog
controls keep their existing response. A steering key takes priority over
the stick while it supplies input. Opposing steering keys cancel each other.

The Deep uses R or gamepad B to ping and U to surface. R also recovers the
car at the Night 1 bridge. Work trucks use B to ring the bell. In the fire
truck, hold H to spray water and use gamepad Back for help. The borrowed
excavator uses I and K for the arm, J and L for the bucket, E to empty it,
and G to change the job.

## Controller setup

In a build with `controls-setup` enabled, connect your wheel, pedals, joystick
or pad. When the browser reports a new controller, the game asks you to press
any button on it. Let the pedals and stick rest as you open setup. You can also
open **Controller setup** from the main menu or
the pause card. Hold one button for five seconds at a menu to reopen setup for
that controller.

Set Confirm first, then Back. Press a button or move a control. The screen says
what it recorded. Let go and use the same control again to keep it. Use a
different control to replace the choice. Confirm and Back need different
controls. On a wheel or joystick, Back also pauses during play if you have
not assigned Pause or given Back another job in that activity. A pedal or stick used in a menu must move away
from its recorded resting position to count as a press.

On a wheel, the guide learns steering, both pedals, the paddles, the
direction pad, and buttons for boost, use, jump, draw and camera. On a
joystick, it learns the stick movements, twist, slider, trigger, thumb
button, thumb switch and a Pause button on the base. If the trigger and thumb
button already serve as Confirm and Back, you can reuse those controls.

Follow the movement prompts through the whole range. Press Back to skip a
step. The finish screen lists the actions you skipped and any activity in
which the connected controllers cannot pause. A standard gamepad has no
extra required steps. If the game cannot tell what you connected, use Confirm
for Yes and Back for No when it asks.

At the end of the guide, press Confirm to set up more controls or Back to finish. To set up more, use
Confirm to learn the action on screen, Back to go to the next action, or hold Back for one second to finish.
You can also use the mouse to pick an action from the list. The laptop
remembers the choices for each device across careers. Older excavator
bindings carry over.

Use **Set up more controls** to assign a different control or finish a
skipped step. Standard gamepads keep their usual controls for actions you
leave unassigned.

## Machines

The Dig and the borrowed excavator and drill at Home Ground use the Machines group in Controller setup. The
controls card names the controls for the active machine. A paired wheel and pedals drive while the joystick works
the implement. A joystick can also drive on its own. A standard gamepad uses the left stick to drive and both
sticks to work the excavator. On the keyboard the Dig changes modes with Tab and the borrowed rigs use B.

## Wheel, pedals and joystick

With `controls-setup` on, a wheel steers the car directly, with none of the keyboard's smoothing. Controller setup
holds two numbers for each wheel: how far the wheel in your hands turns from lock to lock (900 degrees to begin
with) and how much of that turn gives full steering in the game (360 degrees to begin with). A steering stick keeps
its normal range and center dead zone. Each pedal ignores the first 3% of travel from rest. The rest runs from zero to
full throttle or brake. Hold the brake at a stop to reverse, as on the keys.

In Assisted flight, the middle 35% to 65% of the joystick slider holds height. Push farther forward to climb faster.
Pull farther back to descend faster. The helicopter slows its descent near the ground. In Real flight the slider sets
the collective (rotor lift), with a full change taking about 0.15 seconds. W and S take over while held. Release the
key to return smoothly to the slider.

The wheel, pedals and joystick can be used together. You can also play with
keyboard and mouse alone.

| Control | Car | On foot | Helicopter |
| --- | --- | --- | --- |
| Wheel | Steer | | |
| Accelerator | Accelerate | Walk. Press to the floor to sprint. | |
| Brake | Brake, then reverse | Step back | |
| Paddles | Shift down and up | Previous and next belt item | |
| Direction pad | Four weapons | | |
| Wheel buttons | Boost, camera, leave the car | Jump, use, get in the car, draw or put away | |
| Stick left and right | | Turn | Tilt left and right |
| Stick forward and back | | Look up and down | Tilt forward and back |
| Twist | | Sidestep | Turn the nose |
| Slider | | | Lift |
| Trigger | | Use what you are holding | Use the hook, or hold to pour |
| Thumb button | | Aim | Autopilot |
| Thumb switch | | | Up changes camera |
| Pause button on the joystick base | Pause | Pause | Pause |

Setup shares calibrated pedals and stick movement across these activities.
The paddles also step through the on-foot belt and menu choices. The wheel's
direction pad and the joystick's thumb switch move through the menu in four directions.
You can give any of these actions a different control in setup.

## Menus

With `controls-setup` on, every menu and conversation shows one highlight. The arrow keys or a pad's directions move
it to the nearest choice, Enter or Confirm takes the choice, and Tab and Shift with Tab step to the next and the
previous choice. A standard gamepad steps with its shoulder buttons, and setup assigns those actions to the wheel paddles. Holding a direction on a pad or wheel moves once, waits 0.4 seconds, then moves every 0.12 seconds.
Confirm, Back, Next and Previous act once per press. In a conversation's amount row, Up and Down change the amount.
Left and Right move to the previous or next control when you reach the edge of the row.

Back does what Escape does on that screen and never chooses for the player: it resumes from the pause card, closes a
panel, cancels a question that can be cancelled, and pauses at the hidden road's choice. On a results screen Back
does nothing.

The driving Instructor's board, briefing and results take the same highlight, and Back during a lesson run drops
the run without a score. The helicopter's pause card opens the dispatch board and the pilot's map, where the
highlight moves between jobs and between places. Wherever the game asks for a name it also offers three ready
names; picking one fills the box, and the box's own button still confirms it.

## Controls card in Preview

While playing, press / (the ? key) or the help button you chose for your wheel or joystick. H also opens
the card in a car, on foot and on skis. In flight and in the fire truck, H works the hook or water.
The game pauses while the card is open. Press the same control, Esc or controller Back to close
the card. The card shows the controls for the activity and the set that opened it. Setup asks for one
unused button per wheel and joystick and keeps that button for help.

Use Up and Down or the controller's directional controls to scroll. The Bowl's trick card opens from Pause.

Driving, on-foot and helicopter prompts use the last set you played with. A paired wheel and joystick share a set.
On a standard gamepad B fires the fire truck's water cannon: the right thumb holds it while the left thumb steers and the triggers drive.
A previously configured wheel or joystick offers its missing Help step at the menu. Done or Esc postpones that offer
until you reopen the game. You can still teach the button from Controller setup.

## Practice courses in Preview

Open **Controller setup** and choose a practice course. With the wheel, finish setup and press down on the
direction pad to reach the list. Use the buttons you learned for Confirm and Back. The same courses work
with a keyboard. The directions name the controls for the set you are using.

- **A race** teaches you to speed up, stop, follow two bends, shift up and down, boost, change the camera,
  pause and resume, and open and close the controls card.
- **The Scrapdome** teaches you to jump from a ramp, turn in the air, get out of the car and back in, and
  open and close the yard from the pause screen.
- **Weapons from the car** teaches you to shoot a wreck with the front crossbow, spill oil behind the car,
  use the Star Shield and hit a moving car. Each weapon fires from its own place. The practice car
  stays parked while you learn the weapons.

- **On foot** teaches walking, running, looking, stepping sideways and jumping. Use the supply box,
  draw the rocket launcher from the belt, aim and hit the target car, put it away and climb into the parked car.
- **The helicopter** uses the four instructor lessons for lifting off, hovering, landing and carrying a crate.
  It also teaches tipping the helicopter forward, turning its nose, pouring water, using autopilot and changing the camera.

The short exercises advance as you do each action and there is no time limit, score or
penalty. If your controller has no control for a step, use Confirm to continue. When you return,
the list marks finished courses for this sitting. Your career progress and car are kept as they were when you opened the course.

## On-foot belt in Preview

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Draw or put away the held item | Z | Y |
| Draw the previous or next belt item | [ or ] | Left or right shoulder button |
| Draw launcher, wrench or crew gear | 1, 2 or 3 | D-pad Up, Right or Down |
| Use the held item | Left mouse button | Right trigger |
| Draw the hammer at Home Ground | B | Cycle to the hammer |
