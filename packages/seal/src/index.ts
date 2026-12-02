import {
  envelopeFromText,
  envelopeToText,
  open,
  type RecipientCard,
  type SealKeyPair,
  type SealMode,
} from "@qorechain/qoreseal"
import { sealToAddresses } from "@qorechain/qoreseal/network"
import {
  encodeAbiParameters,
  keccak256,
  toBytes,
  type Address,
  type Hex,
} from "viem"

export const QORECHAIN_CHAIN_ID = "qorechain-diana"
export const QORECHAIN_TESTNET_REST = "https://api-testnet.qore.host"
export const CURVE_DOMAIN = keccak256(toBytes("PrivateBatch:curve:v1"))
export const REVEAL_DOMAIN = keccak256(toBytes("PrivateBatch:reveal:v1"))

export type OrderSide = "BUY" | "SELL"

export type SealedOrder = {
  side: OrderSide
  amount: string
  limit: string
  salt: Hex
}

export type SealOrderInput = {
  rest?: string
  chainId?: string
  batchId: string | bigint
  bidderAddress: Address
  recipients: Array<{ address: Address; card?: RecipientCard }>
  order: SealedOrder
  mode?: SealMode
}

export type OpenOrderInput = {
  envelopeText: string
  chainId?: string
  batchId: string | bigint
  bidderAddress: Address
  keys: SealKeyPair
}

export type OrderCommitmentInput = {
  batchId: string | bigint
  bidderAddress: Address
  side: OrderSide
  amount: string | bigint
  limit: string | bigint
  salt: Hex
}

export type RevealMessageInput = OrderCommitmentInput & {
  chainId: string | bigint
  orderId: string | bigint
}

export type CurveMessageInput = {
  chainId: string | bigint
  batchId: string | bigint
  curveCommitment: Hex
  curveHash: Hex
}

function toPositiveBigInt(value: string | bigint, name: string): bigint {
  const parsed = BigInt(value)
  if (parsed <= 0n) {
    throw new RangeError(`${name} must be greater than zero`)
  }
  return parsed
}

function isSealedOrder(value: unknown): value is SealedOrder {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false
  }

  const order = value as Record<string, unknown>
  return (
    (order.side === "BUY" || order.side === "SELL") &&
    typeof order.amount === "string" &&
    /^\d+$/.test(order.amount) &&
    typeof order.limit === "string" &&
    /^\d+$/.test(order.limit) &&
    typeof order.salt === "string" &&
    /^0x[0-9a-fA-F]{64}$/.test(order.salt)
  )
}

export function createOrderSalt(): Hex {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
  return `0x${hex}`
}

export function createOrderCommitment(input: OrderCommitmentInput): Hex {
  const batchId = toPositiveBigInt(input.batchId, "batchId")
  const amount = toPositiveBigInt(input.amount, "amount")
  const limit = BigInt(input.limit)
  if (limit < 0n) {
    throw new RangeError("limit must not be negative")
  }

  return keccak256(
    encodeAbiParameters(
      [
        { type: "uint256" },
        { type: "uint8" },
        { type: "uint256" },
        { type: "uint256" },
        { type: "bytes32" },
        { type: "address" },
      ],
      [
        batchId,
        input.side === "BUY" ? 0 : 1,
        amount,
        limit,
        input.salt,
        input.bidderAddress,
      ],
    ),
  )
}

export async function sealOrderForBatch(input: SealOrderInput) {
  const chainId = input.chainId ?? QORECHAIN_CHAIN_ID
  const batchId = toPositiveBigInt(input.batchId, "batchId")
  const plaintext = new TextEncoder().encode(JSON.stringify(input.order))
  const envelope = await sealToAddresses({
    rest: input.rest ?? QORECHAIN_TESTNET_REST,
    chainId,
    purpose: `batch:${batchId}`,
    recipients: input.recipients,
    plaintext,
    aad: new TextEncoder().encode(input.bidderAddress),
    mode: input.mode ?? "hybrid",
  })

  return {
    envelope,
    envelopeText: envelopeToText(envelope),
    commitment: createOrderCommitment({
      batchId,
      bidderAddress: input.bidderAddress,
      ...input.order,
    }),
  }
}

export function openOrderForBatch(input: OpenOrderInput): SealedOrder {
  const batchId = toPositiveBigInt(input.batchId, "batchId")
  const plaintext = open({
    chainId: input.chainId ?? QORECHAIN_CHAIN_ID,
    purpose: `batch:${batchId}`,
    envelope: envelopeFromText(input.envelopeText),
    keys: input.keys,
    aad: new TextEncoder().encode(input.bidderAddress),
  })
  const value: unknown = JSON.parse(new TextDecoder().decode(plaintext))
  if (!isSealedOrder(value)) {
    throw new TypeError("The decrypted payload is not a valid sealed order")
  }
  return value
}

export function createRevealMessage(input: RevealMessageInput): Hex {
  return encodeAbiParameters(
    [
      { type: "bytes32" },
      { type: "uint256" },
      { type: "uint256" },
      { type: "uint256" },
      { type: "uint8" },
      { type: "uint256" },
      { type: "uint256" },
      { type: "bytes32" },
      { type: "address" },
    ],
    [
      REVEAL_DOMAIN,
      BigInt(input.chainId),
      toPositiveBigInt(input.batchId, "batchId"),
      BigInt(input.orderId),
      input.side === "BUY" ? 0 : 1,
      toPositiveBigInt(input.amount, "amount"),
      BigInt(input.limit),
      input.salt,
      input.bidderAddress,
    ],
  )
}

export function createCurveMessage(input: CurveMessageInput): Hex {
  return encodeAbiParameters(
    [
      { type: "bytes32" },
      { type: "uint256" },
      { type: "uint256" },
      { type: "bytes32" },
      { type: "bytes32" },
    ],
    [
      CURVE_DOMAIN,
      BigInt(input.chainId),
      toPositiveBigInt(input.batchId, "batchId"),
      input.curveCommitment,
      input.curveHash,
    ],
  )
}

export {
  buildRegisterKemKeyMessage,
  deriveSealKeys,
  envelopeFromText,
  envelopeToText,
  generateSealKeys,
  recipientOf,
} from "@qorechain/qoreseal"
export type { RecipientCard, SealKeyPair, SealMode } from "@qorechain/qoreseal"
