# CTRL-WHEEL-BASIC
Under `controls-setup`, the wheel steers directly and both pedals send their measured travel, including brake-to-reverse. The helicopter slider sets collective (rotor lift control) in Assisted and Real flight.
Wheel setup defaults to 900° of driver travel and 360° from full left to full right in the game. Both can be set for each wheel. Existing calibrations work.
On `8a0f06063`, all five card suites, pretend-device controls, standard-gamepad weapons, 101 lane suites (four workers) and the production build passed.
The keyboard pin matched 18,053 car ticks. All 306 race replay checks, 12 combat checks and 65 world checks matched. No car physics changed.
At 65 mph, full steering reached the car immediately. Its filter reached 18.1% after 8 ms, 63.2% after 42 ms and 95.0% after 125 ms. It softens a sudden turn for about an eighth of a second.
Changed assertions: none. The new test checks fractional travel, reverse, slider position, unplugging and steering response. No new game event or sound.
**Removed:** The standard-pad-only car and flight input path in controller setup mode was replaced by per-device input.
## For Claude to review
Read the steering trace in the wheel lane at `.evidence/2026-12-03/CTRL-WHEEL-BASIC/steering-trace.txt`. Real-wheel feel and final tuning await the hardware sitting.
## For Claude to run
Drive a lap and fly a job with the scripted pretend devices on a private port and memory-only saves. Check steering feel against the trace.
