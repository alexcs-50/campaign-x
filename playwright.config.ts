import { defineConfig } from "@playwright/test";
const baseURL = process.env.TEST_BASE_URL || "http://127.0.0.1:3100";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 2,
  timeout: 90000,
  expect: { timeout: 15000 },
  use: {
    baseURL,
    headless: true,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: process.env.TEST_BASE_URL
    ? undefined
    : {
        command: "npm run start -- -p 3100",
        url: baseURL,
        reuseExistingServer: false,
        timeout: 60000,
      },
});
