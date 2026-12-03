# QA-STATUS-LANE-PATHS

- Status Markdown shows integration-relative lane folders with forward slashes, `outside <name>`, or `unknown`.
- JSON keeps full worktree paths. The fixture checks the written page and the JSON paths.
- On `b430833d1`, 15 lane suites passed, including the status, board, hygiene, core and both replay suites.
- The integration fixture (10 checks) and `npm run build` passed on `b430833d1`.
- World composition failed on Node 24 at the same Pacific Canyon hash on `b430833d1` and base `fd7db5908`.
  All 65 world composition checks passed on `b430833d1` with Node 22.
- For Claude to run on the laptop: `test-full-check`, `test-course-kit`, and the board's Recycle Bin fixtures.
  Refresh the tracked status page at merge. The lane runner left `test-first-person-polish` to the night check.
- Added path assertions. No existing assertions changed and no fingerprints were re-recorded.
- **Removed** Absolute lane-folder values from the Markdown table.
