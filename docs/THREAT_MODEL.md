# Threat Model

## Status

Draft placeholder. Update this document as the protocol design is finalized.

## Assets

- Private batch plaintext and encryption keys
- User funds and settlement authorization
- Batch ordering, integrity, and availability

## Trust boundaries

- Browser and wallet
- QoreSeal key-management and sealing layer
- Batch submitter and settlement scripts
- Smart contracts and the target chain

## Initial threats to evaluate

- Unauthorized decryption or key disclosure
- Replay, reordering, censorship, or substitution of batches
- Malformed inputs and unsafe contract state transitions
- Compromised operators, RPC providers, or frontend dependencies
