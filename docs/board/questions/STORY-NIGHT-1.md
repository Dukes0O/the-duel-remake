# STORY-NIGHT-1 implementation decisions

- A player who already told Night 2: keep that telling and all other progress. Offer the existing end-of-telling comparison before inserting Night 1, using the skipped opening of four embers as the baseline. Picking the old telling writes nothing.
- The last reserve lump: section 13 says both that the act begins with one ember after the pot goes out and that one burns tonight. Pick the ordinary nightly burn, with the reserve carried home as one red lump; this can leave zero at dawn. Use the existing zero-count language where needed. No extra fire is invented.
- The card names no exclusive file list. Use the existing job, HUD, save, sound and navigation hooks. app.js needs a shared-file hook, to launch and settle Night 1 through the verified profile-save path. render3d.js also needs two read-only selections for Night 1's authored camera and darkness; that camera hook cannot live in a job module. No game.js, main.js or config.js edits.
