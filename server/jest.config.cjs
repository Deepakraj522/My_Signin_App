/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/__tests__'],
  testMatch: ['**/*.test.ts'],
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      tsconfig: 'tsconfig.json',
      useESM: true,
    }],
  },
  moduleNameMapper: {
    // Redirect data-source imports to test version (MUST be before .js stripper)
    '(.*)/data-source(\\.js)?$': '<rootDir>/__tests__/test-data-source',
    // Redirect redis imports to test version
    '(.*)/redis(\\.js)?$': '<rootDir>/__tests__/test-redis',
    // Strip .js for all other ESM-style imports
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  testTimeout: 15000,
  maxWorkers: 1,
  forceExit: true,
};
