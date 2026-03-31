# Decentralized Voting PT

Voting project with a Foundry smart contract and a Next.js web application.

## Structure

- `contracts/`: smart contract, deployment scripts, and Foundry tests
- `front-end/`: authentication, dashboard, and on-chain vote submission

## Documentation

- Front-end setup and runtime configuration: `front-end/README.md`
- Smart contracts, Foundry commands, and deployment: `contracts/README.md`

## Quick Start

Front-end:

```bash
cd front-end
npm install
npm run dev
```

Contracts:

```bash
cd contracts
forge build
forge test
```
