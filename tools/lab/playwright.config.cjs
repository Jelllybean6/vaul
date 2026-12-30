const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
  testMatch: 'lab.spec.cjs',
  workers: 2,
  timeout: 20000,
  use: { baseURL: 'http://127.0.0.1:4188' },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1280, height: 840 } } },
    {
      name: 'touch',
      testMatch: ['lab.spec.cjs', 'mobile.spec.cjs'],
      use: { ...devices['iPhone 13'], browserName: 'webkit' },
    },
    {
      name: 'android',
      testMatch: ['lab.spec.cjs', 'gestures.spec.cjs'],
      use: { ...devices['Pixel 7'], browserName: 'chromium' },
    },
    { name: 'firefox', use: { browserName: 'firefox', viewport: { width: 1280, height: 840 } } },
  ],
  webServer: { command: 'node serve.cjs', url: 'http://127.0.0.1:4188', reuseExistingServer: false },
});
