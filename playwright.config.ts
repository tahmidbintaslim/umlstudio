import { defineConfig } from "@playwright/test";

// E2E + visual tests. Run against a local build (npm run build && npm start) or a deploy:
//   BASE_URL=https://umlstudio.tahmid.space npx playwright test
const baseURL = process.env.BASE_URL || "http://localhost:3000";

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    // The live site asks about analytics; tests start with "no" so the question never covers the page.
    storageState: { cookies: [], origins: [{ origin: new URL(baseURL).origin, localStorage: [{ name: "umlstudio:analytics", value: "no" }] }] },
    viewport: { width: 1440, height: 900 },
    trace: "off",
  },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: "disabled", caret: "hide" } },
  // One baseline for every OS: fonts are self-hosted, so renders match closely across machines.
  snapshotPathTemplate: "e2e/__screenshots__/{testFileName}/{arg}{ext}",
});
