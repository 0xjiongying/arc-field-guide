/**
 * Optional live reads from Arc Testnet. Not required for the lab or tests:
 * everything works offline with mock data. Set ARC_TESTNET_RPC_URL in
 * .env.local to use these against a real endpoint you trust.
 *
 * Reads only. No keys, no transaction submission.
 */
import { reconcileBalance } from "./gateway.js";
import { USDC_ERC20_ADDRESS } from "../../../packages/dual-interface-checker/src/index.js";

async function rpcCall(rpcUrl, method, params, fetchImpl) {
  const res = await fetchImpl(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const json = await res.json();
  if (json.error) throw new Error(`RPC error: ${JSON.stringify(json.error)}`);
  return json.result;
}

/**
 * Read both views of an address's USDC balance and reconcile them:
 * eth_getBalance (native, 18 decimals) and ERC-20 balanceOf (6 decimals).
 */
export async function readUnifiedBalance({
  rpcUrl,
  address,
  fetchImpl = fetch,
}) {
  if (!rpcUrl) {
    throw new Error(
      "ARC_TESTNET_RPC_URL is not set. The lab runs offline without it; set it only for live testnet reads.",
    );
  }
  const nativeHex = await rpcCall(
    rpcUrl,
    "eth_getBalance",
    [address, "latest"],
    fetchImpl,
  );
  const balanceOfData =
    "0x70a08231" + address.toLowerCase().replace("0x", "").padStart(64, "0");
  const erc20Hex = await rpcCall(
    rpcUrl,
    "eth_call",
    [{ to: USDC_ERC20_ADDRESS, data: balanceOfData }, "latest"],
    fetchImpl,
  );
  return reconcileBalance({
    nativeBalance: BigInt(nativeHex),
    erc20Balance: BigInt(erc20Hex),
  });
}
