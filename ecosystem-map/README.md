# Verified-Status Ecosystem Map v0

*As of December 15, 2026. Independent research, not official Circle or Arc documentation.*

The official [Arc ecosystem directory](https://www.arc.io/ecosystem) lists who is building. This map answers a harder question: what is actually live, where, with what evidence?

## How to read this map

Status labels follow the verb tense of the primary source:

- **live** — a primary source (official Arc/Circle, or the project's own docs/release) describes it as live on Arc mainnet.
- **testnet** — deployed on Arc Testnet only, or (Arc Studio) a live product that deploys to testnet only by design.
- **announced** — primary sources use future tense ("will be live soon") or conflict, with no confirmed live evidence yet. Announced is not live.
- **experimental** — prototype or research code.

A directory listing is not evidence of liveness. Every entry in [`data/projects.json`](data/projects.json) carries an evidence URL and a verified date. Entries without dated primary evidence do not ship. See [METHODOLOGY.md](METHODOLOGY.md).

## v0 entries (12)

| Project | Category | Status |
|---|---|---|
| Aave V4 | Lending | live |
| Morpho | Lending | live |
| Uniswap | Trading | live |
| StableFX | FX / Stablecoins | live |
| Circle Payments Network (CPN) | Payments | live |
| Arc App Kits | Developer tools | live |
| Gateway Nanopayments | Agentic commerce | live |
| Arc Studio | Developer tools | testnet |
| ERC-8183 reference implementation | Agentic commerce | testnet |
| Synthra | Trading | live |
| Coinbase (exchange support) | Exchanges | announced |
| Wirex | Payments | live |

Full summaries and evidence links are in [`data/projects.json`](data/projects.json). Current count: 9 live, 2 testnet, 1 announced. This is a deliberately small v0: honesty over count. The official launch post names builders across many categories; each will be added only with per-project dated evidence, not by copying the directory.

## Corrections

Status errors are expected as the ecosystem moves. Open an issue or PR with dated primary evidence; corrections are credited. Target: status-error rate under 10%, 100% of entries evidence-dated.
