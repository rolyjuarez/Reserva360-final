const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './contratos', testMatch: '**/*.pact.test.js', fullyParallel: false, workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'artifacts/playwright-contract', open: 'never' }], ['junit', { outputFile: 'artifacts/contract-junit.xml' }]],
  outputDir: 'artifacts/contract-results', timeout: 60000
});
