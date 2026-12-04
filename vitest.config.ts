import { defineConfig } from "vitest/config";

// Kept separate from vite.config.ts so tests don't load the TanStack Start
// and Netlify plugins. Core tests run in plain Node.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
