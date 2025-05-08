'use client';

import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import { useReadContract } from 'wagmi';
import { useState } from 'react';
import { electionAbi } from '../abi/electionAbi';
import {
  Simple7702Account,
  getFunctionSelector,
  createCallData,
  createAndSignEip7702DelegationAuthorization,
  CandidePaymaster,
} from 'abstractionkit';
import { Wallet } from 'ethers';

const electionAddress = '0x902eF76CF356EfDC20047072319f95a3DEDdd36F';

export default function Home() {
  const { address } = useAccount(); // RainbowKit user address
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const { data: number, refetch } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'number',
  });

  const handleIncrement = async () => {
    if (!address) return setError('Wallet not connected');

    setIsPending(true);
    setError(null);

    try {
      // Get environment values
      const chainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID!);
      const bundlerUrl = process.env.NEXT_PUBLIC_BUNDLER_URL!;
      const rpcUrl = process.env.NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER!;
      const paymasterUrl = process.env.NEXT_PUBLIC_PAYMASTER_URL!;

      // Temporary EOA (in practice, derive from connected wallet or session)
      const eoaDelegator = Wallet.createRandom();
      const eoaDelegatorAddress = eoaDelegator.address;
      const eoaDelegatorPrivateKey = eoaDelegator.privateKey;

      const smartAccount = new Simple7702Account(eoaDelegatorAddress);

      // Prepare callData for increment()
      const functionSelector = getFunctionSelector('increment()');
      const callData = createCallData(functionSelector, [], []);

      const userOp = await smartAccount.createUserOperation(
        [{ to: electionAddress, value: 0n, data: callData }],
        rpcUrl,
        bundlerUrl,
        { eip7702Auth: { chainId } }
      );

      userOp.eip7702Auth = createAndSignEip7702DelegationAuthorization(
        chainId,
        userOp.eip7702Auth.address,
        BigInt(userOp.eip7702Auth.nonce),
        eoaDelegatorPrivateKey
      );

      const paymaster = new CandidePaymaster(paymasterUrl);
      const [sponsoredUserOp] = await paymaster.createSponsorPaymasterUserOperation(
        userOp,
        bundlerUrl
      );

      sponsoredUserOp.signature = smartAccount.signUserOperation(
        sponsoredUserOp,
        eoaDelegatorPrivateKey,
        chainId
      );

      const sendResponse = await smartAccount.sendUserOperation(sponsoredUserOp, bundlerUrl);
      console.log('UserOp Hash:', sendResponse.userOperationHash);

      const receipt = await sendResponse.included();

      if (receipt.success) {
        console.log('Success tx:', receipt.receipt.transactionHash);
        refetch();
      } else {
        setError('User operation failed');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Something went wrong');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20">
      <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
        <ConnectButton />

        <button
          onClick={handleIncrement}
          disabled={isPending}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded"
        >
          {isPending ? 'Incrementing...' : 'Increment via Smart Account'}
        </button>

        {typeof number === 'bigint' && (
          <p className="text-lg">Current number: {number.toString()}</p>
        )}

        {error && <p className="text-red-500">{error}</p>}
      </main>
    </div>
  );
}
