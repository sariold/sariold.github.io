import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:4183";
export default defineConfig({
  testDir: "./tests",
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4183 --strictPort",
    url: baseURL,
  },
  use: { baseURL },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["iPhone 15 Pro"], viewport: { width: 393, height: 700 } } },
  ],
});
