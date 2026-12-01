import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  webServer: { command: "npx --yes serve out -l 4401", url: "http://localhost:4401", reuseExistingServer: true, timeout: 60_000 },
  use: { baseURL: "http://localhost:4401" },
});
