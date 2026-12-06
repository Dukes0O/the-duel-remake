import { defineConfig } from 'vite';
import { buildVersionPlugin } from './tools/build-version-plugin.mjs';
import { careerCopyPlugin } from './tools/career-copy-plugin.mjs';

// Offline-only: no proxy, no external origins. strictPort so verification can
// rely on the pinned port (brief requires 5174 for The Duel).
export default defineConfig({
  // careerCopyPlugin: the live preview on 5174 keeps a copy of the career in a file on this laptop.
  plugins: [buildVersionPlugin(), careerCopyPlugin()],
  server: { port: 5174, strictPort: true },
  preview: { port: 5174, strictPort: true },
});
