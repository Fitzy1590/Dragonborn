import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 180_000,
  use: { baseURL: "http://127.0.0.1:4173" },
  webServer: { command: "npx vite build --mode test --outDir dist-test && npx vite preview --outDir dist-test --port 4173 --host 127.0.0.1", url: "http://127.0.0.1:4173", reuseExistingServer: false },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 720 } } },
    { name: "phone", use: { ...devices["Pixel 7 landscape"] } },
  ],
});
