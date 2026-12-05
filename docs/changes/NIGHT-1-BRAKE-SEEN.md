# NIGHT-1-BRAKE-SEEN

A successful brake on the East road now names the missed ram or bolt for two seconds. A lost lump still takes priority. The bolt leaves a pale trail from muzzle to landing. The existing rider horn and shot sound remain.
Ten matched East drives at `2fa6e272e` and `161c39b30` gave Medium 139 to 147 horns (ram/bolt/sack 52/39/48 to 62/33/52) and Hard 131 to 60 (22/37/72 to 6/16/38). Arrivals rose from 6 to 9 and 0 to 10 respectively.
Four native bolts landed 0.050–0.083 s after release on `da385e180`. The six-second rider rest still starts after landing.

- Checks. On `998283541`, `night-1-look` passed on Performance and High, plus core and older suites. The unchanged Easy East proof finished 10/10 for each driver, with plain/brake/steer costs of 10/0/9. On `1dc91a293`, Night 1, world HUD, replay (306), combat replay (12), world composition (65) and build passed. Board and repository hygiene cover this note.
- Changed assertions. Both exact lines and the rendered arc failed first. New checks cover the two-second window, lump-loss priority, absence for plain drivers, actual flight endpoints and trail expiry. Existing Easy assertions and replay fingerprints stand.
- **Removed** The answered board question. Claude’s answer and the counts remain on the card.

## For Claude to review

Brake feedback reads the existing miss outcome. Hard horn frequency is tracked by NIGHT-1-HARD-RIDERS. The 0.65-second trail uses the existing shot arc. The HUD uses the attack clock to expire its reply before a later warning.

## For Claude to run

On Easy East, brake for a warned ram and bolt. Check both replies and both graphics settings, with lost-lump feedback taking priority. The private resumed-chase folder holds both 0.25-second pictures and the receipts.
