import { defineConfig } from 'vite';
import { buildVersionPlugin } from './tools/build-version-plugin.mjs';
import { careerCopyPlugin } from './tools/career-copy-plugin.mjs';
import { showBoardPlugin } from './tools/show-board-plugin.mjs';

// Offline-only: no proxy, no external origins. strictPort so verification can
// rely on the pinned port (brief requires 5174 for The Duel).
export default defineConfig({
  // careerCopyPlugin: the live preview on 5174 keeps a copy of the career in a file on this laptop.
  // showBoardPlugin: the same server keeps the Show Night board everyone on this laptop shares (SHOW-LEADERBOARD).
  plugins: [buildVersionPlugin(), careerCopyPlugin(), showBoardPlugin()],
  server: { port: 5174, strictPort: true },
  preview: { port: 5174, strictPort: true },
});
