# Changelog

## 2026-12-15 — Repository scaffold

- Initial structure: guide chapters, Lab 01, dual-interface checker package, ecosystem map, research notes.
- Verified three stale clone URLs in circlefin sample READMEs (arc-p2p-payments, arc-escrow, arc-fintech); evidence and draft fixes in `research/verification-2026-12-15.md`.

## 2026-12-15 — First release slice complete

- Full chapters: dual-interface accounting, mainnet production readiness.
- Lab 01 runnable: payment requests, unified-balance reconciliation, fee-floor clamp, receipt verification from system-emitter logs only. 9 tests passing, zero dependencies.
- Checker CLI (`arc-dual-check`) with JSON output and exit codes; 8 tests passing total.
- Ecosystem Map v0: 12 entries with dated primary evidence (initially 7 live, 2 testnet, 3 announced; corrected same day to 9 live, 2 testnet, 1 announced — see below).
- Vietnamese edition of the dual-interface chapter.

## 2026-12-15 — Audit corrections

- Ecosystem Map: Synthra and Wirex relabeled live with primary evidence (9 live, 2 testnet, 1 announced); Uniswap versions verified (v2/v3/v4/UniswapX); Gateway Nanopayments evidence updated to supported-networks docs; Coinbase kept announced with conflicting-source note.
- Chapters: gas deductions emit no event; below-floor fee behavior softened to match official docs; CCTP third-party assets via wrapping; permissioned Proof-of-Stake qualifier; sample-app claim scoped to checked samples.
- Research note: existing upstream clone-URL fix PRs recorded; do not file duplicates.
