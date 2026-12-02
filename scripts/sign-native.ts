// Prepare an offline-signed Diana transaction for submission to the public REST endpoint.
import { buildRegisterPqcKeyMsg, deriveUnifiedAccount, EthNativeSigner, KEM_ALGORITHM_ML_KEM_1024, msg, openEvmWindowMsg, signProofOfPossession, type EthTxParams } from "@qorechain/sdk"
import { hexToBytes, isAddress } from "viem"
import { deriveSealKeys } from "@hush/seal"
import { account, roles, type Role } from "./demo-account"
import { writeFile } from "node:fs/promises"

const [role, action, number, sequence, target] = process.argv.slice(2)
if (!roles.includes(role as Role)) throw new Error("Unknown role")
const { mnemonic } = await account(role as Role)
const user = await deriveUnifiedAccount(mnemonic)
const chainId = "qorechain-diana"
let messages: EthTxParams["messages"]
switch (action) {
 case "register":
  messages = [buildRegisterPqcKeyMsg(user.cosmos,{ pqcKeypair:user.pqc,ecdsaPubkey:hexToBytes(user.publicKey as `0x${string}`),proofOfPossession:signProofOfPossession({chainId,account:user.cosmos,keypair:user.pqc}) })]; break
 case "kem":
  messages = [msg.pqc.registerKemKey({sender:user.cosmos,algorithmId:KEM_ALGORITHM_ML_KEM_1024,publicKey:deriveSealKeys({mnemonic}).mlkemPublicKey})]; break
 case "fund-seller":
  if (role !== "deployer") throw new Error("Only deployer funds seller")
  messages = [{typeUrl:"/cosmos.bank.v1beta1.MsgSend",value:{fromAddress:user.cosmos,toAddress:(await account("seller")).address.bech32,amount:[{denom:"uqor",amount:"5000000"}]}}]; break
 case "window":
  if (target ? !isAddress(target) : role !== "deployer") throw new Error("Invalid window scope")
  messages = [openEvmWindowMsg({sender:user.cosmos,blocks:1800n,maxTxs:target?20n:1n,maxValue:target?15000000n:3000000n,allowedTargets:target?[target]:[]})]; break
 default: throw new Error("Unknown action")
}
const signed = new EthNativeSigner(user,{signMode:action==="register"?"classical":"hybrid",signBytesVersion:"v2"}).sign({messages,chainId,accountNumber:BigInt(number),sequence:BigInt(sequence),fee:{amount:[{denom:"uqor",amount:"100000"}],gas:"800000"},signBytesVersion:"v2"})
await writeFile(".hush-demo/"+role+"-native.json",JSON.stringify({tx_bytes:Buffer.from(signed.txRawBytes).toString("base64"),mode:"BROADCAST_MODE_SYNC"}),{mode:0o600})
