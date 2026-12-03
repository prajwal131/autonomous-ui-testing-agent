
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',

  outputDir: './evidence/test-results',

  use: {
    headless: false,
    screenshot: 'on',
    launchOptions: {
      slowMo: 1000
    }
  }
});
