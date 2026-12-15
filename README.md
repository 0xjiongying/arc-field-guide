# Arc Field Guide — Mainnet Edition

An independent learning, research, and building resource for the Arc ecosystem: structured chapters, reproducible developer labs, an open-source dual-interface checker, and a verified-status ecosystem map.

> **Independent status:** This project is an independent educational initiative by [Sophia (@0xjiongying)](https://github.com/0xjiongying). It is not official Circle or Arc documentation and claims no Circle endorsement. Network status reflects public sources as of the dates noted in each document.

**As of:** December 15, 2026 · Arc public mainnet live since September 16, 2026 (chain ID `5042`); public testnet continues for development (chain ID `5042002`).

## Quickstart

```bash
# Lab 01 — accounting-safe USDC payment gateway (zero dependencies, offline)
cd labs/01-usdc-payment-gateway
node --test        # 9 tests
node src/demo.js   # full payment flow with mock data

# Dual-interface checker CLI
cd ../../packages/dual-interface-checker
node --test        # 8 tests
node bin/cli.js balance 1500000000000000000 1500000
node bin/cli.js fee 1
```

## Why this exists

Arc's official documentation is deep but reference-heavy. Builders still hit the same practical gaps: USDC's one-balance/two-interface accounting model (18-decimal native vs 6-decimal ERC-20), fee-floor behavior, deterministic-finality settlement patterns, and knowing which ecosystem projects are actually live on mainnet versus announced or testnet-only.

The Field Guide connects fundamentals, architecture, developer workflows, and practical applications into one learning path — with load-bearing claims sourced, features labeled by status — live, testnet, planned, or experimental — and corrections credited.

## First release (thin slice) — available

- [x] Chapter: [USDC dual-interface accounting](guide/dual-interface-accounting.md)
- [x] Chapter: [Mainnet production readiness](guide/mainnet-production-readiness.md)
- [x] Lab 01: [Accounting-safe USDC payment gateway](labs/01-usdc-payment-gateway/) — runnable, tested, testnet only
- [x] [Dual-interface checker](packages/dual-interface-checker/) library + CLI
- [x] [Verified-status Ecosystem Map v0](ecosystem-map/) — 12 evidence-dated entries (9 live, 2 testnet, 1 announced)
- [x] Vietnamese edition: [Kế toán USDC Dual-Interface trên Arc](guide/vi/dual-interface-accounting.md)

The full seven-part guide and five labs are the multi-quarter program this slice must prove before expansion.

## How success is measured

Tutorial completions, applications deployed, code reuse, repository contributors, accurately documented projects, and community corrections — not page views or impressions. See `research/contribution-dashboard.csv`.

## Contributing

Corrections are welcome and credited. Every factual claim needs a traceable source; see [CONTRIBUTING.md](CONTRIBUTING.md).

## Official resources

- Arc: https://www.arc.io/ · Docs: https://docs.arc.io/ · Ecosystem: https://www.arc.io/ecosystem
- Arc House: https://community.arc.io/
- Circle Developer Docs: https://developers.circle.com/ · CCTP: https://developers.circle.com/cctp · Gateway: https://developers.circle.com/gateway
- Circle GitHub: https://github.com/circlefin
