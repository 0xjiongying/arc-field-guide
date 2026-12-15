/**
 * Offline demo: runs the full gateway flow with mock data.
 *   node src/demo.js
 */
import {
  createPaymentRequest,
  reconcileBalance,
  estimateFee,
  verifyPayment,
  SYSTEM_EMITTER_ADDRESS,
} from "./gateway.js";
import { USDC_ERC20_ADDRESS } from "../../../packages/dual-interface-checker/src/index.js";

const merchant = "0x1111111111111111111111111111111111111111";

// 1. Merchant creates a payment request for 12.50 USDC.
const request = createPaymentRequest({
  merchant,
  amountUsdc: "12.50",
  memo: "Invoice #001",
  id: "demo-request-001",
  createdAt: "2026-12-15T00:00:00.000Z",
});
console.log("Payment request:", request);

// 2. Merchant balance: one balance, two views, reconciled.
const balance = reconcileBalance({
  nativeBalance: 100_000_000_000_000_000_000n, // 100 USDC native view
  erc20Balance: 100_000_000n, //                  100 USDC ERC-20 view
});
console.log("Unified balance:", balance);

// 3. Fee estimate: an Ethereum-style 1 gwei default gets clamped to the floor.
console.log("Fee estimate:", estimateFee({ maxFeePerGasGwei: 1n }));

// 4. Customer pays. The receipt contains BOTH Transfer streams for the same
//    movement; only the system-emitter log may be counted.
const receipt = verifyPayment({
  request,
  logs: [
    {
      address: SYSTEM_EMITTER_ADDRESS,
      to: merchant,
      value: "12500000000000000000", // 12.50 USDC, 18 decimals
    },
    {
      address: USDC_ERC20_ADDRESS,
      to: merchant,
      value: "12500000", // same payment, 6 decimals — must be ignored
    },
  ],
});
console.log("Receipt:", receipt);
console.log(
  receipt.paid && receipt.receivedUsdc === "12.500000"
    ? "DEMO OK: payment verified once, not double-counted."
    : "DEMO FAILED",
);
