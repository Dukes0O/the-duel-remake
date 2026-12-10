# SHOW-NIGHT-CHALLENGE-BOUT choices

- Hook scope: the card lists the controller but the app exposes its methods and delivers its events explicitly. Options: keep the hook private, or add narrow app delegates and event delivery. Pick: add only those hooks in `src/app.js`, so WAGON and the browser scene can use the public starting hook.
- Ledger sentences: a mark alone stores no sentence. Options: change the ledger format, or follow the existing mark with its `tell` effect. Pick: use the open land's `applyEffects` with mark and tell; no save schema change.
- Banked night: the open record has a saved `day.night`, not a field called bankedNight. Pick: use that saved clock night, falling back to the ledger's current saved night for older open records, or zero without an open record. Verify it again before settling.
- Paint scope: rival looks are installed by `bowl-weapons-view.js` before the Bowl view updates. Pick: paint and decorate the loan truck in the named `bowl-view.js` hook after that update, keeping the normal rivals' own looks.
- Best Trick's numbers: its three rounds are private in `bowl-jump-events.js`. Options: copy them into the table, or export the existing rounds. Pick: export the existing data for Big Kettle's row, without changing its runner or numbers.
- Leaving early: ordinary Show Night saves a secret trick as soon as it is found. Options: keep that mid-bout write, or include discoveries in the completed bout's one write. Pick: hold discoveries in the running night and settle them with its score, purse and ledger. An abandoned bout writes nothing.
