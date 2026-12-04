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
controls. On a wheel, Back pauses while driving, walking or flying if you have
not set another Pause control. A pedal or stick used in a menu must move away
from its recorded resting position to count as a press.

The screen then asks for steering, acceleration and braking on a wheel, or
the two stick movements, twist and slider on a joystick. Follow each prompt
through the whole movement. Press Back to skip a step. A standard gamepad has
no extra required steps. If the game cannot tell what you connected, use
Confirm for Yes and Back for No when it asks.

When the guided steps are done, the screen says "All set" and offers a
choice: Confirm sets up more controls and Back finishes. To set up more, use
Confirm to learn the action on screen, Back to go to the next action, or hold Back for one second to finish.
You can also use the mouse to pick an action from the list. The laptop
remembers the choices for each device across careers. Older excavator
bindings carry over.

Setup saves the choices now. The wheel and machine updates connect those
choices to driving and working. Standard gamepads can still use their usual
driving layout.

## Menus

With `controls-setup` on, every menu and conversation shows one highlight. The arrow keys or a pad's directions move
it to the nearest choice, Enter or Confirm takes the choice, and Tab and Shift with Tab step to the next and the
previous choice. A standard gamepad steps with its shoulder buttons, and a wheel owner assigns Next and Previous in
Controller setup. Holding a direction on a pad or wheel moves once, waits 0.4 seconds, then moves every 0.12 seconds.
Confirm, Back, Next and Previous act once per press. In a conversation's amount row, Up and Down change the amount.
Left and Right move to the previous or next control when you reach the edge of the row.

Back does what Escape does on that screen. It resumes from the pause card, closes a panel, cancels a question that
can be cancelled, or pauses at the hidden road's choice. On a results screen Back leaves the choices in place.
