# Hush threat model

The demo protects the contents of a limit order during bidding. The bidder seals locally to their own registered ML-KEM key and signed hybrid recipient card. The bidder can decrypt at any time. Peers and the operator see the sender, submission time, ciphertext length, and salted commitment. A reveal publishes side, quantity, limit and salt.

The contract accepts submissions before the bidding deadline and permits reveals until a separate reveal deadline. Each accepted reveal must match the submitted commitment. The ML-DSA signature binds the chain ID, verifying contract, batch ID, order index and commitment. Diana's key-status precompile must return a proven ML-DSA-87 key for the bidder. A public caller can relay an authorized reveal.

A bidder can withhold a reveal after seeing other reveals. A full batch (24 submissions) can exclude later bidders. Submission order determines priority among eligible orders on each side. A network outage or censorship can prevent timely inclusion. These are limitations of this demonstration. No assets are deposited, exchanged, or withdrawn.

The client trusts the browser, dependencies and configured Diana endpoints. Protect each demo mnemonic and browser-import file. Anyone with the mnemonic controls its EVM, signing and encryption keys. Registration and EVM authorization windows are real testnet operations. Native hybrid registration and the contract's message signature serve distinct purposes. Real asset custody, threshold opening and production wallet integration need separate design and review.
