import { defineConfig, devices } from "@playwright/test";

// Browser tests run against the built site in _site.
// Run "npm run build" first, then "npm test".

const port = 4173;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: process.env.CI ? "retain-on-failure" : "off",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `npx http-server _site --port ${port} --silent -c-1`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
});
