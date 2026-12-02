import { describe, expect, test } from "bun:test"
import {
  envelopeToText,
  generateSealKeys,
  recipientOf,
  seal,
} from "@qorechain/qoreseal"
import { createOrderCommitment, openOrderForBatch, type SealedOrder } from "../src"

const bidderAddress = "0x0000000000000000000000000000000000000001" as const
const batchId = 24n
const order: SealedOrder = {
  side: "BUY",
  amount: "250000000000000000000",
  limit: "874000000000000000",
  salt: `0x${"12".repeat(32)}`,
}

describe("sealed orders", () => {
  test("opens only with the matching batch and bidder context", () => {
    const keys = generateSealKeys()
    const envelope = seal({
      chainId: "qorechain-diana",
      purpose: `batch:${batchId}`,
      recipients: [recipientOf(keys)],
      plaintext: new TextEncoder().encode(JSON.stringify(order)),
      aad: new TextEncoder().encode(bidderAddress),
    })
    const envelopeText = envelopeToText(envelope)

    expect(
      openOrderForBatch({ envelopeText, batchId, bidderAddress, keys }),
    ).toEqual(order)
    expect(() =>
      openOrderForBatch({ envelopeText, batchId: batchId + 1n, bidderAddress, keys }),
    ).toThrow()
    expect(() =>
      openOrderForBatch({
        envelopeText,
        batchId,
        bidderAddress: "0x0000000000000000000000000000000000000002",
        keys,
      }),
    ).toThrow()
  })

  test("commits batch, bidder, side, amount, limit, and salt", () => {
    const commitment = createOrderCommitment({
      batchId,
      bidderAddress,
      ...order,
    })

    expect(commitment).toMatch(/^0x[0-9a-f]{64}$/)
    expect(
      createOrderCommitment({
        batchId,
        bidderAddress,
        ...order,
        salt: `0x${"13".repeat(32)}`,
      }),
    ).not.toBe(commitment)
  })
})
