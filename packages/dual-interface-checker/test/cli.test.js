import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const cli = fileURLToPath(new URL("../bin/cli.js", import.meta.url));

test("CLI balance check passes for consistent views", async () => {
  const { stdout } = await run("node", [
    cli,
    "balance",
    "1500000000000000000",
    "1500000",
  ]);
  const out = JSON.parse(stdout);
  assert.equal(out.ok, true);
});

test("CLI fee check fails below the 20 gwei floor", async () => {
  await assert.rejects(
    run("node", [cli, "fee", "1"]),
    (err) => {
      const out = JSON.parse(err.stdout);
      assert.equal(out.ok, false);
      assert.equal(out.clamped, "20");
      return true;
    },
  );
});

test("CLI convert-native reports dust", async () => {
  const { stdout } = await run("node", [cli, "convert-native", "123"]);
  const out = JSON.parse(stdout);
  assert.equal(out.erc20, "0");
  assert.equal(out.dust, true);
});
