# USDC Dual-Interface Accounting on Arc

*Status as of December 15, 2026. Independent educational resource, not official Circle or Arc documentation. Arc mainnet is live (chain ID `5042`); testnet continues for development (chain ID `5042002`).*

## The friction

USDC on Arc is one balance with two interfaces. Most accounting bugs on Arc come from three mistakes: treating the two interfaces as two assets, scaling by the wrong number of decimals, or indexing both Transfer event streams for the same movement.

None of these bugs throws an error. Balances display 10^12 times too large, deposits credit twice, allowances look like spending caps when they are not. This chapter states the model precisely, names the failure modes, and ends with a checklist. Every rule here is encoded as a test in the [dual-interface checker](../packages/dual-interface-checker/) and exercised end-to-end in [Lab 01](../labs/01-usdc-payment-gateway/).

## The mechanism

Arc uses USDC as its native gas token. There is no separate volatile token to acquire before transacting ([Arc Docs](https://docs.arc.io/arc-chain)). To make that work with existing ERC-20 tooling, the same USDC balance is exposed through two interfaces:

| | Native interface | ERC-20 interface |
|---|---|---|
| Decimals | 18 | 6 |
| Used for | Gas accounting, native sends, `msg.value`, `eth_getBalance` | Transfers, approvals, allowances, `balanceOf` |
| Address | — (protocol-level) | `0x3600000000000000000000000000000000000000` |

The ERC-20 view is the native balance with the last 12 decimal places truncated. 1.5 USDC is `1500000000000000000` in native units and `1500000` in ERC-20 units. Same money, two rulers ([Stablecoin native model](https://docs.arc.io/arc/concepts/stablecoin-native-model)).

Two consequences follow immediately:

**Dust exists.** Amounts below 1e-6 USDC — below one ERC-20 unit — exist in the native balance and are spendable as gas, but `balanceOf()` truncates them to 0 and ERC-20 `transfer()` cannot move them. A wallet can show 0.000000 USDC while the account can still pay a small fee. Reconciliation logic that treats `balanceOf` as ground truth will eventually disagree with reality by dust amounts.

**Allowances do not cap spending.** An ERC-20 allowance limits the `transferFrom` path only. The same balance can still leave the account as native value (`msg.value`), outside any allowance. Approval UX that presents an allowance as a total spending cap is wrong on Arc in a way it is not on Ethereum, where the gas token and the ERC-20 are different assets ([Wallet integration](https://docs.arc.io/integrate/wallets)).

## Transfer events: count one stream

Every USDC send, ERC-20 transfer, mint, and burn emits a native Transfer log (18 decimals) from the system emitter address `0xfffffffffffffffffffffffffffffffffffffffe`. ERC-20 transfers additionally emit a 6-decimal Transfer log from the USDC contract. One payment, two logs. Gas deductions are the exception: they emit no event ([Stablecoin native model](https://docs.arc.io/arc/concepts/stablecoin-native-model)).

Deposit detection must index only the system-emitter stream and credit raw 18-decimal values. Indexing both streams double-credits every ERC-20 deposit; truncating to 6 decimals before crediting under-credits by dust on every deposit ([Exchange deposits](https://docs.arc.io/integrate/exchanges/deposits)). Lab 01's receipt verification implements exactly this rule and its tests prove the second log is ignored.

## The fee floor

Arc's fee market uses EIP-1559 pricing with exponentially weighted moving average (EWMA) smoothing, a protocol-enforced minimum base fee of 20 Gwei, and a hard ceiling of 20,000 Gwei ([Gas and fees](https://docs.arc.io/arc/references/gas-and-fees)). The practical trap: transactions submitted with `maxFeePerGas` below the 20 Gwei floor may remain pending indefinitely, fail as `transaction underpriced`, or be silently dropped with no error receipt ([Wallet integration](https://docs.arc.io/integrate/wallets)). Ethereum and L2 defaults often sit below this floor, so ported fee logic can fail silently. Clamp `maxFeePerGas` to at least 20 Gwei before submission, every time.

Fees are denominated in USDC, so fee estimation is dollar arithmetic: a 21,000-gas transfer at the 20 Gwei floor costs 0.000420 USDC. Predictable does not mean constant — the base fee still moves with load — but it means denominated in the unit your users already hold.

## The seven failure modes

Each of these is documented in official integration guidance and encoded as a fixture in [`packages/dual-interface-checker/fixtures/failure-modes.md`](../packages/dual-interface-checker/fixtures/failure-modes.md):

1. **Double balance display** — showing native USDC and ERC-20 USDC as separate rows. They are one balance; show one row.
2. **Decimal scaling error** — scaling `eth_getBalance` output by 6 decimals instead of 18, inflating the displayed balance by 10^12.
3. **Dust invisibility** — trusting `balanceOf()` as complete truth while sub-1e-6 amounts exist natively.
4. **Double-counted deposits** — indexing both Transfer streams for the same movement.
5. **Deposit under-crediting** — truncating 18-decimal deposit amounts to 6 decimals before crediting.
6. **Silent fee-floor drop** — submitting below 20 Gwei and debugging a transaction that may never be accepted.
7. **Allowance misconception** — presenting an ERC-20 allowance as a cap on total USDC spending.

## What builders can take from it

- Treat the native 18-decimal value as the accounting source of truth; derive the 6-decimal view for display and ERC-20 calls.
- Reconcile the two views in code and fail loudly on disagreement beyond dust, instead of displaying whichever value arrived last.
- Use the checker package in CI: `arc-dual-check balance <native> <erc20>` and `arc-dual-check fee <gwei>` return JSON and meaningful exit codes.

## Limits and status

This chapter describes the live mainnet model as documented on December 15, 2026. EURC and USYC are also natively supported alongside USDC ([Arc Docs](https://docs.arc.io/arc-chain)); their interface details should be verified against current documentation before building on them — this chapter makes claims about USDC only. Opt-in privacy is planned, not live, and does not change anything in this chapter today ([System overview](https://docs.arc.io/arc/concepts/system-overview)).

## Checklist

- [ ] One unified balance row in the UI; native scaled by 18, displayed at 6.
- [ ] Deposit detection indexes only the system-emitter stream; credits raw 18-decimal values.
- [ ] `maxFeePerGas` clamped to at least 20 Gwei before every submission.
- [ ] Allowance UX states it does not cap native-value spending.
- [ ] Dust handled explicitly in reconciliation; `balanceOf` never treated as complete truth.
- [ ] Balance-view disagreement beyond dust raises an error, not a display choice.

## Sources

- Arc Docs, Arc Chain overview: https://docs.arc.io/arc-chain
- Stablecoin native model: https://docs.arc.io/arc/concepts/stablecoin-native-model
- Gas and fees: https://docs.arc.io/arc/references/gas-and-fees
- Wallet integration: https://docs.arc.io/integrate/wallets
- Exchange deposits: https://docs.arc.io/integrate/exchanges/deposits
- System overview: https://docs.arc.io/arc/concepts/system-overview

*Corrections welcome — every claim here should be traceable to a source above. See [CONTRIBUTING.md](../CONTRIBUTING.md).*
