'use client';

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
import { Wallet, keccak256, solidityPacked, toBeArray } from 'ethers';

const electionAddress = '0x12Bf006A27C248fa170cA8C38ABcAcb6F9EAb461';
const mockBackendPrivateKey = '0x3b514c21ae199477ec4dd1c02415ec3d92e396a3c1314d07256639b24920771e'; // For dev only

export default function Home() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const { data: number, refetch } = useReadContract({
    address: electionAddress,
    abi: electionAbi,
    functionName: 'number',
  });

  const mockSignFromBackend = async (userAddress: string) => {
    const backendWallet = new Wallet(mockBackendPrivateKey);
    console.log("Backend Signer Address:", backendWallet.address);
    const messageHash = keccak256(
      solidityPacked(['address', 'string'], [userAddress, 'increment'])
    );
    const signature = await backendWallet.signMessage(toBeArray(messageHash));
    return signature;
  };

  const handleIncrement = async () => {
    setIsPending(true);
    setError(null);

    try {
      const chainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID!);
      const bundlerUrl = process.env.NEXT_PUBLIC_BUNDLER_URL!;
      const rpcUrl = process.env.NEXT_PUBLIC_JSON_RPC_NODE_PROVIDER!;
      const paymasterUrl = process.env.NEXT_PUBLIC_PAYMASTER_URL!;

      // Temporary session EOA (delegator)
      const delegator = Wallet.createRandom();
      const smartAccount = new Simple7702Account(delegator.address);

      // Simulate backend permission for this smart account to increment
      const backendSignature = await mockSignFromBackend(smartAccount.accountAddress);
      console.log('Backend Signature:', backendSignature);

      // Build calldata for increment()
      const functionSelector = getFunctionSelector('increment(bytes)');
      const callData = createCallData(functionSelector, ['bytes'], [backendSignature]);


      const userOp = await smartAccount.createUserOperation(
        [{ to: electionAddress, value: 0n, data: callData }],
        rpcUrl,
        bundlerUrl,
        { eip7702Auth: { chainId } }
      );

      // Sign delegation with EOA
      userOp.eip7702Auth = createAndSignEip7702DelegationAuthorization(
        chainId,
        userOp.eip7702Auth.address,
        BigInt(userOp.eip7702Auth.nonce),
        delegator.privateKey
      );

      // Sponsor with paymaster
      const paymaster = new CandidePaymaster(paymasterUrl);
      const [sponsoredUserOp] = await paymaster.createSponsorPaymasterUserOperation(
        userOp,
        bundlerUrl
      );

      // Final UserOp signature
      sponsoredUserOp.signature = smartAccount.signUserOperation(
        sponsoredUserOp,
        delegator.privateKey,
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
