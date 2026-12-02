import { generateMnemonic, english } from "viem/accounts"
import { addressFromPublicKey, deriveCanonicalPqKey, deriveClassicalKey } from "@qorechain/qoresign"
import { readFile, writeFile } from "node:fs/promises"

const envFile = new URL("../.env.hush-demo", import.meta.url)
export const roles = ["deployer", "buyer", "seller"] as const
export type Role = typeof roles[number]
async function wallets() {
  try { return await readFile(envFile, "utf8") } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
  }
  let first: string
  try { first = JSON.parse(await readFile(new URL("../.hush-demo/bidder.json", import.meta.url), "utf8")).mnemonic }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
    first = generateMnemonic(english)
  }
  const content = roles.map(role => "HUSH_" + role.toUpperCase() + '_MNEMONIC="' + (role === "deployer" ? first : generateMnemonic(english)) + '"').join("\n") + "\n"
  try {
    await writeFile(envFile, content, { flag: "wx", mode: 0o600 })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error
  }
  return readFile(envFile, "utf8")
}
export async function account(role: Role = "deployer") {
  const mnemonic = new RegExp('^HUSH_' + role.toUpperCase() + '_MNEMONIC="([^"]+)"$', "m").exec(await wallets())?.[1]
  if (!mnemonic) throw new Error("Missing wallet for " + role)
  const classical = deriveClassicalKey({ mnemonic, type: "eth_secp256k1" })
  const address = addressFromPublicKey(classical.publicKey, classical.type)
  const pq = deriveCanonicalPqKey({ mnemonic, address: address.bech32 })
  return { mnemonic, classical, address, pq }
}
if (import.meta.main) for (const role of roles) {
  const { address } = await account(role)
  console.log(role, address.bech32, address.hex)
}
