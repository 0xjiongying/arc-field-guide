# Mainnet Production Readiness on Arc

*Status as of December 15, 2026. Independent educational resource, not official Circle or Arc documentation.*

## The friction

Arc's public mainnet is live since September 16, 2026 (chain ID `5042`), and the public testnet continues alongside it (chain ID `5042002`) ([Arc blog](https://www.arc.io/blog/arc-economic-os-internet)). The official sample applications checked for this guide (arc-escrow, arc-fintech, arc-p2p-payments — see [`research/verification-2026-12-15.md`](../research/verification-2026-12-15.md)) are testnet-scoped and explicitly labeled not production-ready. Moving from a working testnet sample to real money on mainnet is therefore the builder's own engineering work. This chapter names what changes, what is live, and what is still on the roadmap — because building against a roadmap feature as if it were live is the most expensive category of mistake.

## What is live, what is planned

Verb tense carries status. This table is the chapter in miniature:

| Capability | Status (Dec 15, 2026) |
|---|---|
| USDC as native gas, dual interface | Live on mainnet |
| Sub-second deterministic finality | Live on mainnet |
| EVM execution (Reth-based), Solidity tooling | Live on mainnet |
| CCTP transfers — USDC/EURC burn-and-mint, registered third-party assets via wrapping | Live |
| Gateway unified crosschain balance | Live |
| Post-quantum signature verification (`SLH-DSA-SHA2-128s`, onchain) | Live on mainnet; native wallet signing on roadmap |
| Permissioned Proof-of-Authority validator set | Live — this is the current model |
| Opt-in privacy (Arc Privacy Sector) | Planned, not live |
| Permissioned Proof-of-Stake transition | Explored for 2027, not committed |
| ARC token | Genesis mint of 10 billion completed; no commitment to public launch; fees remain USDC |

Sources: [Arc Docs](https://docs.arc.io/arc-chain), [Arc mainnet launch post](https://www.arc.io/blog/arc-economic-os-internet), [CCTP](https://developers.circle.com/cctp), [Gateway](https://developers.circle.com/gateway), [System overview](https://docs.arc.io/arc/concepts/system-overview).

## Settlement: pending, then final

Consensus is Malachite BFT, a Tendermint-based protocol: blocks pass through propose, pre-vote, pre-commit, and commit, and once more than two-thirds of validators pre-commit, the block is final and irreversible, with no reorganizations ([Consensus layer](https://docs.arc.io/arc/concepts/consensus-layer)). Block times are roughly 0.5 seconds, with deterministic finality under one second ([Arc Docs](https://docs.arc.io/arc-chain)).

For production systems this removes an entire category of code: no confirmation counting, no reorg handling, no "wait 12 blocks" heuristics. A transaction is pending or final. Webhooks, database writes, and settlement triggers can fire on commit. The discipline that replaces confirmation logic is idempotency: finality tells you a payment happened exactly once onchain; your system must still record it exactly once offchain. Lab 01 models the pending → final status transition directly.

What deterministic finality does not protect against: contract bugs, compromised keys, wrong-address sends, and accounting errors in your own ledger. Finality makes mistakes permanent faster. That argues for more pre-submission validation on Arc, not less.

## Fees under load

The fee market is EIP-1559 with EWMA smoothing of the base fee, a 20 Gwei protocol floor, and a 20,000 Gwei ceiling ([Gas and fees](https://docs.arc.io/arc/references/gas-and-fees)). Production fee logic needs three things ported Ethereum code often lacks:

1. **Clamp to the floor.** Below 20 Gwei, transactions may remain pending indefinitely, fail as `transaction underpriced`, or be silently dropped with no error receipt ([Wallet integration](https://docs.arc.io/integrate/wallets)). Silent failure is the worst failure mode in payments.
2. **Budget in dollars.** Fees are USDC-denominated; a 21,000-gas transfer at the floor costs 0.000420 USDC. Capacity planning becomes arithmetic your finance team can read.
3. **Expect movement.** Smoothed is not fixed. Under load the base fee rises toward the ceiling; fee caps and retry policy still matter.

## Accounting is the production surface

The [dual-interface chapter](dual-interface-accounting.md) is required reading before mainnet: one balance, 18-decimal native view, 6-decimal ERC-20 view, dust below 1e-6 USDC, allowances that do not cap native spending, and deposit detection that counts only the system-emitter Transfer stream. On testnet these bugs cost debugging time. On mainnet they cost money and trust, in that order.

## Validators and trust assumptions

Arc currently operates with a permissioned Proof-of-Authority validator set of known institutions, while developer access is permissionless ([Arc Docs](https://docs.arc.io/arc-chain)). A founding validator cohort was announced at mainnet launch with phased rollout; the live roster at any given date should be verified against official sources before being cited in compliance or risk documents — this guide does not assert a current validator count. Circle has described exploring a Proof-of-Authority to permissioned Proof-of-Stake transition in 2027, and completed a genesis mint of 10 billion ARC tokens as a technical milestone toward that exploration, explicitly not a commitment to publicly launch the token ([Arc blog](https://www.arc.io/blog/arc-economic-os-internet)). Beware lookalike domains and token/airdrop claims: fees are paid in USDC, and no public ARC launch has been committed.

Production readiness includes stating these assumptions plainly to your own users: who validates, what finality guarantees, and what remains roadmap.

## Privacy: design for its absence

Opt-in privacy through the Arc Privacy Sector is planned as a confidential execution environment composing with the public EVM; it is not a live mainnet feature ([System overview](https://docs.arc.io/arc/concepts/system-overview)). Applications that need transaction confidentiality today must achieve it at the application layer or wait. Do not architect a launch dependency on a roadmap date.

## Interoperability in production

CCTP moves native USDC between chains by burn-and-mint, extends burn-and-mint to EURC, and supports registered third-party assets via wrapping, with programmable hooks on arrival ([CCTP](https://developers.circle.com/cctp)). Gateway provides a unified crosschain balance spendable across supported chains ([Gateway](https://developers.circle.com/gateway)). Both are live. Production use still requires understanding attestation, message verification, finality differences between source and destination chains, and failure modes — the SDK call is the easy part. Verify supported chains and assets against current Circle documentation at integration time; support matrices change.

## Pre-launch checklist

- [ ] Dual-interface accounting implemented and tested (chapter checklist complete).
- [ ] Fee logic clamps to 20 Gwei; fee caps and retry policy defined for load conditions.
- [ ] Settlement triggers fire on finality; offchain recording is idempotent.
- [ ] No dependency on planned features (privacy, permissioned PoS, ARC token) in the launch path.
- [ ] Trust assumptions (permissioned validators, finality model) stated in user-facing docs.
- [ ] RPC strategy decided; independent verification path exists for critical reads.
- [ ] Key management reviewed; wrong-address and amount validation before submission.
- [ ] Testnet-to-mainnet config separation enforced (chain IDs `5042002` vs `5042`); no testnet keys near mainnet funds.

## Sources

- Arc Docs: https://docs.arc.io/arc-chain
- Arc mainnet launch: https://www.arc.io/blog/arc-economic-os-internet
- Consensus layer: https://docs.arc.io/arc/concepts/consensus-layer
- System overview: https://docs.arc.io/arc/concepts/system-overview
- Gas and fees: https://docs.arc.io/arc/references/gas-and-fees
- CCTP: https://developers.circle.com/cctp
- Gateway: https://developers.circle.com/gateway

*Corrections welcome — see [CONTRIBUTING.md](../CONTRIBUTING.md).*
