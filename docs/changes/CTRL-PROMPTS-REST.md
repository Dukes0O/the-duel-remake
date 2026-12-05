# CTRL-PROMPTS-REST

The practice-race briefing uses the same control wording as town sentences. Keyboard W shows the recorded engine-out caption, and a controller names the active climb control.
- **Changed assertions** The real practice briefing says “hold wheel button 5” and restores “hold SPACE” on disconnect. The menu strip, lesson-picker hint and “Machine send” fallback are pinned word for word. The engine-out fixture compares the exact transcript before using a controller and after disconnect. Build-update and lesson counts include the new checks.
- **Removed** The Climb URL and App overrides, their input and prompt plumbing, and the tests written for them.
- **Cloud at `6a3d4e68b`** Node 22.14.0 lane 163/163, all four guards, six supplemental suites and both builds passed. Course eligibility passed with the fixture correction at `0667e068b`.

## For Claude to review

The numbered ski label for an inherited, unmarked Back binding is intentional. The saved binding supplies the button number. Guided thumb bindings supply the physical name. The existing ski fixture verifies both labels.

## For Claude to run

Check `controls-help,control-course-yard,heli-first-flight,ski-view` with memory-only saves. Listen to the keyboard engine-out line and verify the device caption and practice briefing with physical controls. The PR lists the laptop-only suites.
