import { execFileSync } from "node:child_process";

/** Creates the test database if needed and brings its schema up to date. */
export default function setup() {
  execFileSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit", env: process.env });
}
