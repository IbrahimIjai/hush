import { account } from "./demo-account"
import { bidder, settle } from "@hush/seal/live"
const id = BigInt(process.argv[2] ?? "0")
if (id <= 0n) throw new Error("Pass a batch ID")
const { address } = await Bun.file("apps/web/public/diana.json").json()
console.log((await settle(bidder((await account()).mnemonic), address, id)).transactionHash)
