module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  maxWorkers: 1,
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts'],
};
