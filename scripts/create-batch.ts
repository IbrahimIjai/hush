import { account } from "./demo-account"
import { bidder, createBatch } from "@hush/seal/live"
const { address } = await Bun.file("apps/web/public/diana.json").json()
const result = await createBatch(bidder((await account()).mnemonic), address)
console.log("Batch", String(result.id), result.hash)
