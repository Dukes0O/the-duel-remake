# BRIDGE-WALK-BLOCKED decision

The current lane fails the free-pose assertion, not the centre/listener walk.
Both directions of that walk are clear. Clinker's seated origin overlaps the
drawn kerb cell `site-walk/girder-bridge/337` with the normal 0.34 m body radius.
Commit f35b4c07a moved his seat 0.06 m toward that kerb on 11 December.

Options: shorten the kerb's collision, move the listener, or move Clinker inward.
Pick: return his seat to `clinkerAt`, 0.06 m inward. Keep the drawn kerb solid,
the listener, his sitting action, facing and blanket. No assertion changes.
The original crossing commits 14d5c2444 and 525fa3034 did not move these poses.
No 11/12 December change to the crossing cells explains a blocked listener walk.

Integration advanced by cc6f9c24c after this lane started; it changes night-check
records and status only. The lane must not merge integration; the laptop merges.
