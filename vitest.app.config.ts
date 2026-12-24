// NHR - Nahid Hasan Rayan
// vitest.app.config.ts: runs the app's logic tests (no phone, no React Native)
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { testTimeout: 120000, include: ["app/test/**/*.test.ts"], environment: "node" },
});
