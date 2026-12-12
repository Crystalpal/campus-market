import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 2,
  timeout: 45000,
  use: {
    channel: 'chromium',
    baseURL: 'http://127.0.0.1:4319',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: {
      args: ['--no-proxy-server'],
    },
  },
  webServer: {
    command: 'npm run build && npm run preview -- --host 0.0.0.0 --port 4319 --strictPort',
    url: 'http://127.0.0.1:4319',
  },
})
