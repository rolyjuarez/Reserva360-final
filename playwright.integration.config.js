const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './integracion', testMatch: '**/*.integration.spec.js', fullyParallel: false, workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'artifacts/playwright-integration', open: 'never' }], ['junit', { outputFile: 'artifacts/integration-junit.xml' }], ['json', { outputFile: 'artifacts/integration-results.json' }]],
  outputDir: 'artifacts/integration-results', timeout: 30000, expect: { timeout: 5000 }
});
