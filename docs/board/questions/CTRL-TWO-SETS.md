# CTRL-TWO-SETS implementation choices

Use the existing `controls-setup` switch and controller profiles. Reuse the learned pedal and stick travel across the car, foot and helicopter contexts. A directly learned action takes priority. Keep standard gamepad defaults for actions the player has left alone.

Suggest where each button goes by its physical role. Let the player learn the button in setup because browser button numbers vary. Full accelerator travel means sprint, with 90% as the threshold.

Plan step 2c also names full Lab walking and town building. Lab movement still reads key and pointer events in `src/lab/lab-walk-room.js`. Town placement and route editing still read them in `src/town/town-entry.js` and `src/town/ui/town-route-tool.js`. The proof on this card covers the race, foot fight, helicopter dispatch and driving lesson. The Director can add those Lab and town hooks to this card or assign them before the controls release.
