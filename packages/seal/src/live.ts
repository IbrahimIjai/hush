import { createPublicClient, createWalletClient, defineChain, getAddress, hexToBytes, http, parseAbi, parseEventLogs, toHex, type Address, type Hex } from "viem"
import { privateKeyToAccount } from "viem/accounts"
import { addressFromPublicKey, deriveClassicalKey, deriveCanonicalPqKey, pqSign } from "@qorechain/qoresign"
import { createOrderSalt, createRevealMessage, createOrderCommitment, deriveSealKeys, envelopeToText, openOrderForBatch, sealOrderForBatch, signRecipientCard, type OrderSide } from "./index"

export const diana = defineChain({ id: 9800, name: "QoreChain Diana", nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 }, rpcUrls: { default: { http: ["https://evm-testnet.qore.host"] } } })
export const reader = createPublicClient({ chain: diana, transport: http(), pollingInterval: 1200 })
export const abi = parseAbi([
 "function createBatch(uint64 close,uint64 revealEnd) returns (uint256)",
 "function submitOrder(uint256 id,bytes envelope,bytes32 commitment) returns (uint256)",
 "function revealOrder(uint256 id,uint256 index,uint8 side,uint128 amount,uint128 limit,bytes32 salt,bytes signature)",
 "function settleBatch(uint256 id)",
 "function batches(uint256) view returns (uint64 close,uint64 revealEnd,uint64 count,bool finalised,uint128 price,uint256 volume)",
 "function orders(uint256,uint256) view returns (address bidder,bytes32 commitment,bytes envelope,bool revealed,uint8 side,uint128 amount,uint128 limit,uint128 fill)",
 "event BatchCreated(uint256 indexed batchId,uint64 close,uint64 revealEnd)",
 "event OrderSubmitted(uint256 indexed batchId,uint256 indexed orderId,address indexed bidder,bytes32 commitment)"
])
export function bidder(mnemonic: string) {
 const classical = deriveClassicalKey({ mnemonic, type: "eth_secp256k1" })
 const address = addressFromPublicKey(classical.publicKey, classical.type)
 const pq = deriveCanonicalPqKey({ mnemonic, address: address.bech32 })
 const keys = deriveSealKeys({ mnemonic })
 const card = signRecipientCard({ chainId: "qorechain-diana", address: address.bech32, keys, classicalKey: classical, pqKey: pq })
 const wallet = createWalletClient({ chain: diana, account: privateKeyToAccount(toHex(classical.privateKey)), transport: http() })
 return { wallet, keys, pq, card, address: getAddress(address.hex) }
}
export type Bidder = ReturnType<typeof bidder>
export function batchState(contract: Address, id: bigint) {
 return reader.readContract({ address: contract, abi, functionName: "batches", args: [id] })
}
export function orderState(contract: Address, id: bigint, index: bigint) {
 return reader.readContract({ address: contract, abi, functionName: "orders", args: [id, index] })
}
export async function confirmed(hash: Hex) {
 const receipt = await reader.waitForTransactionReceipt({ hash, timeout: 100_000 })
 if (receipt.status !== "success") throw new Error("Transaction reverted: " + hash)
 return receipt
}
export async function createBatch(user: Bidder, address: Address, bidding = 90n, revealing = 90n) {
 const close = (await reader.getBlock()).timestamp + bidding
 const receipt = await confirmed(await user.wallet.writeContract({ address, abi, functionName: "createBatch", args: [close, close + revealing] }))
 const [event] = parseEventLogs({ abi, logs: receipt.logs, eventName: "BatchCreated" })
 return { id: event.args.batchId, hash: receipt.transactionHash }
}
export async function submit(user: Bidder, address: Address, id: bigint, side: OrderSide, amount: bigint, limit: bigint) {
 const max = (1n << 128n) - 1n
 if (amount <= 0n || limit <= 0n || amount > max || limit > max) throw new Error("Enter positive whole lots and price ticks within uint128.")
 const order = { side, amount: String(amount), limit: String(limit), salt: createOrderSalt() }
 const sealed = await sealOrderForBatch({ batchId: id, bidderAddress: user.address, recipients: [{ address: user.address, card: user.card }], order })
 return confirmed(await user.wallet.writeContract({ address, abi, functionName: "submitOrder", args: [id, toHex(sealed.envelope), sealed.commitment] }))
}
export async function openOwn(user: Bidder, address: Address, id: bigint, index: bigint) {
 const [owner, commitment, envelope] = await orderState(address, id, index)
 if (getAddress(owner) !== user.address) throw new Error("Select the wallet that sealed this order.")
 const order = openOrderForBatch({ batchId: id, bidderAddress: owner, keys: user.keys, envelopeText: envelopeToText(hexToBytes(envelope)) })
 if (createOrderCommitment({ batchId: id, bidderAddress: owner, ...order }) !== commitment) throw new Error("Commitment mismatch")
 return order
}
export async function reveal(user: Bidder, address: Address, id: bigint, index: bigint) {
 const order = await openOwn(user, address, id, index)
 const message = createRevealMessage({ ...order, chainId: 9800n, contract: address, batchId: id, orderId: index, bidderAddress: user.address })
 const signature = toHex(pqSign(user.pq.secretKey, hexToBytes(message)))
 return confirmed(await user.wallet.writeContract({ address, abi, functionName: "revealOrder", args: [id, index, order.side === "BUY" ? 0 : 1, BigInt(order.amount), BigInt(order.limit), order.salt, signature] }))
}
export async function settle(user: Bidder, address: Address, id: bigint) {
 return confirmed(await user.wallet.writeContract({ address, abi, functionName: "settleBatch", args: [id] }))
}
