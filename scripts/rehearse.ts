import { account } from "./demo-account"
import { batchState, bidder, createBatch, openOwn, orderState, reader, reveal, settle, submit } from "@hush/seal/live"

const { address } = await Bun.file("apps/web/public/diana.json").json()
if (await reader.getChainId() !== 9800) throw new Error("Expected Diana")
const operator = bidder((await account()).mnemonic)
const buyer = bidder((await account("buyer")).mnemonic)
const seller = bidder((await account("seller")).mnemonic)
const batch = await createBatch(operator, address, 90n, 90n)
console.log("Batch", String(batch.id), batch.hash)
for (const [user, side, quantity, limit] of [[buyer,"BUY",5n,12n],[seller,"SELL",3n,10n],[buyer,"BUY",4n,8n]] as const) {
 console.log("Submission", (await submit(user,address,batch.id,side,quantity,limit)).transactionHash)
}
const [close,end] = await batchState(address,batch.id)
async function waitUntil(timestamp: bigint) {
 while ((await reader.getBlock()).timestamp < timestamp) await Bun.sleep(1500)
}
await waitUntil(close)
for (const [index,user] of [buyer,seller,buyer].entries()) {
 await openOwn(user,address,batch.id,BigInt(index))
 console.log("Reveal", (await reveal(user,address,batch.id,BigInt(index))).transactionHash)
}
await waitUntil(end)
console.log("Cleared", (await settle(operator,address,batch.id)).transactionHash)
const result = await batchState(address,batch.id)
if (result[4] !== 10n || result[5] !== 3n) throw new Error("Unexpected clearing result")
for (const [index,expected] of [3n,3n,0n].entries()) {
 if ((await orderState(address,batch.id,BigInt(index)))[7] !== expected) throw new Error("Unexpected fill for order " + index)
}
console.log("Verified 10 ticks, 3 matched lots, fills 3 / 3 / 0.")
