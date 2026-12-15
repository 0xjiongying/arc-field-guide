import { test } from "node:test";
import assert from "node:assert/strict";
import {
  nativeToErc20,
  erc20ToNative,
  hasDust,
  checkBalanceConsistency,
  isCountableDepositLog,
  filterDepositLogs,
  checkMaxFeePerGas,
  SYSTEM_EMITTER_ADDRESS,
  USDC_ERC20_ADDRESS,
} from "../src/index.js";

test("decimal conversion round-trips at ERC-20 precision", () => {
  assert.equal(nativeToErc20(1_500_000_000_000_000_000n), 1_500_000n); // 1.5 USDC
  assert.equal(erc20ToNative(1_500_000n), 1_500_000_000_000_000_000n);
});

test("dust below 1e-6 USDC truncates in ERC-20 view but exists natively", () => {
  const dustOnly = 999_999_999_999n; // < 1 ERC-20 unit
  assert.equal(nativeToErc20(dustOnly), 0n);
  assert.equal(hasDust(dustOnly), true);
  assert.equal(hasDust(erc20ToNative(5n)), false);
});

test("balance consistency tolerates dust, flags real disagreement", () => {
  const ok = checkBalanceConsistency({
    nativeBalance: erc20ToNative(10n) + 123n,
    erc20Balance: 10n,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.dust, true);

  const bad = checkBalanceConsistency({
    nativeBalance: erc20ToNative(10n),
    erc20Balance: 20n, // double-counted display bug
  });
  assert.equal(bad.ok, false);
});

test("deposit detection counts only the system-emitter stream", () => {
  const logs = [
    { address: SYSTEM_EMITTER_ADDRESS, value: "1000000000000000000" },
    { address: USDC_ERC20_ADDRESS, value: "1000000" },
  ];
  assert.equal(isCountableDepositLog(logs[0]), true);
  assert.equal(isCountableDepositLog(logs[1]), false);
  assert.equal(filterDepositLogs(logs).length, 1);
});

test("fee floor clamps below 20 gwei", () => {
  assert.equal(checkMaxFeePerGas(20n).ok, true);
  const low = checkMaxFeePerGas(1n);
  assert.equal(low.ok, false);
  assert.equal(low.clamped, 20n);
});
