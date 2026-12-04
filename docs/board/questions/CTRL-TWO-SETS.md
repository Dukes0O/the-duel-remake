# CTRL-TWO-SETS implementation choices

Use the existing `controls-setup` switch and controller profiles. Reuse the learned pedal and stick travel across the car, foot and helicopter contexts. A directly learned action takes priority. Keep standard gamepad defaults for actions the player has left alone.

Suggest where each button goes by its physical role. Let the player learn the button in setup because browser button numbers vary. Full accelerator travel means sprint, with 90% as the threshold.

The card's checks cover race, foot combat, a helicopter job and a wheel alone entering and finishing guided setup. The broader plan also lists Lab and town building. Existing menu navigation applies where those modes use it. Raw controls in other modes belong to the Director's assignment of those files.
