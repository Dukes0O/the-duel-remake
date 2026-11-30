# NIGHT-1-DRIVE-FIX: narrow hooks for the drive fixes

The card needs input, simulation and presentation hooks beyond its four Night 1 modules.
Options: put those fixes in shared core files, or keep the rules in Night 1 and call them from existing adapters.
Pick: use the existing world-job adapter, talk rule/view, HUD, lamp view and yard screen. In app.js, add only start admission,
road retry, the recovery key and arrival handling. No game.js, main.js, render3d.js or config.js change is needed.
This checkout has no car recovery key. Use R during Night 1 bridge driving only, where R otherwise only pings underwater.
Keep other conversations' option behavior; opt the Night 1 gate into fixed question slots. Claude can review these hooks at handoff.
