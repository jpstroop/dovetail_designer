import { defineConfig } from "@playwright/test";
import { devices } from "@playwright/test";

const HOST = "127.0.0.1";
const PORT = 5175;
const ORIGIN = `http://${HOST}:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: ORIGIN,
  },
  projects: [
    { name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "safari", use: { ...devices["Desktop Safari"] } },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        launchOptions: { firefoxUserPrefs: { "webgl.force-enabled": true } },
      },
    },
  ],
  webServer: {
    command: `npx vite build && npx vite preview --host ${HOST} --port ${PORT} --strictPort`,
    url: ORIGIN,
    reuseExistingServer: false,
  },
});
