# Dual-Interface Checker

USDC on Arc is one balance with two interfaces: native (18 decimals, gas and `msg.value`) and ERC-20 (6 decimals at `0x3600000000000000000000000000000000000000`, transfers and allowances). This package encodes the documented failure modes as small, dependency-free checks. Background: [`guide/dual-interface-accounting.md`](../../guide/dual-interface-accounting.md). Failure-mode fixtures: [`fixtures/failure-modes.md`](fixtures/failure-modes.md).

*Independent open-source tool, not official Circle or Arc software. Status as of December 15, 2026.*

## Library usage

```js
// Not yet published to npm — import from a clone of this repo:
import {
  checkBalanceConsistency,
  checkMaxFeePerGas,
  filterDepositLogs,
} from "../../packages/dual-interface-checker/src/index.js";

// eth_getBalance (18 decimals) vs balanceOf (6 decimals): same balance.
const view = checkBalanceConsistency({
  nativeBalance: 1_500_000_000_000_000_000n, // 1.5 USDC
  erc20Balance: 1_500_000n,
});
console.log(view.ok); // true

// Transactions below Arc's 20 gwei floor may pend, fail, or drop silently. Clamp first.
const fee = checkMaxFeePerGas(1n);
console.log(fee.ok, fee.clamped); // false 20n

// Deposit detection: count only the system-emitter Transfer stream.
const deposits = filterDepositLogs(receipt.logs);
```

## CLI usage

```bash
node bin/cli.js balance 1500000000000000000 1500000
# { "ok": true, "expectedErc20": "1500000", "actualErc20": "1500000", "dust": false, "warning": null }

node bin/cli.js fee 1
# { "ok": false, "clamped": "20", "warning": "maxFeePerGas below Arc's 20 gwei floor; ..." }
# exit code 1

node bin/cli.js convert-native 123
# { "native": "123", "erc20": "0", "dust": true }
```

Exit codes: `0` check passed, `1` check failed, `2` usage error. Output is JSON, so the CLI drops into CI scripts directly.

## Tests

```bash
npm test   # node --test, no dependencies to install
```
