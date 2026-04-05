# Voto Livre Front-end

Next.js front-end for the voting platform. This application handles voter authentication, election state reads, and vote submission to the smart contract.

## What It Does

- Supports login with Autenticacao.gov and local simulation login in non-production environments
- Creates a JWT session with voter data and `nifHash`
- Shows the election dashboard with candidates, counts, and deadline
- Submits votes through the `/api/vote` API route
- Integrates with a delegated account, bundler, and paymaster to send the on-chain operation

## Stack

- Next.js 16 with App Router
- React 19
- `wagmi` and `ethers` for blockchain reads and interaction
- `abstractionkit` for the account abstraction / EIP-7702 flow
- JWT in an `httpOnly` cookie for the user session

## Relevant Structure

- `app/page.tsx`: landing page and authentication entry point
- `app/dashboard/page.tsx`: public election dashboard
- `app/vote/page.tsx`: voting interface
- `app/api/auth/*`: session creation and destruction
- `app/api/vote/route.tsx`: vote validation and submission
- `lib/hash.ts`: `nifHash` generation
- `lib/identity.ts`: delegated identity derivation used for signing

## Requirements

- Node.js
- npm
- A deployed election contract
- A configured RPC endpoint
- Bundler and paymaster endpoints if the network is not Anvil

## Setup

Install dependencies:

```bash
npm install
```

Create the local environment file:

```bash
cp .env.example .env.local
```

Fill in the values in `.env.local` before starting the app.

## Environment Variables

### Server Secrets

- `JWT_SECRET`: signs the session cookie
- `DELEGATOR_MASTER_SECRET`: master secret used to derive the delegated identity per voter
- `NIF_HASH_PEPPER`: dedicated secret used for NIF hashing
- `BACKEND_SIGNER_PRIVATE_KEY`: backend private key that signs the vote authorization

### Public / Runtime Configuration

- `NEXT_PUBLIC_CMD_CLIENT_ID`: client ID used in authentication
- `NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS`: election contract address
- `NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER`: chain RPC endpoint
- `NEXT_PUBLIC_BUNDLER_URL`: bundler endpoint, required outside Anvil
- `NEXT_PUBLIC_PAYMASTER_URL`: paymaster endpoint, required outside Anvil
- `NEXT_PUBLIC_CHAIN_ID`: network chain ID

## Security Note

`NIF_HASH_PEPPER` and `DELEGATOR_MASTER_SECRET` must be different values.

- `NIF_HASH_PEPPER` protects the NIF hash used by the application
- `DELEGATOR_MASTER_SECRET` derives the delegated identity used to sign the vote

Do not reuse the same value for both cases. If `NIF_HASH_PEPPER` changes, the `nifHash` calculated for new sessions will also change. If `DELEGATOR_MASTER_SECRET` changes, previously derived identities will no longer match.

## Run in Development

```bash
npm run dev
```

Open `http://localhost:3000`.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
```

## Application Flow

1. The user authenticates through AMA or local login.
2. The backend creates a JWT session with voter data and `nifHash`.
3. The dashboard reads the contract and shows candidates, votes, and deadline.
4. On the voting page, the app validates the session and the voter's age.
5. The `/api/vote` route derives the delegated identity, detects the chain through RPC, and sends the vote on-chain.
6. On Anvil, submission is direct. On other networks, the app uses bundler and paymaster.

## Environments

- Local simulation login only appears outside production
- AMA authentication in this implementation uses the preprod attributes endpoint
- AMA authentication now requests extra address attributes such as `Distrito`, `Concelho`, `Freguesia`, postal code fields, and `Morada`
- The AMA login `redirect_uri` uses the application's current `origin`, so the environment in use must be registered with the provider

## Development

The project uses `next/font` with Geist. In environments without network access, `build` may fail when trying to fetch fonts from Google Fonts.
