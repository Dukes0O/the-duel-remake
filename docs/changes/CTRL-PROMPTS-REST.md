# CTRL-PROMPTS-REST — Deep and Bowl corrections

The Deep’s chart, checklist, sonar, lift cues and Ana’s control captions read the active set. Bowl control boxes stay on one line, wheel steering reads “Wheel left or right”, and controller instructions use the shared sentence form.

- **Keyboard text changes** None. Mounted Deep prompts and all 18 Bowl snapshots matched integration `458864a4d`. The PR lists the original and replacement lines.
- **Changed assertions** Added exact Deep keyboard, paired controller, pad, unbound and rebind checks. Updated the Bowl wheel wording and key-box style assertions. The scanner now checks joined text and additional written key forms.
- **Removed** Fixed key names from the Deep HUD and duplicated steering wording from the Bowl. Ana’s four recorded transcripts retain their original words and the HUD formats the visible control captions.
- **Cloud checks** Node 22.14.0 at `174e917f4` passed 37/38 changed-lane suites, all four guards and 3/3 supplemental checks. The Deep import guard and explorer passed at `ed7e23858` after correcting the test fixture. Production build passed on `174e917f4`. Save fixtures used memory-only storage.

## For Claude to review

Read the Deep captions and Bowl controller instructions, and check the key boxes at laptop size.

## For Claude to run

With memory-only saves, run the browser scenarios `deep-explorer`, `deep-sirena` and `bowl-hud-layout`. Read the prompts on keyboard and on wheel, pedals and joystick.
