# Decentralized Voting PT

Voting project with a Foundry smart contract and a Next.js web application.

## Structure

- `contracts/`: smart contract, deployment scripts, and Foundry tests
- `front-end/`: authentication, dashboard, and on-chain vote submission

## Front-end

The front-end documentation lives in `front-end/README.md`.

Basic commands:

```bash
cd front-end
npm install
npm run dev
```

## Contracts

Smart contracts and Foundry scripts for the voting project.

## Stack

- Foundry
- Solidity `0.8.20`
- OpenZeppelin `ECDSA` and `EIP712`

## Structure

- `contracts/src/Election.sol`: main election contract
- `contracts/script/Election.s.sol`: deployment script
- `contracts/test/Election.t.sol`: contract tests

## Requirements

- Foundry installed
- An RPC endpoint for the target network
- A private key with funds on the network where you will deploy

## Basic Commands

Build:

```bash
cd contracts
forge build
```

Tests:

```bash
cd contracts
forge test
```

## Local Deployment with Anvil

1. Start a local node:

```bash
anvil
```

2. In another shell, deploy:

```bash
cd contracts

forge script script/Election.s.sol:ElectionScript \
  --rpc-url http://127.0.0.1:8545 \
  --broadcast \
  --private-key <anvil-private-key>
```

The script uses the `--private-key` account for two things:

- paying for deployment
- setting `backendSigner` in the constructor

At the end, the script prints:

- `Election deployed at: ...`
- `Backend signer: ...`
- `Chain ID: ...`

## Deploy to Sepolia

```bash
cd contracts

forge script script/Election.s.sol:ElectionScript \
  --rpc-url https://ethereum-sepolia-rpc.publicnode.com \
  --broadcast \
  --private-key <your-account-private-key> \
  --chain-id 11155111
```

## Important Note About Private Keys

- The private key passed in `--private-key` is the account that performs the deployment
- That same account is also registered as the contract's `backendSigner`
- Do not use Anvil's default private key on Sepolia or any other public network

## Verify the Deployed Contract

After deployment, you can confirm that code exists at the address:

```bash
cast code <contract-address> --rpc-url <rpc-url>
```

You can also test a simple read:

```bash
cast call <contract-address> "backendSigner()(address)" --rpc-url <rpc-url>
```
