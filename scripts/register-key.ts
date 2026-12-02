import { StargateClient } from "@cosmjs/stargate"
import { buildRegisterPqcKeyMsg, deriveUnifiedAccount, EthNativeSigner, fetchKemKey, fetchPqcStatus, isRegisteredPqcKey, KEM_ALGORITHM_ML_KEM_1024, msg, openEvmWindowMsg, signProofOfPossession, type EthTxParams } from "@qorechain/sdk"
import { deriveSealKeys } from "@hush/seal"
import { hexToBytes, isAddress, toHex } from "viem"
import { account, roles, type Role } from "./demo-account"

const chainId = "qorechain-diana"
const rest = "https://api-testnet.qore.host"
export async function prepare(role: Role, target?: string, share = false) {
 const { mnemonic } = await account(role)
 const user = await deriveUnifiedAccount(mnemonic)
 const transport = await StargateClient.connect("https://rpc-testnet.qore.host")
 try {
   if (await transport.getChainId() !== chainId) throw new Error("Expected Diana")
   async function send(messages: EthTxParams["messages"], signMode: "classical" | "hybrid") {
     const response = await fetch(rest + "/cosmos/auth/v1beta1/account_info/" + user.cosmos)
     if (!response.ok) throw new Error("Check faucet funding for " + user.cosmos + " (HTTP " + response.status + ")")
     const { info } = await response.json()
     const signer = new EthNativeSigner(user, { signMode, rest })
     const receipt = await signer.signAndBroadcast(transport, { chainId, accountNumber: BigInt(info.account_number), sequence: BigInt(info.sequence || 0), fee: { amount: [{ denom: "uqor", amount: "100000" }], gas: "800000" }, messages })
     if (receipt.code !== 0) throw new Error(receipt.rawLog || "Native transaction failed")
     console.log(role, messages[0].typeUrl, receipt.transactionHash)
   }
   const pq = await fetchPqcStatus({ rest, address: user.cosmos })
   if (!pq.registered) {
     const proofOfPossession = signProofOfPossession({ chainId, account: user.cosmos, keypair: user.pqc })
     await send([buildRegisterPqcKeyMsg(user.cosmos, { pqcKeypair: user.pqc, ecdsaPubkey: hexToBytes(user.publicKey as `0x${string}`), proofOfPossession })], "classical")
   } else if (!pq.possessionProven || !isRegisteredPqcKey(pq, user.pqc.publicKey)) throw new Error("Registered signing key mismatch")
   if (share && role === "deployer") {
     for (const receiver of ["buyer", "seller"] as const) {
       const destination = (await account(receiver)).address.bech32
       const balance = await transport.getBalance(destination, "uqor")
       if (BigInt(balance.amount) >= 5000000n) continue
       const difference = 5000000n - BigInt(balance.amount)
       await send([{ typeUrl: "/cosmos.bank.v1beta1.MsgSend", value: { fromAddress: user.cosmos, toAddress: destination, amount: [{ denom: "uqor", amount: String(difference) }] } }], "hybrid")
     }
   }
   const keys = deriveSealKeys({ mnemonic })
   const kem = await fetchKemKey({ rest, address: user.cosmos })
   if (!kem.found) await send([msg.pqc.registerKemKey({ sender: user.cosmos, algorithmId: KEM_ALGORITHM_ML_KEM_1024, publicKey: keys.mlkemPublicKey })], "hybrid")
   else if (!kem.key || toHex(kem.key.publicKey) !== toHex(keys.mlkemPublicKey)) throw new Error("Registered encryption key mismatch")
   if (target && !isAddress(target)) throw new Error("Invalid contract target")
   if (!target && role !== "deployer") throw new Error("Bidder window requires the deployed contract address")
   const window = openEvmWindowMsg({ sender: user.cosmos, blocks: 1800n, maxTxs: target ? 20n : 1n, maxValue: target ? 15000000n : 3000000n, allowedTargets: target ? [target] : [] })
   await send([window], "hybrid")
 } finally { transport.disconnect() }
}
if (import.meta.main) {
 const role = process.argv[2] as Role
 if (!roles.includes(role)) throw new Error("Usage: bun scripts/register-key.ts deployer|buyer|seller [contract]")
 await prepare(role, process.argv[3])
}
