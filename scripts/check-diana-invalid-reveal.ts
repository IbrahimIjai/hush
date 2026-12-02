import { account } from "./demo-account"
import {
  createBatch,
  batchState,
  bidder,
  confirmed,
  orderState,
  reader,
  type Bidder,
  abi,
} from "@hush/seal/live"
import {
  createOrderSalt,
  createRevealMessage,
  sealOrderForBatch,
} from "@hush/seal"
import { hexToBytes, isAddress, toHex, type Address } from "viem"
import { pqSign } from "@qorechain/qoresign"

const deployment = await Bun.file("apps/web/public/diana.json").json() as { address: string }
if (!isAddress(deployment.address)) throw new Error("Invalid Diana contract address")

const contract = deployment.address as Address
if (await reader.getChainId() !== 9800) throw new Error("Expected Diana chain ID 9800")
if (!await reader.getCode({ address: contract })) throw new Error("No deployed contract bytecode at " + contract)

const operator = bidder((await account()).mnemonic)
const buyer: Bidder = bidder((await account("buyer")).mnemonic)
const batch = await createBatch(operator, contract, 30n, 120n)
console.log("Test batch", String(batch.id), batch.hash)

const order = {
  side: "BUY" as const,
  amount: "1",
  limit: "1",
  salt: createOrderSalt(),
}
const sealed = await sealOrderForBatch({
  batchId: batch.id,
  bidderAddress: buyer.address,
  recipients: [{ address: buyer.address, card: buyer.card }],
  order,
})
const submitted = await confirmed(await buyer.wallet.writeContract({
  address: contract,
  abi,
  functionName: "submitOrder",
  args: [batch.id, toHex(sealed.envelope), sealed.commitment],
}))
console.log("Test order", submitted.transactionHash)

const [close, revealEnd] = await batchState(contract, batch.id)
while ((await reader.getBlock()).timestamp < close) await Bun.sleep(1500)
if ((await reader.getBlock()).timestamp >= revealEnd) throw new Error("Reveal window elapsed before the rejection check")

const message = createRevealMessage({
  ...order,
  batchId: batch.id,
  bidderAddress: buyer.address,
  chainId: 9800n,
  contract,
  orderId: 0n,
})
const validSignature = pqSign(buyer.pq.secretKey, hexToBytes(message))
validSignature[0] ^= 1
const corruptedSignature = toHex(validSignature)

let rejected = false
try {
  await reader.simulateContract({
    address: contract,
    abi,
    functionName: "revealOrder",
    args: [batch.id, 0n, 0, 1n, 1n, order.salt, corruptedSignature],
    account: buyer.address,
  })
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  if (!/invalid signature/i.test(message)) {
    throw new Error("Expected the contract to reject the corrupted signature; got: " + message)
  }
  rejected = true
}

if (!rejected) throw new Error("The deployed contract accepted the corrupted PQC signature")
if ((await orderState(contract, batch.id, 0n))[3]) {
  throw new Error("Rejected simulation unexpectedly changed the order")
}
console.log("Verified: Diana's deployed contract rejected the corrupted PQC signature without broadcasting a reveal.")
