# HARM-CAR-BUMP

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: every road through Tin Town has to be driven again on the laptop.
**Order:** after `HARM-PEOPLE-RULE`. It opens `HARM-PLAY`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, "Everyone else can be hurt too". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "You're not going to run down Cinder with your car, but she should be bumped", and on Night
2 people hit by the car "get bumped out of the way. And maybe ... with a little bump, they get injured."

Today a story person is a solid on the cars' grid (`setStoryPeople`, `src/arena/modes/world-job.js:469-472`), so a
car that meets one stops as if it had hit a post. With `people-harm` on, the person is pushed aside out of the
car's path and the car keeps most of its speed. A bump above a set speed injures by the harm rule, and the faster
the car, the more health it takes. Nobody goes under the wheels. Opponents are not changed here: a car flings them,
as RAIDER-FLIGHT-SEEN draws.

**Checks:** `test-story-people`, `test-night-2`, `test-onfoot-car-contacts`, `test-scablands-solid`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** drive every road through Tin Town; bump a townsperson at three speeds.
