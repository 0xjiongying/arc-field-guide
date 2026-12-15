#!/usr/bin/env node
/**
 * CLI for the Arc USDC dual-interface checker.
 *
 * Usage:
 *   arc-dual-check balance <nativeBalance> <erc20Balance>
 *   arc-dual-check fee <maxFeePerGasGwei>
 *   arc-dual-check convert-native <nativeAmount>
 *   arc-dual-check convert-erc20 <erc20Amount>
 *
 * Amounts are raw integer units (native = 18 decimals, ERC-20 = 6 decimals).
 * Output is JSON. Exit code 0 = check passed, 1 = check failed, 2 = usage error.
 */
import {
  checkBalanceConsistency,
  checkMaxFeePerGas,
  nativeToErc20,
  erc20ToNative,
  hasDust,
} from "../src/index.js";

const [command, ...args] = process.argv.slice(2);

function print(obj) {
  console.log(
    JSON.stringify(obj, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2),
  );
}

function usage() {
  console.error(
    [
      "Usage:",
      "  arc-dual-check balance <nativeBalance> <erc20Balance>",
      "  arc-dual-check fee <maxFeePerGasGwei>",
      "  arc-dual-check convert-native <nativeAmount>",
      "  arc-dual-check convert-erc20 <erc20Amount>",
    ].join("\n"),
  );
  process.exit(2);
}

try {
  switch (command) {
    case "balance": {
      if (args.length !== 2) usage();
      const result = checkBalanceConsistency({
        nativeBalance: BigInt(args[0]),
        erc20Balance: BigInt(args[1]),
      });
      print(result);
      process.exit(result.ok ? 0 : 1);
    }
    case "fee": {
      if (args.length !== 1) usage();
      const result = checkMaxFeePerGas(BigInt(args[0]));
      print(result);
      process.exit(result.ok ? 0 : 1);
    }
    case "convert-native": {
      if (args.length !== 1) usage();
      const native = BigInt(args[0]);
      print({ native, erc20: nativeToErc20(native), dust: hasDust(native) });
      break;
    }
    case "convert-erc20": {
      if (args.length !== 1) usage();
      const erc20 = BigInt(args[0]);
      print({ erc20, native: erc20ToNative(erc20) });
      break;
    }
    default:
      usage();
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(2);
}
