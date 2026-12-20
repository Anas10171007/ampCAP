import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));
const nextServer = fileURLToPath(
  new URL("./node_modules/next/server.js", import.meta.url),
);

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\//, replacement: root },
      { find: /^next\/server$/, replacement: nextServer },
    ],
  },
  test: {
    // The account-isolation suite talks to a remote Postgres (Neon), so allow
    // for connection setup and seeding beyond Vitest's 10s defaults.
    hookTimeout: 60_000,
    testTimeout: 30_000,
    server: {
      deps: {
        inline: [/next-auth/, /@auth\//],
      },
    },
  },
});
