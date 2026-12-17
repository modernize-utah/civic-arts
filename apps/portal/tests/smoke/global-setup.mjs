import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const portal = fileURLToPath(new URL("../..", import.meta.url));

export default function globalSetup() {
  const run = (script, ...args) => execFileSync("node", ["--import", "tsx", script, ...args], { cwd: portal, stdio: "inherit" });
  run("tests/db/support/seed.mjs");
  run("tests/smoke/world.mjs", "teardown");
  run("tests/smoke/world.mjs", "setup");
}
