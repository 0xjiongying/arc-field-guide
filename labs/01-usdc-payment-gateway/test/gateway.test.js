import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createPaymentRequest,
  reconcileBalance,
  estimateFee,
  verifyPayment,
  parseUsdcToNative,
  formatUsdc,
  ARC_TESTNET_CHAIN_ID,
  SYSTEM_EMITTER_ADDRESS,
} from "../src/gateway.js";
import { USDC_ERC20_ADDRESS } from "../../../packages/dual-interface-checker/src/index.js";
import { readUnifiedBalance } from "../src/rpc.js";

const merchant = "0x1111111111111111111111111111111111111111";

test("payment request carries both decimal views and testnet chain id", () => {
  const req = createPaymentRequest({
    merchant,
    amountUsdc: "12.50",
    memo: "Invoice #001",
    id: "t1",
    createdAt: "2026-12-15T00:00:00.000Z",
  });
  assert.equal(req.chainId, ARC_TESTNET_CHAIN_ID);
  assert.equal(req.amountNative, "12500000000000000000");
  assert.equal(req.amountErc20, "12500000");
  assert.equal(req.status, "pending");
});

test("invalid merchant address and zero amount are rejected", () => {
  assert.throws(() =>
    createPaymentRequest({ merchant: "0x123", amountUsdc: "1" }),
  );
  assert.throws(() =>
    createPaymentRequest({ merchant, amountUsdc: "0" }),
  );
});

test("amount parsing and formatting round-trip", () => {
  assert.equal(parseUsdcToNative("0.000001"), 1_000_000_000_000n);
  assert.equal(formatUsdc(1_500_000_000_000_000_000n), "1.500000");
});

test("balance reconciliation shows one unified balance, tolerates dust", () => {
  const view = reconcileBalance({
    nativeBalance: 100_000_000_000_000_000_123n,
    erc20Balance: 100_000_000n,
  });
  assert.equal(view.displayUsdc, "100.000000");
  assert.equal(view.dust, true);
});

test("balance reconciliation throws on double-counted views", () => {
  assert.throws(() =>
    reconcileBalance({
      nativeBalance: 100_000_000_000_000_000_000n,
      erc20Balance: 200_000_000n,
    }),
  );
});

test("fee estimate clamps below-floor maxFeePerGas to 20 gwei", () => {
  const fee = estimateFee({ gasUnits: 21_000n, maxFeePerGasGwei: 1n });
  assert.equal(fee.wasClamped, true);
  assert.equal(fee.maxFeePerGasGwei, "20");
  // 21000 * 20 gwei = 0.00042 USDC
  assert.equal(fee.feeUsdc, "0.000420");
});

test("receipt verification counts system-emitter log only, no double-count", () => {
  const req = createPaymentRequest({
    merchant,
    amountUsdc: "12.50",
    id: "t2",
    createdAt: "2026-12-15T00:00:00.000Z",
  });
  const receipt = verifyPayment({
    request: req,
    logs: [
      { address: SYSTEM_EMITTER_ADDRESS, to: merchant, value: "12500000000000000000" },
      { address: USDC_ERC20_ADDRESS, to: merchant, value: "12500000" },
    ],
  });
  assert.equal(receipt.paid, true);
  assert.equal(receipt.status, "final");
  assert.equal(receipt.receivedUsdc, "12.500000");
  assert.equal(receipt.countedLogs, 1);
  assert.equal(receipt.ignoredLogs, 1);
});

test("unpaid request stays pending", () => {
  const req = createPaymentRequest({
    merchant,
    amountUsdc: "5",
    id: "t3",
    createdAt: "2026-12-15T00:00:00.000Z",
  });
  const receipt = verifyPayment({ request: req, logs: [] });
  assert.equal(receipt.paid, false);
  assert.equal(receipt.status, "pending");
});

test("optional RPC read reconciles mocked responses; missing URL errors clearly", async () => {
  await assert.rejects(
    readUnifiedBalance({ rpcUrl: "", address: merchant }),
    /ARC_TESTNET_RPC_URL is not set/,
  );
  const fetchImpl = async (_url, opts) => {
    const { method } = JSON.parse(opts.body);
    const result =
      method === "eth_getBalance"
        ? "0x56bc75e2d63100000" // 100 USDC native (100 * 1e18)
        : "0x5f5e100"; //         100 USDC ERC-20 (100 * 1e6)
    return { json: async () => ({ jsonrpc: "2.0", id: 1, result }) };
  };
  const view = await readUnifiedBalance({
    rpcUrl: "https://example.invalid",
    address: merchant,
    fetchImpl,
  });
  assert.equal(view.displayUsdc, "100.000000");
});
