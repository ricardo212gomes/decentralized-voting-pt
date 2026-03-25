# Contracts

Smart contracts e scripts Foundry do projeto de votacao.

## Stack

- Foundry
- Solidity `0.8.20`
- OpenZeppelin `ECDSA` e `EIP712`

## Estrutura

- `contracts/src/Election.sol`: contrato principal da eleicao
- `contracts/script/Election.s.sol`: script de deploy
- `contracts/test/Election.t.sol`: testes do contrato

## Requisitos

- Foundry instalado
- RPC endpoint para a rede alvo
- Uma private key com fundos na rede onde vais fazer deploy

## Comandos base

Build:

```bash
cd contracts
forge build
```

Testes:

```bash
cd contracts
forge test
```

## Deploy local com Anvil

1. Arranca um node local:

```bash
anvil
```

2. Noutra shell, faz deploy:

```bash
cd contracts

forge script script/Election.s.sol:ElectionScript \
  --rpc-url http://127.0.0.1:8545 \
  --broadcast \
  --private-key <private-key-do-anvil>
```

O script usa a conta do `--private-key` para duas coisas:

- pagar o deploy
- definir o `backendSigner` no construtor

No fim, o script imprime:

- `Election deployed at: ...`
- `Backend signer: ...`
- `Chain ID: ...`

## Deploy em Sepolia

```bash
cd contracts

forge script script/Election.s.sol:ElectionScript \
  --rpc-url https://ethereum-sepolia-rpc.publicnode.com \
  --broadcast \
  --private-key <private-key-da-tua-conta> \
  --chain-id 11155111
```

## Nota importante sobre private keys

- A private key passada em `--private-key` e a conta que faz o deploy
- Essa mesma conta fica tambem registada como `backendSigner` do contrato
- Nao uses a private key default do Anvil em Sepolia ou noutra rede publica

## Verificar o contrato deployado

Depois do deploy, podes confirmar que existe codigo no endereco:

```bash
cast code <contract-address> --rpc-url <rpc-url>
```

E podes testar uma leitura simples:

```bash
cast call <contract-address> "backendSigner()(address)" --rpc-url <rpc-url>
```
