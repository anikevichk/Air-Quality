module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',

  roots: ['<rootDir>/routes', '<rootDir>'],

  testMatch: ['**/__tests__/**/*.test.ts', '**/*.spec.ts'],

  moduleFileExtensions: ['ts', 'js', 'json', 'node'],

  collectCoverageFrom: [
    'routes/**/*.ts',
    'index.ts',
    'db.ts',
  ],
    moduleNameMapper: {
  '^pg$': '<rootDir>/__mocks__/pg.js',
},

};
