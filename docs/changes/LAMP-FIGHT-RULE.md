# LAMP-FIGHT-RULE

The two Ash Men share a foot fight rule with solid bodies, melee, airborne sacks and brand hits. The lamp can fall while the player is down. Recovery and the hearth notice carry through the closing talk.
Before, `test-world-job-mode` measured full health on recovery, at the last lit lamp on Easy and at the hearth on Medium or Hard. Night 1 now wakes the player at the hearth with half health.
The scripted walker held 26/40 on Easy and 6/40 on Medium. It retreated on 14 Easy runs.
On `2ab474c49`, the four guards, Night 1 and Easy, world-job mode, Everburn Job 2, on foot, walking solids, Scablands scene and build passed. The default Everburn run finished all nine jobs before I stopped its extra road checks.
On `f38cb4442`, the four guards, Night 1, world-job mode, Everburn Jobs 2 and 3, scoped Everburn Easy Light the Town (10/10) and build passed.
Changed assertions in `test-night-1` name the smotherer's new kind and prove the same lamp loss while down. Its ending fixtures now use the new combat state and its path proof uses the native mover's grade.
**Removed** Night 1's harmless retreat after a brand swing and the player's position as the ash throw cue's origin.

## For Claude to review
Review the fight numbers and changed assertions, including the closing-talk recovery path through normal game steps.
## For Claude to run
Run LAMP-PLAY after LAMP-FIGHT-LOOK. Compare a held lamp, a lost lamp, and arrival without a fight. Try returning to defend the lamp after healing.
