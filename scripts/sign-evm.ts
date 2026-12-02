// Offline signer for the Diana demonstration. Public registry responses and RPC
// reads are supplied by the broadcaster. Only signed wire bytes leave this process.
import { decodeFunctionResult, encodeFunctionData, getAddress, hexToBytes, toHex, type Hex } from "viem"
import { pqSign } from "@qorechain/qoresign"
import { abi, bidder } from "@hush/seal/live"
import { createOrderCommitment, createOrderSalt, createRevealMessage, envelopeToText, openOrderForBatch, sealOrderForBatch } from "@hush/seal"
import { account, roles, type Role } from "./demo-account"
import { writeFile } from "node:fs/promises"

const [role, action, nonce, gasPrice, ...params] = process.argv.slice(2)
if (!roles.includes(role as Role)) throw new Error("Unknown role")
const identity = await account(role as Role)
const user = bidder(identity.mnemonic)
const root = ".hush-demo/"
const gas = action === "settle" || action === "create" ? 1200000n : 3000000n
if (BigInt(gasPrice) * gas > 2n * 10n ** 18n) throw new Error("Gas fee exceeds 2 test QOR")
let to: Hex | undefined
let data: Hex
if (action === "deploy") {
 if (role !== "deployer") throw new Error("Expected deployer")
 data = (await Bun.file("contracts/out/PrivateBatch.sol/PrivateBatch.json").json()).bytecode.object
} else {
 to = getAddress((await Bun.file("apps/web/public/diana.json").json()).address)
 const id = BigInt(params[0])
 switch(action) {
  case "create":
   data = encodeFunctionData({abi,functionName:"createBatch",args:[id,BigInt(params[1])]}); break
  case "submit": {
   const side = role === "seller" ? "SELL" : "BUY"
   const order = {side, amount:params[1], limit:params[2],salt:createOrderSalt()} as const
   const fetchRegistry = async (url: string) => {
    const endpoint = new URL(url)
    const kind = ["kem","account"].find(k => endpoint.pathname === "/qorechain/pqc/v1/" + k + "/" + identity.address.bech32)
    if (!kind || endpoint.origin !== "https://api-testnet.qore.host") throw new Error("Unexpected registry request")
    return Response.json(await Bun.file(root + role + "-" + kind + ".json").json())
   }
   const sealed = await sealOrderForBatch({batchId:id,bidderAddress:user.address,recipients:[{address:user.address,card:user.card}],order,fetch:fetchRegistry})
   data = encodeFunctionData({abi,functionName:"submitOrder",args:[id,toHex(sealed.envelope),sealed.commitment]}); break
  }
  case "reveal": {
   const index = BigInt(params[1])
   const result = (await Bun.file(root + "order-" + index + ".json").json()).result
   const [owner,commitment,envelope] = decodeFunctionResult({abi,functionName:"orders",data:result})
   if (getAddress(owner) !== user.address) throw new Error("Wrong bidder")
   const order = openOrderForBatch({batchId:id,bidderAddress:owner,keys:user.keys,envelopeText:envelopeToText(hexToBytes(envelope))})
   const input = { ...order,batchId:id,bidderAddress:owner,chainId:9800n,contract:to,orderId:index }
   if (createOrderCommitment(input) !== commitment) throw new Error("Commitment mismatch")
   const sig = toHex(pqSign(user.pq.secretKey,hexToBytes(createRevealMessage(input))))
   data = encodeFunctionData({abi,functionName:"revealOrder",args:[id,index,order.side==="BUY"?0:1,BigInt(order.amount),BigInt(order.limit),order.salt,sig]}); break
  }
  case "settle":
   data = encodeFunctionData({abi,functionName:"settleBatch",args:[id]}); break
  default: throw new Error("Unknown operation")
 }
}
const raw = await user.wallet.account.signTransaction({chainId:9800,type:"legacy",nonce:Number(BigInt(nonce)),gasPrice:BigInt(gasPrice),gas,to,data,value:0n})
await writeFile(root + role + "-evm.json",JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_sendRawTransaction",params:[raw]}),{mode:0o600})
