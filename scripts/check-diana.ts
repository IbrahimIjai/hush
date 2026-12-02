import { createPublicClient, encodeFunctionData, hexToBytes, http, parseAbi, toHex } from "viem"
import { pqSign } from "@qorechain/qoresign"
import { account, roles } from "./demo-account"
import { diana } from "@hush/seal/live"

const rpc = createPublicClient({ chain: diana, transport: http() })
const verify = parseAbi(["function pqcVerify(bytes key,bytes signature,bytes message) view returns (bool)"])
const { pq } = await account("buyer")
const message = toHex("Hush public Diana readiness probe")
const sig = toHex(pqSign(pq.secretKey, hexToBytes(message)))
const args = [toHex(pq.publicKey), sig, message] as const
const verifier = "0x0000000000000000000000000000000000000a01"
if (process.argv.includes("--public-call")) {
 // Emits only the public eth_call payload, for use with another HTTP client.
 const probe = process.argv.includes("--changed") ? toHex("Changed readiness probe") : message
 console.log(JSON.stringify({ jsonrpc:"2.0",id:1,method:"eth_call",params:[{to:verifier,data: encodeFunctionData({abi:verify,functionName:"pqcVerify",args:[args[0],sig,probe]})},"latest"] }))
} else {
 if (await rpc.getChainId() !== 9800) throw new Error("Expected Diana chain ID 9800")
 for (const role of roles) {
   const { address } = await account(role)
   console.log(role, address.bech32, String(await rpc.getBalance({ address: address.hex as `0x${string}` })), "EVM base units")
 }
 const call = (msg: `0x${string}`) => rpc.readContract({ address:verifier,abi:verify,functionName:"pqcVerify",args:[args[0],sig,msg] })
 if (!await call(message) || await call(toHex("Changed readiness probe"))) throw new Error("Unexpected precompile signature result")
 console.log("Diana accepted the valid signature and rejected the altered message.")
}
