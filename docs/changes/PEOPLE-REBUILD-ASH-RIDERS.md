# Ash riders in the Dusthawk

The Scablands frame seats the raider in the moving Dusthawk and keeps the wreck empty when his crew leaves. Reusing the car restores its stock driver. Night 2 and the Road Rats keep their own crews.
The gloves reach the 23 mm steering-wheel rim within 8.7 and 3.6 mm of its centreline. The hood clears the roof by 19 mm and the boots clear the floor by 52 and 37 mm. Only the raider’s driving clip changed.
One photographic fit replaces most stretched lines under the smotherer’s pack arm. All his mesh buffers and eleven clips match the release. The thrower retains his accepted model.
At `1063ee8fe`, 108/109 ordinary lane suites passed, including core, both replay guards, world composition and all four named rider/body suites. The remaining two selected Blender suites passed (480 placement checks and 21 Vesper cases). The three Ash body checks and final grip measurements passed on `4075b5c8e`.
After the walking fix `3515c057c` joined at `dad68d88a`, the outstanding walking suite passed 40/40 with all 2,791 pinned boxes. The real Wash frame passed again and the production build passed in 1.81 s.
The ordinary Wash check failed on the missing rider before the frame fix and passed afterwards. Added assertions cover actual driver exit, wreck, reuse, Night 2, Road Rats, cabin clearance and wheel contact. Replay fingerprints and existing assertions are unchanged.
Private Chrome passed all three Wash difficulties. The final camera on `7988a11b7` passed 12 photos and the regular Night 1 lamp passed 21, both with zero warnings/errors. Both same-angle coat stands passed.
**Removed** the single saddle offset and the stock helmet on occupied and vacated Ash cars. Claude confirmed the Dusthawk is the Ash roster. Other vehicles belong to `ASH-VEHICLES`.

## For Claude to review
Compare `ashriders.jpg` and `ashcoat.jpg`. At 17.7 m the hood is small, especially at night behind glass. The coat still has a short angular seam above the belt.

## For Claude to run
In a private Wash run, approach the first Dusthawk by day or night, look through its side window, disable it and watch both men leave the empty car.
