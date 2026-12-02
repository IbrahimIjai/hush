# PrivateBatch: Sealed Frequent Batch Auction Order Book on QoreChain

## Recording release — Hush

Hush targets the Encrypted Apps category on Diana. The implemented release uses bidder-owned envelopes, two deadlines, signed reveals and a uniform-price clearing result in integer demo lots. The contract chooses the lowest revealed limit tick that maximizes crossed volume. Eligible orders receive fills in submission order on each side. Unrevealed orders receive zero. The contract accepts no deposits.

The original proposal below records the longer-term product direction. Operator decryption, an AI price curve, threshold opening and asset transfers are outside the recording release. For current behavior, setup and security assumptions see [the runbook](DEMO.md) and [threat model](THREAT_MODEL.md).

## Original proposal

**Category:** Encrypted Apps (primary) / Post-Quantum dApp (secondary)  
**Track:** Build Before Q-Day – QoreChain Developer Fest  
**Network:** qorechain-diana (testnet, EVM chain ID 9800)  
**Core Primitives:** QoreSeal (ML-KEM-1024), ML-DSA-87, hybrid signatures, `pqcVerify` / `pqcKeyStatus` precompiles

---

## 1. Problem & Motivation

Public mempools and order books leak order details before settlement. This enables front-running, sandwich attacks, and bid shading. Classical encryption (or simple commit-reveal) is vulnerable to future quantum computers (“harvest now, decrypt later”).

**PrivateBatch** keeps orders confidential until a batch closes by sealing them client-side with **QoreSeal** (ML-KEM-1024). An optional AI/operator price curve is committed first and verified on-chain so the operator cannot adapt after seeing orders. Settlement is performed by a contract that verifies reveals with `pqcVerify` and uses `pqcKeyStatus` to enforce registered post-quantum keys.

This matches the official QoreSeal use-case example of “Sealed bids and commit-reveal” and Workshop 3 patterns.

---

## 2. High-Level Architecture

```text
┌─────────────┐       seal (QoreSeal)       ┌──────────────────┐
│   Bidder    │ ──────────────────────────► │ On-chain Batch   │
│  (browser)  │    ciphertext + commit      │ Contract         │
└─────────────┘                              └────────┬─────────┘
                                                    │
                                                    │ after deadline
                                                    ▼
┌─────────────┐       open + prove          ┌──────────────────┐
│   Bidder    │ ──────────────────────────► │ Settlement Tx    │
│ or Relayer  │    (optional reveal)        │ (pqcVerify)      │
└─────────────┘                              └──────────────────┘
```

- **Client-side sealing** (browser or Node): Uses `@qorechain/qoreseal`.
- **On-chain storage**: Only ciphertext, commitment, and metadata.
- **Settlement**: Contract verifies each opened order with `pqcVerify` (`0x0A01`) against the registered ML-DSA-87 key retrieved via `pqcKeyStatus` (`0x0A02`).
- **Operator fairness**: Operator must first post an ML-DSA-87-signed price curve / clearing parameters that the contract checks before any order can be opened.

---

## 3. Technical Flow (Detailed)

### 3.1 Key Setup (one-time per participant)

1. Account registers its **ML-DSA-87** key (required for most actions).
2. Account registers its **ML-KEM-1024** key on the KEM registry via `MsgRegisterKEMKey` (must be hybrid-signed).
3. (Recommended) Account publishes a signed **recipient card** so others can use hybrid mode (ML-KEM-1024 + X25519).

Relevant libraries:

- `@qorechain/qoreseal` → `generateSealKeys` / `deriveSealKeys`, `buildRegisterKemKeyMessage`, `signRecipientCard`
- `@qorechain/sdk` → `ensurePqcRegistered`, hybrid signing helpers

### 3.2 Creating a Batch

- Operator (or AI agent) creates a batch and commits a signed price curve (ML-DSA-87 signature over the curve parameters).
- Contract stores the curve commitment and requires a valid `pqcVerify` before accepting any sealed orders.

### 3.3 Sealing an Order (Client)

```ts
import { sealToAddresses, envelopeToText } from "@qorechain/qoreseal";

const envelope = await sealToAddresses({
  rest: "https://api-testnet.qore.host",
  chainId: "qorechain-diana",
  purpose: `batch:${batchId}`, // domain separation
  recipients: [operatorAddress],
  plaintext: JSON.stringify({ side, amount, limit, salt }),
  aad: bidderAddress, // binds to bidder
  mode: "hybrid", // preferred
});

// Store envelopeToText(envelope) + commitment on-chain
```

Purpose string (`batch:<id>`) and AAD (bidder address) are bound into the HKDF info so the envelope cannot be replayed or redirected.

Only ciphertext goes on-chain.

### 3.4 Opening & Settlement

After the batch deadline, the operator (or anyone) triggers settlement.

The contract:

1. Checks the operator’s price-curve signature with `pqcVerify`.
2. For each order, verifies the opener’s signature (or accepts a provided reveal) and calls `pqcKeyStatus` to ensure the bidder has a registered ML-DSA-87 key with `possessionProven = true`.
3. Computes a single fair clearing price (uniform price auction / FBA).
4. Settles atomically (transfers only for matched orders).

### 3.5 Optional Enhancements

- Multi-recipient envelopes (operator + auditor).
- Threshold opening (any 2 of 3 key holders can open).
- Watchtower that challenges invalid settlements.
- EVM authorisation window for the settlement account.

---

## 4. Key QoreChain Technologies Used

| Technology | Purpose | Documentation / Status |
| --- | --- | --- |
| QoreSeal (ML-KEM-1024) | Client-side encryption of orders | `docs.qorechain.io/developer-tools/qoreseal` – official sealed-bid example |
| KEM Key Registry | Publish encryption public keys | `MsgRegisterKEMKey` – live on diana |
| Recipient Cards | Enable hybrid mode securely | Signed with ML-DSA-87 + classical |
| `pqcVerify` (`0x0A01`) | On-chain ML-DSA-87 verification | Active on diana (since 27 Oct 2026) |
| `pqcKeyStatus` (`0x0A02`) | Check registered PQC key + possession | Active on diana; returns `possessionProven` |
| Hybrid Signatures | Operator & settlement transactions | Required on Cosmos path |
| EVM Authorisation Window | Allow EVM actions from PQC-registered accounts | Scoped, time-bounded |

All precompile usage should check return data length (inactive precompiles return empty data without reverting).

---

## 5. Alignment with Judging Criteria

| Criterion | Weight | How PrivateBatch Scores |
| --- | ---: | --- |
| Works as described | 25% | End-to-end seal → hide → fair settlement demo |
| QoreChain tech usage | 25% | Heavy verified use of QoreSeal, KEM registry, both precompiles, hybrid signatures |
| Post-quantum correctness & security | 20% | Quantum-safe confidentiality + classical-key resistance via `pqcKeyStatus` + `possessionProven` |
| Originality | 15% | AI/operator curve commitment before open + FBA framing (differentiates from basic SealedBid projects) |
| Clarity, UX & documentation | 15% | Clear flow, short video, threat model, README with exact library calls |

**Special award potential:** Q-Day Survivor (orders remain sealed and settlement requires registered ML-DSA-87 even if the classical key is compromised).

---

## 6. Recommended Project Structure

```text
private-batch/
├── contracts/          # Solidity settlement contract (Foundry)
├── apps/web/           # Frontend (create-qorechain-dapp or Vite + viem)
├── packages/seal/      # Thin wrapper around @qorechain/qoreseal
├── scripts/            # Key registration, batch creation, settlement
├── docs/
│   ├── THREAT_MODEL.md
│   ├── DEMO.md
│   └── AI_USAGE.md     # if AI market maker is included
└── README.md
```

**License:** MIT or Apache-2.0 (required).

---

## 7. Submission Checklist (from Build Before Q-Day docs)

- [ ] Public GitHub repo with LICENSE file
- [ ] ≤3-minute demo video
- [ ] All testnet addresses listed on project page
- [ ] Commits made during the fest window
- [ ] Working hybrid-signed transactions and on-chain verification
- [ ] No secrets committed

---

## 8. Risks & Mitigations

| Risk | Mitigation |
| --- | --- |
| Operator sees orders early | Seal to a dedicated batch key; require curve commitment first |
| Quantum decryption of past envelopes | ML-KEM-1024 (NIST Level 5) |
| Classical key compromise of bidder | Settlement checks `pqcKeyStatus` + `possessionProven` |
| Precompile inactive on mainnet | Explicitly document diana-only; check return length |
| Replay / mis-binding | Purpose string + AAD in QoreSeal |

---

## 9. References

- [QoreSeal documentation](https://docs.qorechain.io/developer-tools/qoreseal)
- [Workshop 3 (Encrypted apps)](https://docs.qorechain.io/build-before-qday/workshop-3)
- [EVM Precompiles](https://docs.qorechain.io/developer-guide/evm-precompiles)
- [Build Before Q-Day overview](https://docs.qorechain.io/build-before-qday/overview)
- Official example use case in QoreSeal docs: “Sealed bids and commit-reveal”

This specification is aligned with the public QoreChain documentation as of December 2026. All cryptographic operations use the official NIST-standardized primitives and libraries provided by the QoreChain Association.
