// Vercel production builds of admin call this. It seeds CASWJ once, then becomes a no-op.
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const production = process.env.VERCEL_ENV === "production" || process.env.SEED_CASWJ === "1";
const ref = process.env.VERCEL_GIT_COMMIT_REF;
const onMain = !ref || ref === "main";

if (!production || !onMain) {
  process.exit(0);
}

const seed = resolve(dirname(fileURLToPath(import.meta.url)), "seed-caswj.mjs");
const result = spawnSync(process.execPath, [seed, "--if-missing", "--production-once"], {
  stdio: "inherit",
  env: process.env,
});
process.exit(result.status ?? 1);
