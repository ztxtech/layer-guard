import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const stage = mkdtempSync(join(tmpdir(), "layer-guard-pack-"));
try {
  mkdirSync(join(stage, "hooks"));
  mkdirSync(join(stage, "layer_guard"));
  for (const file of ["index.mjs", "bridge.mjs", "hook.mjs", "bridge.py", "hooks/hooks.json", "package.json", "README.md"]) {
    copyFileSync(join(root, "src/magpie", file), join(stage, file));
  }
  for (const name of ["__init__", "check", "hook", "mcp", "receipts", "rules"]) {
    const file = `layer_guard/${name}.py`;
    copyFileSync(join(root, "src", file), join(stage, file));
  }
  copyFileSync(join(root, "LICENSE"), join(stage, "LICENSE"));
  execFileSync("npm", ["pack", "--ignore-scripts", "--pack-destination", process.cwd()], {
    cwd: stage,
    stdio: "inherit",
  });
} finally {
  rmSync(stage, { recursive: true, force: true });
}
