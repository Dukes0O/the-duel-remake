# BELT-NOTICED

Behind the `belt` switch, people in Tin Town and Ratchet step back and warn when they see a drawn weapon. Ratchet guards raise the alarm sooner. Sworn groups keep their exemption.
Ratchet shops and Tin Town’s forge and wash refuse armed offers and confirmations. Wrenches and hammers are fine.
Warnings and refusals use `open.encounter.leave`. Guards use the existing hail and Ratchet bell cues.

Checks on `f591857c5`: 23 suites passed, including Under the Wall, Story People, Home Ground, Open Doors, Market Day, the older town, roam, Night 2 and career suites, and all four guards. Production build passed.
New assertions cover sight blocked by a wall, stepping back, ringing the bell, and refusing and resuming trade. No existing assertion or fingerprint needed revision.
**Removed:** None.

## For Claude to review
Check the armed sight and bell timing, the Sworn exemption, and closing a trade while the weapon is still drawn.

## For Claude to run
Walk Tin Town and Ratchet with the launcher drawn, then holster it and try a shop with a wrench or hammer in hand. Listen for the warning and the Ratchet bell.
