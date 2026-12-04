import { defineConfig } from "vitest/config";

// Firestore security rule tests. Run through the emulator with `npm run test:rules`.
export default defineConfig({
  test: {
    include: ["tests/rules/**/*.test.ts"],
    environment: "node",
    testTimeout: 15000,
    fileParallelism: false,
  },
});
