# QA-WORLD-SIG-NODE-24

- Measured on `ba6728ea6` with Node 22.23.5 and 24.22.1. Pacific Canyon's first differing hash input was the red channel of Worn paved asphalt.
- Three.js `SRGBToLinear(211 / 255)` calls `Math.pow(0.8364464269082352, 2.4)`. Node 22 returned `0.651405637412793` and Node 24 returned `0.6514056374127929`.
- A scan past the first failure found 32 scene-hash mismatches on Node 24. Node 22 matched all 32. Pacific Canyon alone had 27 differing colour components before the outer hash.
- Chose the Node 22 diagnostic because rounding one input cannot preserve the recorded hashes. The playbook gives the cloud guard command.
- Guard change tested at `09b7cd4fd` on both runtimes. See the PR for the lane results and laptop checks. Node 24 still exits at the first exact comparison.
- Changed assertions and re-recorded signatures or replay fingerprints: none.
- **Removed** Nothing.
