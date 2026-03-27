# Voto Livre Front-end

Front-end da plataforma de votacao construida com Next.js. Esta aplicacao trata da autenticacao do eleitor, leitura do estado da eleicao e submissao do voto para o contrato inteligente.

## O que faz

- Permite login com Autenticacao.gov e login local de simulacao em ambiente nao produtivo
- Cria uma sessao JWT com dados do eleitor e `nifHash`
- Mostra o painel da eleicao com candidatos, contagem e deadline
- Submete votos atraves da route API `/api/vote`
- Integra com conta delegada, bundler e paymaster para enviar a operacao on-chain

## Stack

- Next.js 16 com App Router
- React 19
- `wagmi` e `ethers` para leitura e interacao com blockchain
- `abstractionkit` para fluxo de account abstraction / EIP-7702
- JWT em cookie `httpOnly` para sessao do utilizador

## Estrutura relevante

- `app/page.tsx`: landing page e entrada para autenticacao
- `app/dashboard/page.tsx`: painel publico da eleicao
- `app/vote/page.tsx`: interface de votacao
- `app/api/auth/*`: criacao e destruicao de sessao
- `app/api/vote/route.tsx`: validacao e envio do voto
- `lib/hash.ts`: geracao do `nifHash`
- `lib/identity.ts`: derivacao da identidade delegada usada para assinar

## Requisitos

- Node.js
- npm
- Um contrato de eleicao ja publicado
- Endpoints configurados para RPC, bundler e paymaster

## Setup

Instala dependencias:

```bash
npm install
```

Cria o ficheiro de ambiente local:

```bash
cp .env.example .env.local
```

Preenche os valores em `.env.local` antes de arrancar a app.

## Variaveis de ambiente

### Segredos do servidor

- `JWT_SECRET`: assina a cookie de sessao
- `DELEGATOR_MASTER_SECRET`: segredo mestre usado para derivar a identidade delegada por eleitor
- `NIF_HASH_PEPPER`: segredo dedicado ao hashing do NIF
- `WHITELIST_SIGNER_PRIVATE_KEY`: chave privada do backend que assina a autorizacao usada no voto

### Configuracao publica / runtime

- `NEXT_PUBLIC_CMD_CLIENT_ID`: client id usado na autenticacao
- `NEXT_PUBLIC_ELECTION_CONTRACT_ADDRESS`: endereco do contrato da eleicao
- `NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER`: endpoint RPC da chain
- `NEXT_PUBLIC_BUNDLER_URL`: endpoint do bundler, necessario fora de Anvil
- `NEXT_PUBLIC_PAYMASTER_URL`: endpoint do paymaster, necessario fora de Anvil
- `NEXT_PUBLIC_CHAIN_ID`: chain id da rede

## Nota de seguranca

`NIF_HASH_PEPPER` e `DELEGATOR_MASTER_SECRET` devem ser valores diferentes.

- `NIF_HASH_PEPPER` protege o hash do NIF usado pela aplicacao
- `DELEGATOR_MASTER_SECRET` deriva a identidade delegada usada para assinar o voto

Nao reutilizes o mesmo valor para os dois casos. Se o `NIF_HASH_PEPPER` mudar, o `nifHash` calculado para sessoes novas tambem muda. Se o `DELEGATOR_MASTER_SECRET` mudar, as identidades derivadas deixam de coincidir com as anteriores.

## Correr em desenvolvimento

```bash
npm run dev
```

Abre `http://localhost:3000`.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Fluxo da aplicacao

1. O utilizador autentica-se por AMA ou login local.
2. O backend cria uma sessao JWT com os dados do eleitor e o `nifHash`.
3. O dashboard le o contrato e mostra candidatos, votos e deadline.
4. Na pagina de voto, a app valida a sessao e a idade do eleitor.
5. A route `/api/vote` deriva a identidade delegada, deteta a chain via RPC e envia o voto on-chain.
6. Em Anvil a submissao e direta. Nas restantes redes, a app usa bundler e paymaster.

## Ambientes

- O login local de simulacao so aparece fora de producao
- A autenticacao AMA nesta implementacao usa o endpoint preprod de atributos

## Desenvolvimento

O projeto usa `next/font` com Geist. Em ambientes sem acesso a rede, o `build` pode falhar ao tentar obter as fontes da Google Fonts.
