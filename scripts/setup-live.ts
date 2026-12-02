import { readFile, writeFile, mkdir } from "node:fs/promises"
import { isAddress } from "viem"
import { bidder, confirmed, reader } from "@hush/seal/live"
import { account, roles } from "./demo-account"
import { prepare } from "./register-key"

const config = new URL("../apps/web/public/diana.json", import.meta.url)
const privateDir = new URL("../.hush-demo/", import.meta.url)
await mkdir(privateDir, { recursive: true, mode: 0o700 })
for (const role of roles) {
 const { mnemonic } = await account(role)
 // Each browser import grants the authority of just one disposable testnet account.
 await writeFile(new URL(role + ".wallet.json", privateDir), JSON.stringify({ kind: "hush-diana-demo", role, mnemonic }), { mode: 0o600 })
}
if (await reader.getChainId() !== 9800) throw new Error("Expected Diana")
let deployment: { address: `0x${string}`; hash: string }
try { deployment = JSON.parse(await readFile(config, "utf8")) }
catch (error) {
 if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
 const artifact = await Bun.file(new URL("../contracts/out/PrivateBatch.sol/PrivateBatch.json", import.meta.url)).json()
 await prepare("deployer", undefined, process.argv.includes("--share"))
 const { mnemonic } = await account("deployer")
 const signer = bidder(mnemonic)
 const hash = await signer.wallet.deployContract({ abi: artifact.abi, bytecode: artifact.bytecode.object })
 const receipt = await confirmed(hash)
 if (!receipt.contractAddress) throw new Error("Missing contract address")
 deployment = { address: receipt.contractAddress, hash }
 await writeFile(config, JSON.stringify(deployment, null, 2), { flag: "wx" })
 console.log("Diana deployment", deployment)
}
if (!isAddress(deployment.address) || !await reader.getCode({ address: deployment.address })) throw new Error("Missing deployed bytecode")
for (const role of roles) await prepare(role, deployment.address, process.argv.includes("--share"))
console.log("Ready for the recording:", deployment.address)
