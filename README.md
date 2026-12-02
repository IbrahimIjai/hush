# Hush

[![Built on QoreChain](https://build.qorechain.io/badge/hush.svg)](https://build.qorechain.io/p/hush)

A Bun monorepo for Hush private batch trading: contracts, frontend, shared QoreSeal utilities, and operational scripts.

## Structure

```text
.
├── contracts/        # Foundry project
├── apps/web/         # React + TypeScript + Vite application
│   └── src/
│       ├── components/ui/ # shadcn/ui primitives
│       ├── features/      # Domain types and data
│       ├── layouts/       # Shared application layout
│       └── pages/         # Route-level screens
├── packages/seal/    # Shared QoreSeal wrappers and utilities
├── scripts/          # Operational scripts
└── docs/             # Project documentation
```

## Requirements

- [Bun](https://bun.sh/)
- [Foundry](https://book.getfoundry.sh/getting-started/installation)

## Product specification

See [`docs/PRODUCT.md`](docs/PRODUCT.md) for the product motivation, architecture, cryptographic flow, judging alignment, risks, and submission checklist.

## Setup

```bash
bun install
```

## Commands

```bash
bun run dev        # Start the Vite development server
bun run build      # Type-check and build the web app
bun run typecheck  # Type-check all TypeScript workspaces
bun run test       # Run Foundry tests
bun run clean      # Remove generated frontend and Foundry output
bun run qorescan:scan # Scan Diana network, EVM TLS, and contract sources; write a CBOM
bun run diana:check-invalid-reveal # Check invalid PQC reveal rejection on the existing Diana deployment
```

The QoreScan CLI is read-only. Its scan output is a cryptographic inventory, not
a contract audit or certification. The generated CycloneDX CBOM is saved to
`docs/receipts/hush-diana.cbom.json`.

The invalid-reveal check creates a short-lived batch and one test order on the
existing Diana contract, then simulates a corrupted signature without
broadcasting the reveal. It requires active EVM authorization windows and does
not deploy a contract or renew wallet windows.

For the live Diana recording, fund the deployer and follow the [recording runbook](docs/DEMO.md). The live auction opens at the root URL.

```bash
bun run wallets
bun run diana:setup --share
bun run dev
```

The web app uses shadcn/ui primitives in `apps/web/src/components/ui`. Add components from the app directory with:

```bash
bunx shadcn@latest add <component> --cwd apps/web
```
