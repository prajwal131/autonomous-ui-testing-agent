const { defineConfig } = require('@playwright/test');

const headed = process.env.HEADED === 'true';

module.exports = defineConfig({
  testDir: './tests',
  outputDir: './evidence/test-results',
  fullyParallel: false,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'evidence/playwright-report', open: 'never' }]
  ],
  use: {
    headless: !headed,
    screenshot: 'on',
    video: 'on',
    trace: 'retain-on-failure',
    launchOptions: {
      slowMo: headed ? Number(process.env.SLOWMO || 1000) : 0
    }
  }
});
