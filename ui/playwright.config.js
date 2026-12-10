const { defineConfig } = require('@playwright/test');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
module.exports = defineConfig({
  testDir: '.', testMatch: '**/*.ui.spec.js', fullyParallel: false, workers: 1,
  reporter: [['list'], ['html', { outputFolder: '../artifacts/playwright-ui', open: 'never' }], ['junit', { outputFile: '../artifacts/ui-junit.xml' }]],
  outputDir: '../artifacts/ui-results', timeout: 30000, expect: { timeout: 5000 },
  use: { browserName: 'chromium', trace: 'retain-on-failure' }
});
