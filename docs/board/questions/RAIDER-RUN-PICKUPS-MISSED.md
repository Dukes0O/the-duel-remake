# RAIDER-RUN-PICKUPS-MISSED

What counts as contact, and does an idle car collect? The card says every touched crate, but explicitly forbids
changing existing assertions; two of those require idle cars not to collect or block a moving driver.

Options: remove the idle rule and change those assertions, or preserve steering and mend the contact geometry.
Pick: preserve steering, as required by the unchanged assertions. Use the moving car's visible ground footprint
(14-point half extents, including gun fittings) against the crate's 15-point ground ring, throughout the step.
The label floating above the crate is a sign, not a ground hit box. Cars held against a boundary with no movement
remain idle. The slowest steering can approach zero in the pure rules; keyboard and joystick use full axis speed
(90 points/second, or about 127 diagonally). Keep nearest touching moving driver, with player 1 winning exact ties.
Reuse the existing pickup flash, ring, level popup and power-up/full-power sound. No new player words are needed.
