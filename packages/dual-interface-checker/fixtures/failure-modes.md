# Dual-interface failure modes (fixtures)

Each fixture encodes a documented failure mode. Sources accessed 2026-12-15.

1. **Double balance display** — showing native USDC and ERC-20 USDC as separate balance rows. They are one balance. (docs.arc.io/integrate/wallets)
2. **Decimal scaling error** — scaling `eth_getBalance` output by 6 decimals instead of 18, inflating displayed balance by 10^12. (docs.arc.io/integrate/wallets/add-arc-to-a-wallet)
3. **Dust invisibility** — `balanceOf()` returns 0 for amounts below 1e-6 USDC that still exist natively and are spendable as gas. (docs.arc.io/arc/concepts/stablecoin-native-model)
4. **Double-counted deposits** — indexing both the system-emitter Transfer stream (18 decimals) and the ERC-20 contract Transfer stream (6 decimals) for the same movement. Count only the system emitter. (docs.arc.io/integrate/exchanges/deposits)
5. **Deposit under-crediting** — truncating 18-decimal deposit amounts to 6 decimals before crediting. (docs.arc.io/integrate/exchanges/deposits)
6. **Silent fee-floor drop** — `maxFeePerGas` below 20 gwei may remain pending indefinitely, fail as `transaction underpriced`, or be silently dropped with no error receipt; Ethereum/L2 defaults often sit below the floor. (docs.arc.io/integrate/wallets; docs.arc.io/arc/references/gas-and-fees)
7. **Allowance misconception** — treating an ERC-20 allowance as a cap on total USDC spending while native value transfers draw from the same balance. (docs.arc.io/integrate/wallets)
