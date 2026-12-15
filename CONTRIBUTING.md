# Contributing

Corrections, examples, and new research are welcome. Ecosystem knowledge should not depend on one person's research.

## Evidence policy

- Every factual claim about Arc, Circle products, or ecosystem projects needs a traceable source: official documentation, official repositories, or dated primary evidence.
- Label status explicitly: **live** (mainnet), **testnet**, **announced**, **planned**, or **experimental**. Never present planned functionality as available.
- Date-stamp verification. If a claim was true when checked and later changed, update it and note the change in the corrections log.
- Distinguish verified facts from interpretation. Label inference as inference.
- Do not exaggerate project maturity: research, concept, prototype, working application, production deployment, open-source contribution, and verified adoption are different things.

## Source hierarchy

1. Official Arc documentation
2. Circle developer documentation
3. Official technical papers
4. Official GitHub repositories
5. Independent technical research
6. Ecosystem project documentation
7. Community discussions

## Code contributions

- Labs must be reproducible: setup instructions, test cases, expected results, security notes.
- Checker fixtures must cite the documented failure mode they encode.
- Never commit secrets. Environment variables only, with `.env.example` placeholders.
