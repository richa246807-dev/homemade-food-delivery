// Lovable config already includes tanstackStart, React, Tailwind, path aliases and nitro.
// Do not add those plugins manually.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  nitro: true,
  vite: {
    server: { host: true },
  },
});
