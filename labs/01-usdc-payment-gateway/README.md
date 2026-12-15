# Lab 01 — Accounting-Safe USDC Payment Gateway

*Status: available, December 15, 2026. Arc Testnet only (chain ID `5042002`). Independent lab, not official Circle or Arc software.*

A merchant payment gateway that reconciles correctly across USDC's two interfaces. Zero dependencies, no build step, Node 22+. The accounting rules live in the [dual-interface checker](../../packages/dual-interface-checker/); background in the [dual-interface accounting chapter](../../guide/dual-interface-accounting.md).

## Run it (exact steps)

```bash
cd labs/01-usdc-payment-gateway
node --test        # 9 tests, all offline
node src/demo.js   # full flow with mock data
```

No `npm install` needed — there are no dependencies.

## Expected output

`node src/demo.js` prints a payment request for 12.50 USDC, a reconciled unified balance of `100.000000`, a fee estimate clamped from 1 gwei to the 20 gwei floor (`0.000420` USDC for a 21,000-gas transfer), and a receipt that counts 1 log and ignores 1 — ending with:

```
DEMO OK: payment verified once, not double-counted.
```

## What it does

- **Payment requests** — merchant address, amount, memo; the amount is carried in both decimal views (native 18, ERC-20 6) so nothing rescales by hand downstream.
- **Unified-balance reconciliation** — `eth_getBalance` and `balanceOf` are checked against each other and displayed as one balance. Disagreement beyond dust truncation throws instead of silently displaying a wrong number.
- **Fee-floor clamp** — `maxFeePerGas` below Arc's 20 gwei protocol floor is clamped before submission; below-floor transactions may pend indefinitely, fail as `transaction underpriced`, or drop silently with no error receipt.
- **Receipt verification** — only system-emitter Transfer logs count toward payment. The ERC-20 contract's parallel Transfer for the same movement is ignored, so merchants are never double-credited.
- **Deterministic finality** — payment status is `pending → final`. No confirmation counting, no reorg handling.

## Optional live testnet reads

Copy `.env.example` to `.env.local` and set `ARC_TESTNET_RPC_URL` to an Arc Testnet endpoint you trust. `src/rpc.js` then reads both balance views live and reconciles them. Reads only — this lab never handles private keys and never submits transactions.

## Completion criteria

Clone the repo, run the two commands above, and explain why the receipt counts one log instead of two. That is the lab. A tutorial is only complete when someone else can reproduce the result.

## Security notes

- Testnet only. Never use mainnet keys with this lab; it does not need keys at all.
- An ERC-20 allowance does not cap total USDC spending — native value transfers draw from the same balance. Any approval UI built on this lab must say so.
- Amounts below 1e-6 USDC ("dust") exist in the native balance and are spendable as gas, but `balanceOf` truncates them to 0. Reconciliation must handle dust explicitly.
