/**
 * Arc USDC dual-interface accounting checks.
 *
 * USDC on Arc is one balance with two interfaces:
 * - Native: 18 decimals (gas accounting, native sends, msg.value, eth_getBalance)
 * - ERC-20: 6 decimals at 0x3600000000000000000000000000000000000000
 *   (transfers, approvals, allowances, balanceOf)
 *
 * Sources (accessed 2026-12-15):
 * - https://docs.arc.io/arc/concepts/stablecoin-native-model
 * - https://docs.arc.io/arc/references/gas-and-fees
 * - https://docs.arc.io/integrate/wallets/add-arc-to-a-wallet
 * - https://docs.arc.io/integrate/exchanges/deposits
 */

export const NATIVE_DECIMALS = 18;
export const ERC20_DECIMALS = 6;
/** 10^12 native units = 1 ERC-20 unit. */
export const SCALE = 10n ** 12n;
/** Protocol-enforced minimum maxFeePerGas, in gwei. */
export const MIN_MAX_FEE_PER_GAS_GWEI = 20n;
export const USDC_ERC20_ADDRESS = "0x3600000000000000000000000000000000000000";
export const SYSTEM_EMITTER_ADDRESS = "0xfffffffffffffffffffffffffffffffffffffffe";

/** Convert a native (18-decimal) amount to ERC-20 (6-decimal) units, truncating dust. */
export function nativeToErc20(nativeAmount) {
  return BigInt(nativeAmount) / SCALE;
}

/** Convert an ERC-20 (6-decimal) amount to native (18-decimal) units. */
export function erc20ToNative(erc20Amount) {
  return BigInt(erc20Amount) * SCALE;
}

/**
 * Dust check: amounts below 1e-6 USDC exist in the native balance and are
 * spendable as gas, but balanceOf() truncates them to 0 and ERC-20
 * transfer() cannot move them.
 */
export function hasDust(nativeAmount) {
  return BigInt(nativeAmount) % SCALE !== 0n;
}

/**
 * Consistency check between the two views of the same balance.
 * Returns ok=false when balanceOf disagrees with eth_getBalance beyond dust.
 */
export function checkBalanceConsistency({ nativeBalance, erc20Balance }) {
  const expected = nativeToErc20(nativeBalance);
  const actual = BigInt(erc20Balance);
  return {
    ok: expected === actual,
    expectedErc20: expected,
    actualErc20: actual,
    dust: hasDust(nativeBalance),
    warning:
      expected === actual
        ? null
        : "balanceOf and eth_getBalance disagree beyond dust truncation; do not display them as separate balances",
  };
}

/**
 * Double-counting guard for deposit detection.
 * Every USDC movement emits a native Transfer log (18 decimals) from the
 * system emitter. ERC-20 transfers additionally emit a 6-decimal Transfer
 * from the USDC contract. Indexers must count only the system-emitter stream.
 */
export function isCountableDepositLog(log) {
  return (
    typeof log?.address === "string" &&
    log.address.toLowerCase() === SYSTEM_EMITTER_ADDRESS
  );
}

export function filterDepositLogs(logs) {
  return logs.filter(isCountableDepositLog);
}

/**
 * Fee-floor check: transactions with maxFeePerGas below 20 gwei may remain
 * pending indefinitely, fail as `transaction underpriced`, or be silently
 * dropped with no error receipt. Ethereum/L2 defaults often sit below
 * this floor, so clamp before submitting.
 */
export function checkMaxFeePerGas(maxFeePerGasGwei) {
  const value = BigInt(maxFeePerGasGwei);
  return {
    ok: value >= MIN_MAX_FEE_PER_GAS_GWEI,
    clamped: value < MIN_MAX_FEE_PER_GAS_GWEI ? MIN_MAX_FEE_PER_GAS_GWEI : value,
    warning:
      value >= MIN_MAX_FEE_PER_GAS_GWEI
        ? null
        : "maxFeePerGas below Arc's 20 gwei floor; transaction would be silently dropped",
  };
}

/**
 * Allowance warning: an ERC-20 allowance caps only the transferFrom path.
 * The same balance can still leave as native value (msg.value), so an
 * allowance is not a cap on total USDC spending.
 */
export const ALLOWANCE_WARNING =
  "ERC-20 allowance does not cap total USDC spending; native value transfers draw from the same balance";
