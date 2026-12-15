/**
 * Lab 01 — Accounting-safe USDC payment gateway (Arc Testnet, chain 5042002).
 *
 * The accounting rules come from the dual-interface checker package:
 * one USDC balance, native 18-decimal view + ERC-20 6-decimal view,
 * deposits counted only from the system-emitter Transfer stream,
 * maxFeePerGas clamped to Arc's 20 gwei floor.
 *
 * Testnet only. This module never handles private keys.
 */
import { randomUUID } from "node:crypto";
import {
  checkBalanceConsistency,
  checkMaxFeePerGas,
  filterDepositLogs,
  nativeToErc20,
  erc20ToNative,
  SYSTEM_EMITTER_ADDRESS,
} from "../../../packages/dual-interface-checker/src/index.js";

export const ARC_TESTNET_CHAIN_ID = 5042002;
export { SYSTEM_EMITTER_ADDRESS };

const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

/** Parse a human USDC amount like "12.50" into native 18-decimal units. */
export function parseUsdcToNative(amount) {
  const text = String(amount).trim();
  const match = /^(\d+)(?:\.(\d{1,18}))?$/.exec(text);
  if (!match) throw new Error(`Invalid USDC amount: ${amount}`);
  const whole = BigInt(match[1]) * 10n ** 18n;
  const frac = BigInt((match[2] ?? "").padEnd(18, "0") || "0");
  return whole + frac;
}

/** Format native 18-decimal units as a USDC string with 6 decimal places. */
export function formatUsdc(nativeAmount) {
  const erc20 = nativeToErc20(nativeAmount);
  const whole = erc20 / 1_000_000n;
  const frac = String(erc20 % 1_000_000n).padStart(6, "0");
  return `${whole}.${frac}`;
}

/**
 * Create a payment request. `id` and `createdAt` are injectable for tests.
 */
export function createPaymentRequest({
  merchant,
  amountUsdc,
  memo = "",
  id = randomUUID(),
  createdAt = new Date().toISOString(),
}) {
  if (!ADDRESS_RE.test(merchant)) {
    throw new Error(`Invalid merchant address: ${merchant}`);
  }
  const amountNative = parseUsdcToNative(amountUsdc);
  if (amountNative <= 0n) throw new Error("Amount must be greater than zero");
  return {
    id,
    chainId: ARC_TESTNET_CHAIN_ID,
    merchant: merchant.toLowerCase(),
    amountUsdc: formatUsdc(amountNative),
    amountNative: amountNative.toString(),
    amountErc20: nativeToErc20(amountNative).toString(),
    memo,
    status: "pending", // pending -> final. Arc finality is deterministic; no confirmation counting.
    createdAt,
  };
}

/**
 * Reconcile the two views of one balance into a single display value.
 * Throws if the views disagree beyond dust truncation.
 */
export function reconcileBalance({ nativeBalance, erc20Balance }) {
  const check = checkBalanceConsistency({ nativeBalance, erc20Balance });
  if (!check.ok) {
    throw new Error(
      `Balance views disagree: native=${nativeBalance} erc20=${erc20Balance}. ${check.warning}`,
    );
  }
  return {
    displayUsdc: formatUsdc(BigInt(nativeBalance)),
    nativeBalance: BigInt(nativeBalance).toString(),
    erc20Balance: BigInt(erc20Balance).toString(),
    dust: check.dust,
  };
}

/**
 * Estimate the fee for a transfer, clamping maxFeePerGas to the 20 gwei
 * floor. Below-floor transactions are dropped with no error receipt.
 * Fee is denominated in USDC because USDC is Arc's native gas token:
 * fee_native_units = gasUnits * maxFeePerGasGwei * 1e9.
 */
export function estimateFee({ gasUnits = 21_000n, maxFeePerGasGwei }) {
  const fee = checkMaxFeePerGas(BigInt(maxFeePerGasGwei));
  const feeNative = BigInt(gasUnits) * fee.clamped * 1_000_000_000n;
  return {
    maxFeePerGasGwei: fee.clamped.toString(),
    wasClamped: !fee.ok,
    warning: fee.warning,
    feeNative: feeNative.toString(),
    feeUsdc: formatUsdc(feeNative),
  };
}

/**
 * Verify a payment from transaction receipt logs.
 *
 * Only system-emitter Transfer logs count (18 decimals). The ERC-20
 * contract emits a second Transfer for the same movement; counting both
 * double-credits the merchant.
 *
 * Each log: { address, to, value } where value is native 18-decimal units.
 */
export function verifyPayment({ request, logs }) {
  const deposits = filterDepositLogs(logs).filter(
    (log) => String(log.to).toLowerCase() === request.merchant,
  );
  const receivedNative = deposits.reduce(
    (sum, log) => sum + BigInt(log.value),
    0n,
  );
  const expectedNative = BigInt(request.amountNative);
  const paid = receivedNative >= expectedNative;
  return {
    requestId: request.id,
    status: paid ? "final" : "pending",
    paid,
    expectedUsdc: request.amountUsdc,
    receivedUsdc: formatUsdc(receivedNative),
    receivedNative: receivedNative.toString(),
    countedLogs: deposits.length,
    ignoredLogs: logs.length - deposits.length,
    note: paid
      ? "Deterministic finality: once the block commits, the payment is final. No confirmation counting."
      : "No matching system-emitter transfer found yet.",
  };
}

export { erc20ToNative, nativeToErc20 };
