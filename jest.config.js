/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/test/unit/**/*.test.ts"],
  // Importy typu "ds/PriorityQueue" (baseUrl: src) działają jak w Rollupie.
  moduleDirectories: ["node_modules", "<rootDir>/src"],
  transform: {
    "^.+\\.ts$": ["ts-jest", { tsconfig: "tsconfig.test.json" }]
  },
  // Definiuje stałe Screeps (OK, FIND_*, ...) i czyści Game/Memory przed każdym testem.
  setupFiles: ["<rootDir>/test/setup/constants.ts"],
  setupFilesAfterEnv: ["<rootDir>/test/setup/resetGame.ts"],
  collectCoverageFrom: ["src/**/*.ts", "!src/**/*.d.ts"]
};
