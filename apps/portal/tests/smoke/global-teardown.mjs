import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const portal = fileURLToPath(new URL("../..", import.meta.url));

export default function globalTeardown() {
  execFileSync("node", ["--import", "tsx", "tests/smoke/world.mjs", "teardown"], { cwd: portal, stdio: "inherit" });
}
