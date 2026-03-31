'use client';

import { ReactNode } from 'react';
import { WagmiProvider } from 'wagmi';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { createConfig, http } from 'wagmi';
import { defineChain, type Chain } from 'viem';
import { anvil, sepolia } from 'viem/chains';

const queryClient = new QueryClient();
const rpcUrl =
  process.env.NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER ?? 'http://127.0.0.1:8545';

function getConfiguredChain(): Chain {
  const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? sepolia.id);

  if (chainId === anvil.id) {
    return anvil;
  }

  if (chainId === sepolia.id) {
    return sepolia;
  }

  // Fall back to a minimal custom chain definition so the app can still read
  // from any EVM-compatible network that is not bundled by viem.
  return defineChain({
    id: chainId,
    name: `Configured Chain ${chainId}`,
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18,
    },
    rpcUrls: {
      default: { http: [rpcUrl] },
    },
  });
}

const configuredChain = getConfiguredChain();

const config = createConfig({
  chains: [configuredChain],
  transports: {
    [configuredChain.id]: http(rpcUrl),
  },
});

export function Providers({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
