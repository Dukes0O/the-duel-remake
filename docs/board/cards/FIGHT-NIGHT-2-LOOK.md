# FIGHT-NIGHT-2-LOOK

The short board entry controls current state, ownership, dependencies and locks.

**4 December 2026, 21:41 (Claude): `FIGHT-NIGHT-2` merged (pull request 192 at `1e1578dcf`), so this card can
start.** The men to draw: the scout, the chase's pursuer and the Wash's crews, the kinds `night-2-scout`,
`night-2-pursuer` and `night-2-wash-crew` in `src/world/jobs/foot-fight-rule.js`. A hand-flamer hit puts the scout
down at once (`footEnemyDown`, step `scout-downed`): that is the moment for the thump and the ash. What the review
left in the rules is on `FIGHT-NIGHT-2-REST`, which runs in the cloud: change no rule here.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: it has to be judged in pictures and by ear on the laptop.
**Order:** after `FIGHT-NIGHT-2` and `FIGHT-HIT-FEEL`, which builds the hold, the impact frame and the boof once for every fight (Kyle, 4 December 2026). Use them here; build no second set.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, the table "Opponents". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: an Ash Man can "thump and poof into ash clouds". Drawn in code, after LAMP-FIGHT-LOOK: the
men of Night 2 walk and strike as Night 1's do; a man hit by the flamer thumps and poofs into an ash cloud; a man
struck down by a blow lies flat with a small pool of red. One cue is named for each new event.

**Checks:** `test-onfoot-figures`, `test-night-2`, `test-audio`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** a browser scenario of the scout fight; listen to each new cue.

**Left by the merge of `LAMP-STRIKE-CUES` (Claude, 4 December 2026).** The aiming mark turns orange when a swing will
land. Orange is faint against an Ash Man's pale face at 1.5 m (`.evidence` picture `strike-ready` of the scenario
`look-night-1-lamp`). Give the mark a dark edge or a second shape that reads on a pale ground, in this card's look.
