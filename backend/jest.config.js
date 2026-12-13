module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  setupFiles: ['<rootDir>/src/testing/env.ts'],
  maxWorkers: 1,
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/testing/**', '!src/**/*.test.ts'],
  coverageThreshold: {
    global: { statements: 95, branches: 80, functions: 95, lines: 95 },
  },
};
