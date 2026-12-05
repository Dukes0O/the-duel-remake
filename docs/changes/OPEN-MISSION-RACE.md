# OPEN-MISSION-RACE
Added the race kind with a registered rival, ordered gates, three-second grid, seeded bend mistake, foul and four story outcomes.
Checked source `0fa89069120933f4985ca08c2aa4713d5b2f7a7f`, using memory only. Rule 23 on Node 22 passed 15/15 suites, including all four guards, open-race, open-missions and nine older mission suites. Production build passed.
Scripted mile, 100 seeds per level: Easy 60 wins, Medium 48, Hard 19.
Changed assertions: none in existing suites. All five new race tests failed before the kind was registered. Replay fingerprints unchanged.
Removed: nothing.
Codex decided to express soft-ground speed as a row cap in mph and the signed gap in 4.5 m car lengths.

## For Claude to review
Two runtime hooks need a scope decision. The arena ignores threadCarSpeedCap and the sound bank lacks open.race.count and open.race.go.
Please authorize the adapter and cue registrations. The rule emits those requests and events; the player currently keeps full speed on soft ground and the countdown is silent.

## For Claude to run
After the hooks and OPEN-T-SALT-MILE land, drive a marked mile on the Whites, listen to the count and go, and feel the soft shoulder.
