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
    server: {
      deps: {
        inline: [/next-auth/, /@auth\//],
      },
    },
  },
});
