import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

test("the packed MCP tools and both hook entry points share path-specific receipts", async (t) => {
  const home = realpathSync(mkdtempSync(join(tmpdir(), "layer-guard-test-")));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const pack = fileURLToPath(new URL("../scripts/pack-magpie.mjs", import.meta.url));
  const archive = execFileSync(process.execPath, [pack], { cwd: home, encoding: "utf8" }).trim();
  const files = execFileSync("tar", ["-tzf", archive], { cwd: home, encoding: "utf8" });
  assert.deepEqual(files.trim().split("\n").sort(), [
    "LICENSE", "README.md", "bridge.mjs", "bridge.py", "hook.mjs", "hooks/hooks.json", "index.mjs",
    "layer_guard/__init__.py", "layer_guard/check.py", "layer_guard/hook.py", "layer_guard/mcp.py",
    "layer_guard/receipts.py", "layer_guard/rules.py", "package.json",
  ].map((file) => `package/${file}`));
  execFileSync("tar", ["-xzf", archive], { cwd: home });
  const dir = join(home, "package");
  const manifest = JSON.parse(readFileSync(join(dir, "package.json")));
  assert.equal(manifest.scripts, undefined);
  assert.equal(manifest.dependencies, undefined);
  const { LayerGuard } = await import(pathToFileURL(join(dir, manifest.main)));
  const root = join(home, "project with spaces");
  mkdirSync(root);
  process.env.HOME = home;
  process.env.LAYER_GUARD_HOME = home;
  const rules = join(home, "rules.toml");
  writeFileSync(rules, 'version=1\n[categories.test]\nallowed=["tests/**"]\npreferred="tests"\n');
  const plugin = await LayerGuard({ directory: root });
  const before = plugin["tool.execute.before"];
  const { check_file_creation: check, list_categories: list } = plugin.tool;
  assert.deepEqual(list.args.required, ["root"]);
  await assert.rejects(list.execute({ root: "." }), /root/);
  await assert.rejects(check.execute({ category: "test", path: "tests/x" }), /root/);
  assert.equal(JSON.parse(await list.execute({ root })).categories[0].name, "test");
  const path = "tests/test_cart.py";
  const args = { category: "test", root, path };
  const write = () => before({ tool: "write" }, { args: { filePath: path } });
  const event = { cwd: root, tool_name: "Write", tool_input: { file_path: path } };
  const hook = (input) => execFileSync(process.execPath, [join(dir, manifest.bin["magpie-layer-guard-hook"])], {
    input: JSON.stringify(input), encoding: "utf8",
  });
  await assert.rejects(check.execute({ ...args, path: "src/test_cart.py" }), /suggested_path/);
  await assert.rejects(write(), /check_file_creation/);
  assert.equal(JSON.parse(hook(event)).hookSpecificOutput.permissionDecision, "deny");
  assert.equal(JSON.parse(await check.execute(args)).decision, "allow");
  assert.equal(hook(event), "");
  await write();
  const patchText = `*** Begin Patch\n*** Add File: ${path}\n+x\n*** Add File: tests/other.py\n+y\n*** End Patch`;
  await assert.rejects(before({ tool: "apply_patch" }, { args: { patchText } }), /other.py/);
  await assert.rejects(before({ tool: "edit" }, { args: { filePath: "../outside" } }));
  writeFileSync(rules, 'version=1\n[categories.test]\nallowed=["unit/**"]\n');
  await assert.rejects(write(), /回执/);
  assert.equal(JSON.parse(hook(event)).hookSpecificOutput.permissionDecision, "deny");
  writeFileSync(rules, "[broken");
  await assert.rejects(check.execute(args), /TOML/);
  assert.equal(JSON.parse(hook(event)).hookSpecificOutput.permissionDecision, "deny");
  await before({ tool: "read" }, {});
});
