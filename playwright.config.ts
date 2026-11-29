import { defineConfig, devices } from '@playwright/test';
import { cucumberReporter, defineBddConfig } from 'playwright-bdd';
import { assertRequiredEnv, config } from './src/config';

// Fail fast before any browser starts (also applies to `bddgen` and `--list`).
assertRequiredEnv();

const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['steps/**/*.ts', 'src/fixtures.ts'],
  tags: 'not @wip and not @quarantine',
  missingSteps: 'fail-on-gen',
});

export default defineConfig({
  testDir,
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // Retries never hide failures; a scenario opts in only with the @retries:1 tag.
  retries: 0,
  timeout: config.timeouts.test,
  expect: { timeout: config.timeouts.expect },
  reporter: [
    [process.env.CI ? 'github' : 'list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    cucumberReporter('html', { outputFile: 'reports/cucumber-report.html' }),
  ],
  use: {
    baseURL: config.baseUrl,
    testIdAttribute: 'data-test',
    actionTimeout: config.timeouts.action,
    navigationTimeout: config.timeouts.navigation,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
