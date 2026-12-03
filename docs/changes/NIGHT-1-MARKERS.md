# NIGHT-1-MARKERS

- Road markers still guide progress and recovery. Their moving rings are gone. A brazier has one fixed 8 m circle within 60 m.
- A three-second stop refills a lit lump, including the reserve lump. A fresh stop can refill it again. A brazier stop never counts as stuck.
- Stepping out leaves the pot on the car until the hearth carry. Later markers let the player rejoin a route. Reaching Cinder ends the return, and R recovers to the last marker.
- Dot's oven and diner door are solid. Off the Boneyard road, the door has a closed sign and Dot waves when the player stops. The map marks “Your plan”, and the gate prompt clears the mirror.
- Cues use `world.ember.scoop`, `gate.latch` and `night.one.lamp`. The wave is silent.
- Night 1 passed at `1b6c43b3a`. Night 1 Easy, core and both replay guards passed at `7f5e4e531`. Easy break-out was 6/10 and all three steady Wash drives brought four lumps.
- World composition passed on Node 22 at `331be34c7`. Node 24 hit the existing Pacific Canyon mismatch. The build and Hot Delivery Easy passed at `331be34c7`.
- Older suites and initial results are itemized in the PR. The Scablands drawing timing check passed alone at `1cc338206`.
- Changed assertion “Your plan” follows the original choice after a road change. Bridge fights keep their marker order until the riders are beaten. Replay fingerprints are unchanged.
- For Claude to run `night-1-look` on the laptop. All 212 page programs parsed in the cloud. The pictures and sounds still need review.
- **Removed** Moving ground rings for drive markers and the one-scoop limit on each brazier.
