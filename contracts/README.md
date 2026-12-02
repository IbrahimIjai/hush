## PrivateBatch Contracts

The Foundry project implements the on-chain settlement contract for sealed frequent-batch auctions.

## Contracts

- `src/PrivateBatch.sol` - batch lifecycle, sealed order submission, PQC reveal verification, clearing, and settlement.
- `src/IQorePQC.sol` - official PQC precompile interface.

`PrivateBatch` calls `pqcKeyStatus` at `0x0000000000000000000000000000000000000a02` and `pqcVerify` at `0x0000000000000000000000000000000000000a01`. Both calls require the QoreChain Diana testnet precompile activation.

## Usage

```shell
forge build
forge test
forge script script/PrivateBatch.s.sol:PrivateBatchScript --rpc-url <diana_rpc_url> --private-key <private_key>
```

## Foundry

**Foundry is a blazing fast, portable and modular toolkit for Ethereum application development written in Rust.**

Foundry consists of:

- **Forge**: Ethereum testing framework (like Truffle, Hardhat and DappTools).
- **Cast**: Swiss army knife for interacting with EVM smart contracts, sending transactions and getting chain data.
- **Anvil**: Local Ethereum node, akin to Ganache, Hardhat Network.
- **Chisel**: Fast, utilitarian, and verbose solidity REPL.

## Documentation

https://book.getfoundry.sh/

## Usage

### Build

```shell
$ forge build
```

### Test

```shell
$ forge test
```

### Format

```shell
$ forge fmt
```

### Gas Snapshots

```shell
$ forge snapshot
```

### Anvil

```shell
$ anvil
```

### Deploy

```shell
$ forge script script/Counter.s.sol:CounterScript --rpc-url <your_rpc_url> --private-key <your_private_key>
```

### Cast

```shell
$ cast <subcommand>
```

### Help

```shell
$ forge --help
$ anvil --help
$ cast --help
```
