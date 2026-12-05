import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

if (existsSync(".env")) process.loadEnvFile(".env");

// Same server as development, separate database.
const url = new URL(
  process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5433/ajaia_test",
);
// Every test empties the tables, so refuse anything that is not clearly a test database.
if (!url.pathname.endsWith("_test")) throw new Error("The test database name must end in _test");

const env = {
  DATABASE_URL: url.href,
  DATABASE_URL_UNPOOLED: url.href,
  SESSION_SECRET: "integration-test-secret-of-32-characters",
};
// For the migration run in global setup, which reads process.env.
Object.assign(process.env, env);

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    globalSetup: "tests/integration/global-setup.ts",
    env,
    // One database, so one file at a time.
    fileParallelism: false,
  },
});
