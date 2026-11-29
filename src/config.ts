import users from '../test-data/users.json';

/**
 * Single source of configuration (gTAA: configuration management).
 * Precedence, highest first: CLI options -> process environment -> .env -> defaults below.
 * Secret values are never logged, and the config object is never printed.
 */

const ENV_FILE = '.env';

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}

try {
  // Variables that are already set in the process environment are not overwritten.
  process.loadEnvFile(ENV_FILE);
} catch (error) {
  if (!isMissingFileError(error)) {
    throw error;
  }
}

const MISSING_PASSWORD_MESSAGE =
  'Missing UI_PASSWORD. Copy .env.example to .env or set UI_PASSWORD as an environment variable / CI secret.';

const DEFAULT_BASE_URL = 'https://www.saucedemo.com';

export const config = Object.freeze({
  // `||` (not `??`): an unset GitHub repository variable arrives as an empty string.
  baseUrl: process.env.UI_BASE_URL || DEFAULT_BASE_URL,
  users: Object.freeze(users),
  get password(): string {
    const password = process.env.UI_PASSWORD;
    if (!password) {
      throw new Error(MISSING_PASSWORD_MESSAGE);
    }
    return password;
  },
  timeouts: Object.freeze({
    test: 30_000,
    action: 10_000,
    navigation: 15_000,
    expect: 5_000,
  }),
});

/** Fails fast, before any browser starts, when a required secret is missing. */
export function assertRequiredEnv(): void {
  if (!process.env.UI_PASSWORD) {
    throw new Error(MISSING_PASSWORD_MESSAGE);
  }
}
