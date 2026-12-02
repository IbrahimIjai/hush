# Hush Contracts

The Foundry project contains the PrivateBatch auction contract and its QoreChain PQC precompile integration.

## Setup

```shell
forge build
forge test
```

## Deploy locally

Start Anvil in one terminal:

```shell
anvil
```

Deploy from another terminal:

```shell
forge script script/PrivateBatch.s.sol:PrivateBatchScript --rpc-url http://127.0.0.1:8545 --broadcast --private-key <anvil_private_key>
```

## Deploy to Diana

Provide a funded QoreChain Diana EVM account through Foundry's account configuration, then run:

```shell
forge script script/PrivateBatch.s.sol:PrivateBatchScript --rpc-url diana --broadcast --account <account_name>
```

The deployment script accepts chain ID 9800 for Diana and 31337 for local Anvil. The contract's PQC checks require the QoreChain Diana precompiles at `0x0000000000000000000000000000000000000a01` and `0x0000000000000000000000000000000000000a02`.

The current contract is a testnet prototype. Confirm the trade asset and settlement model before using it with real funds.
