# Verification notes — 2026-12-15

## Upstream sample README clone-URL defects (verified live)

All three defects first observed in search snippets (crawl ~2026-12-11) were re-verified against the live READMEs on 2026-12-15. Each README instructs users to clone a personal-account repository instead of the canonical `circlefin/*` repository the README itself lives in.

| Repo | README commit observed | Clone instruction in README | Canonical repo |
|---|---|---|---|
| circlefin/arc-p2p-payments | 499d1f5fb0ea85b0b3d4f38fdcca00e668f6c351 | `git clone git@github.com:akelani-circle/arc-p2p-payments-public.git` then `cd arc-p2p-payments-public` | https://github.com/circlefin/arc-p2p-payments |
| circlefin/arc-escrow | d5006bc44518db7ee85ad9bc645646c04bf4c090 | `git clone git@github.com:akelani-circle/workflow-escrow-refund-protocol.git` then `cd workflow-escrow-refund-protocol` | https://github.com/circlefin/arc-escrow |
| circlefin/arc-fintech | 0b10d386ce2a30e1a0572f28a5aad4aaf4fc66e6 | `git clone git@github.com:akelani-circle/fintech-starter.git` then `cd fintech-starter` | https://github.com/circlefin/arc-fintech |

Additional onboarding friction confirmed in the same READMEs:

- arc-p2p-payments requires a private-registry token for `@crcl-main/onramp-kit`; `npm install` fails with `E401` without it. Whether the token is publicly obtainable is UNVERIFIED — worth an issue question, not an assumption.
- All three samples are testnet-only and explicitly not production-ready.

## Draft fix (per repo, README only)

Replace the clone block with the canonical repository, e.g. for arc-escrow:

```bash
git clone https://github.com/circlefin/arc-escrow.git
cd arc-escrow
npm install
```

HTTPS clone is preferable in public sample READMEs because it does not require the reader to have SSH keys configured for GitHub.

## Status

- Defects: **verified present** 2026-12-15.
- **Update 2026-12-15 (later same day): equivalent clone-URL fix PRs already exist upstream, unmerged** — arc-escrow [#31](https://github.com/circlefin/arc-escrow/pull/31) and [#16](https://github.com/circlefin/arc-escrow/pull/16), arc-fintech [#38](https://github.com/circlefin/arc-fintech/pull/38), arc-p2p-payments [#9](https://github.com/circlefin/arc-p2p-payments/pull/9) (opened May–Jul 2026). Do not file duplicate PRs; support or comment on the existing ones instead. Sophia's forks carry the README fixes locally; no upstream PRs from her are open. The arc-p2p-payments private-registry token question remains unanswered and belongs in a separate issue.
