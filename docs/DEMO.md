# Record a live Hush batch

Use Bun and Foundry from the repository root. The live page reads Diana and submits signed transactions. The separate market preview uses illustrative data.

## Prepare before recording

1. Run `bun install --frozen-lockfile`, then `bun run wallets`. The first run creates three disposable identities. Subsequent runs print the same public addresses.
2. Sign in to the [Diana faucet](https://dashboard.qorechain.io/faucet) and paste the deployer's `qor1` address. The faucet applies a cooldown per account and per address.
3. Run `bun run diana:setup --share` after the claim confirms. This registers the deployer's proven signing key, tops the buyer and seller up to five test QOR each, registers encryption keys, opens a bounded deployment window, deploys the auction, and prepares contract-scoped windows for all three roles. If every wallet is funded individually, omit `--share`. The deployment address and hash are written to `apps/web/public/diana.json`. Reusing that file preserves the deployment when renewing windows.
4. Run `bun run dev`. Open the localhost URL printed by Vite. Open the live auction in two tabs. Import `.hush-demo/buyer.wallet.json` in one and `.hush-demo/seller.wallet.json` in the other. In a Linux file picker, Ctrl+H shows hidden directories. Keep the file contents off camera. The demo signing files grant control of their individual testnet accounts.
5. For a scripted rehearsal, run `bun scripts/rehearse.ts`. This sends real Diana transactions, waits for the deadlines, then checks the final price and all three fills. Save the printed batch ID and hashes for the submission. For a browser recording, create a fresh batch afterwards.

## On camera

| Shot | Action | Evidence to show |
| --- | --- | --- |
| Open bidding | In the buyer tab create a batch. Enter that batch ID in the seller tab. | Contract address, batch number and bidding clock |
| Submit | Buyer submits 5 lots at a limit of 12. Seller submits 3 at 10. Buyer submits a second order for 4 at 8. | Three commitment receipts and encrypted byte counts |
| Open and reveal | After bidding closes, each bidder selects **Open privately**, then **Sign reveal** for each of their orders. | Recovered terms, verified commitment, and confirmed reveal transactions |
| Clear | When the reveal window ends, either bidder selects **Clear batch**. | Clearing price 10 ticks, matched volume 3 lots, and fills of 3, 3 and 0 |

The browser uses 90 seconds per window. Trim the waits in the video and retain the real timestamps and receipts. The batch URL can be reopened for on-chain data. The receipt list belongs to the current tab session. Use the Diana network in the explorer. The EVM transaction hash can also be verified with `cast receipt <hash> --rpc-url https://evm-testnet.qore.host`.

## Recovery

If a wallet misses the reveal deadline, its order receives zero fill. A fresh batch starts a new clock. If an EVM window expires, run `bun scripts/register-key.ts <role> <contract-address>` to renew it. If a submission times out, inspect the batch and transaction receipt before sending again. Public RPC and REST connectivity, faucet funds, and successful key registration are prerequisites for a live run.
